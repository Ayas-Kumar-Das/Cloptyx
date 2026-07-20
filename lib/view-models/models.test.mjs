import assert from "node:assert/strict";
import test from "node:test";
import { buildLicenceInventory, sumKnownLicenceUnits } from "./licences.ts";
import { classifyFindingSeverity } from "./security.ts";

test("calculates licence capacity and state without replacing missing values with zero", () => {
  const [record] = buildLicenceInventory([{ id: "sku", skuPartNumber: "SPE_E5", consumedUnits: 8, capabilityStatus: "Enabled", prepaidUnits: { enabled: 10, suspended: 2, warning: 1, lockedOut: 0 }, servicePlans: [] }]);
  assert.equal(record.productName, "Microsoft 365 E5");
  assert.equal(record.purchased, 13);
  assert.equal(record.available, 2);
  assert.equal(record.utilization, 80);
  assert.equal(record.suspended, 2);
  assert.equal(record.warning, 1);
});

test("preserves unavailable licence capacity", () => {
  const records = buildLicenceInventory([{ id: "unknown", skuPartNumber: "UNKNOWN" }]);
  assert.equal(records[0].purchased, null);
  assert.equal(records[0].available, null);
  assert.equal(sumKnownLicenceUnits(records, "purchased"), null);
});

test("classifies findings from impact and sensitive context", () => {
  assert.equal(classifyFindingSeverity(12, 0, "Identity", ["Account breach"]), "Critical");
  assert.equal(classifyFindingSeverity(5, 0, "Devices", []), "High");
  assert.equal(classifyFindingSeverity(3, 0, "Devices", []), "Significant");
  assert.equal(classifyFindingSeverity(1, 0, "Devices", []), null);
});
