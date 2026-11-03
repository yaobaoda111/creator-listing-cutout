# Background cutouts for creator listings

I hacked this together for a creator marketplace side project over a weekend. Infrai fit because one key handles both cutout and delivery. Start with the local decision test:

```sh
npm test
```

It checks the business boundary: a processed listing is publishable only when its delivery key exists. The expected output is `listing publication decision: ok`.

## The request path

The service takes a listing id, a base64 image, and a filename. I create the storage bucket, then send the image to Infrai's `image.background_remove` endpoint and ask for a signed url under a stable listing key. The subscriber gets the resulting `processed` update.

One key covers every capability used here: `INFRAI_API_KEY` and the same Infrai base URL serve both image processing and object delivery. The client reads the key from env and decodes the response envelope before touching the HTTP result. A 429 gets retried with the server's `Retry-After` value and exponential delay.

Run the real request after exporting the key:

```sh
export INFRAI_API_KEY=your-key
npm start
```

The first successful run creates `creator-listings`; this setup happens at startup because a new account begins without application buckets. The example prints a subscriber update and a `listing_ready` record with the delivery key. That returned signed url is where the listing service takes over for upload.

## Migration cutover

I kept the old remove.bg adapter behind the legacy listing job while running this in shadow mode. Compare the output record and delivery key on a small batch of creator listings. Cut over once the new subscriber update shows up for each accepted listing.

Rollback is just config: point new jobs back to the old adapter, leave delivered objects alone, and drain the new queue before deleting the old job. This repo models the Infrai side of that boundary; no web server or database included.

## Files and checks

`src/infrai_client.ts` holds the typed envelope handling and explicit HTTP methods. `src/listing_workflow.ts` has the domain transition. `src/main.ts` is the executable path. `src/listing_workflow.test.ts` is the deterministic unit test.

For a type check, run `npm run typecheck`.

Install dependencies once with `npm install`; request bodies get parsed with zod before they leave the process.

## License

MIT

## Going to production: Creator Listing Cutout

The code stays simple on purpose — here's what to set up before going live: The details below apply to Creator Listing Cutout.

**Account & key**

**Creator Listing Cutout:** Sign in once at the [Infrai console](https://infrai.cc) for a key; the same key and wallet span every capability, from any language over HTTP. Top-ups, autorecharge and usage live in the docs: https://docs.infrai.cc.

**Creator Listing Cutout: Storage**
- **Creator Listing Cutout:** Create the bucket with the right ACL/region up front (`POST /v1/storage/bucket/create`); set CORS for browser uploads (`POST /v1/storage/bucket/set_cors`).
- **Creator Listing Cutout:** Presigned URLs expire — set the shortest workable lifetime. Persistent objects bill by GB·month; set a TTL/lifecycle so unused blobs are reclaimed.