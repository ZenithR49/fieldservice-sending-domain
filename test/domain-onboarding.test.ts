import assert from "node:assert/strict";
import { parseWorkOrder } from "../src/fieldservice_domain.js";

const parsed = parseWorkOrder({
  id: "WO-1",
  site: "Depot",
  photoUrls: ["https://photos.example.test/wo-1.jpg"],
  dispatchStatus: "on_site",
  technicianFollowUp: "Call the site lead before closing."
});

assert.equal(parsed.dispatchStatus, "on_site");
assert.equal(parsed.photoUrls.length, 1);
assert.throws(() => parseWorkOrder({ ...parsed, dispatchStatus: "moving" }));
console.log("work-order boundary: accepted on_site, rejected moving");
