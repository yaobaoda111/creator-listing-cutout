import { InfraiClient } from "./infrai_client.ts";
import { processListing } from "./listing_workflow.ts";

const key = process.env.INFRAI_API_KEY;
if (!key) throw new Error("Set INFRAI_API_KEY before running the example.");

const client = new InfraiClient(key);
const result = await processListing(
  client,
  {
    listingId: "tee-042",
    filename: "front photo.png",
    image: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
  },
  (update) => console.log(JSON.stringify({ event: "subscriber_update", ...update }))
);
console.log(JSON.stringify({ event: "listing_ready", ...result }));
