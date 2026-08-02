import test from "node:test";
import assert from "node:assert/strict";
import { formatStorage, reportActivityStatus, reportIdentity, storageSummary, titleCaseStatus } from "../presentation/data.ts";

test("formats Graph storage bytes for administrators", () => {
  assert.equal(formatStorage("1073741824"), "1 GB");
  assert.deepEqual(storageSummary("536870912", "1073741824"), {
    "Storage used": "512 MB",
    "Storage maximum": "1 GB",
    "Storage remaining": "512 MB",
    "Storage used percentage": "50%",
  });
});

test("keeps opaque report identifiers out of primary display values", () => {
  assert.equal(reportIdentity("D86B84272437349ED168E20E2582EBE5", "Identity concealed"), "Identity concealed");
  assert.equal(reportIdentity("admin@contoso.com", "Identity concealed"), "admin@contoso.com");
});

test("normalizes report activity and status labels", () => {
  assert.equal(reportActivityStatus({ "Last Activity Date": "2026-07-30" }), "Active");
  assert.equal(reportActivityStatus({}), "No Recent Activity");
  assert.equal(titleCaseStatus("success"), "Successful");
  assert.equal(titleCaseStatus("partiallyImplemented"), "Partially Implemented");
});
