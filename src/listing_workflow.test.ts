import assert from "node:assert/strict";
import { shouldPublish } from "./listing_workflow.ts";

assert.equal(shouldPublish({ listingId: "a", state: "processed", deliveryKey: "a/item.png" }), true);
assert.equal(shouldPublish({ listingId: "b", state: "processed" }), false);
assert.equal(shouldPublish({ listingId: "c", state: "rejected", deliveryKey: "c/item.png" }), false);
console.log("listing publication decision: ok");
