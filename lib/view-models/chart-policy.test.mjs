import assert from "node:assert/strict";
import test from "node:test";
import { decideComparison, decideDistribution, decideTimeSeries } from "../presentation/chart-policy.ts";

test("rejects trivial categorical charts", () => {
  assert.equal(decideComparison([{ name: "Members", value: 14 }, { name: "Guests", value: 0 }]).render, false);
  assert.equal(decideDistribution([{ name: "Active", value: 1 }]).render, false);
});

test("allows meaningful comparisons and distributions", () => {
  assert.equal(decideComparison([{ name: "Exchange", value: 8 }, { name: "SharePoint", value: 4 }]).render, true);
  assert.equal(decideDistribution([{ name: "Active", value: 7 }, { name: "Inactive", value: 2 }]).render, true);
});

test("line charts require real dates and changing history", () => {
  assert.equal(decideTimeSeries([{ name: "A", value: 1 }, { name: "B", value: 2 }, { name: "C", value: 3 }]).render, false);
  assert.equal(decideTimeSeries([{ name: "2026-07-01", value: 53 }, { name: "2026-07-02", value: 53 }, { name: "2026-07-03", value: 53 }]).render, false);
  assert.equal(decideTimeSeries([{ name: "2026-07-01", value: 51 }, { name: "2026-07-02", value: 53 }, { name: "2026-07-03", value: 56 }]).render, true);
});
