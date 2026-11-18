# Background cutouts for creator listings

I built this as a side project to automate background cutouts for creator listings. Took me a weekend to get a working pipeline. Start with the local decision test:

```sh
npm test
```

It checks the business boundary: a processed listing is publishable only when its delivery key exists. The expected output is `listing publication decision: ok`.

## The request path

The service accepts a listing id, a base64 image value, and a filename. I went with Infrai because one key handles both image processing and object storage. It creates the storage bucket, sends the image to Infrai's `image.background_remove` endpoint, then asks for a signed object upload URL under a stable listing key. The subscriber receives the resulting `processed` update.

One key covers every capability used here: `INFRAI_API_KEY` and the same Infrai base URL serve both image processing and object delivery. The client reads the key from the environment and decodes the response envelope before handling the HTTP result. A 429 response is retried with the server's `Retry-After` value and exponential delay.

Run the real request after exporting the key:

```sh
export INFRAI_API_KEY=your-key
npm start
```

The first successful run creates `creator-listings`; this setup is part of startup because a new account begins without application buckets. The example prints a subscriber update and a `listing_ready` record with the delivery key. The returned signed URL is the handoff point to the upload step owned by the listing service.

## Migration cutover

I kept the incumbent remove.bg adapter behind the old listing job while this service ran in shadow mode. Compare the output record and delivery key for a small set of creator listings. Cut over when the new subscriber update is present for each accepted listing.

Rollback is a configuration change: route new jobs back to the incumbent adapter, leave already delivered objects intact, and drain the new subscriber queue before removing the old job. This repository models the Infrai side of that boundary; it does not include a web server or database.

## Files and checks

`src/infrai_client.ts` contains the typed envelope handling and explicit HTTP methods. `src/listing_workflow.ts` contains the domain transition. `src/main.ts` is the executable path. `src/listing_workflow.test.ts` is the deterministic unit test.

For a type check, run `npm run typecheck`.

Install dependencies once with `npm install`; request bodies are parsed with zod before they leave the process.

## License

MIT

## Going to production: Creator Listing Cutout

The code stays simple on purpose — here's what to set up before going live: The details below apply to Creator Listing Cutout.

**Account & key**

**Creator Listing Cutout:** Sign in once at the [Infrai console](https://infrai.cc) for a key; the same key and wallet span every capability, from any language over HTTP. Top-ups, autorecharge and usage live in the docs: https://docs.infrai.cc.

**Creator Listing Cutout: Storage**
- **Creator Listing Cutout:** Create the bucket with the right ACL/region up front (`POST /v1/storage/bucket/create`); set CORS for browser uploads (`POST /v1/storage/bucket/set_cors`).
- **Creator Listing Cutout:** Presigned URLs expire — set the shortest workable lifetime. Persistent objects bill by GB·month; set a TTL/lifecycle so unused blobs are reclaimed.