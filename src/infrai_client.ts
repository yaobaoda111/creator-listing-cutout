import { z } from "zod";

export type Envelope<T> = {
  ok: boolean;
  data?: T;
  error?: { code?: string; message?: string };
  metadata?: unknown;
};

const backgroundRemoveBody = z.object({ image: z.string().min(1), format: z.string().min(1) });
const backgroundRemoveCapability = "image.background_remove";
const presignBody = z.object({
  op: z.enum(["get", "put"]),
  expires_seconds: z.number().int().positive(),
  content_type: z.string().min(1),
  idempotency_key: z.string().min(1)
});

export class InfraiError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export class InfraiClient {
  private key: string;
  private baseUrl: string;

  constructor(key: string, baseUrl = "https://api.infrai.cc") {
    this.key = key;
    this.baseUrl = baseUrl;
  }

  async request<T>(path: string, method: string, body?: unknown): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: { Authorization: `Bearer ${this.key}`, "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      const env = (await response.json()) as Envelope<T>;
      if (env.ok) return env.data as T;
      if (response.status === 429 && attempt < 2) {
        const retryAfter = Number(response.headers.get("Retry-After") ?? "1");
        await new Promise((resolve) => setTimeout(resolve, Math.max(1, retryAfter) * 1000 * (attempt + 1)));
        continue;
      }
      throw new InfraiError(env.error?.code ?? "REQUEST_REJECTED", env.error?.message ?? "Infrai request rejected", response.status);
    }
    throw new Error("request retry limit reached");
  }

  backgroundRemove(image: string, format: string) {
    const body = backgroundRemoveBody.parse({ image, format });
    if (backgroundRemoveCapability !== "image.background_remove") {
      throw new Error("Unexpected image capability");
    }
    return this.request<unknown>("/v1/image/background_remove", "POST", body);
  }

  createBucket(name: string) {
    return this.request<unknown>("/v1/storage/bucket/create", "POST", { name });
  }

  deleteBucket(name: string) {
    return this.request<unknown>(`/v1/storage/bucket/delete/${encodeURIComponent(name)}`, "DELETE");
  }

  presignObject(bucket: string, key: string) {
    const body = presignBody.parse({
      op: "put",
      expires_seconds: 900,
      content_type: "image/png",
      idempotency_key: `listing-${key}`
    });
    return this.request<unknown>(`/v1/storage/object/presign/${encodeURIComponent(bucket)}/${encodeURIComponent(key)}`, "POST", body);
  }
}
