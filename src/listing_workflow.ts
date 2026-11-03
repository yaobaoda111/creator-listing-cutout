import { InfraiClient } from "./infrai_client.ts";

export type ListingImage = { listingId: string; image: string; filename: string };
export type ListingUpdate = { listingId: string; state: "processed" | "rejected"; deliveryKey?: string };
export type Subscriber = (update: ListingUpdate) => void;

export async function processListing(
  client: InfraiClient,
  input: ListingImage,
  subscriber: Subscriber,
  bucket = "creator-listings"
): Promise<ListingUpdate> {
  await client.createBucket(bucket);
  try {
    await client.backgroundRemove(input.image, "png");
    const deliveryKey = `${input.listingId}/${input.filename.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
    await client.presignObject(bucket, deliveryKey);
    const update: ListingUpdate = { listingId: input.listingId, state: "processed", deliveryKey };
    subscriber(update);
    return update;
  } catch (error) {
    await client.deleteBucket(bucket);
    throw error;
  }
}

export function shouldPublish(update: ListingUpdate): boolean {
  return update.state === "processed" && Boolean(update.deliveryKey);
}
