import assert from "node:assert/strict";
import test from "node:test";
import { calculateFrameworkReadiness } from "./frameworks.ts";

test("weights partial controls without penalizing manual controls", () => {
  const result = calculateFrameworkReadiness(["passed", "partial", "open", "manual"]);
  assert.equal(result.technicalReadiness, 50);
  assert.equal(result.assessmentCoverage, 75);
  assert.equal(result.assessed, 3);
  assert.equal(result.manual, 1);
});

test("excludes permission and licence gaps from readiness", () => {
  const result = calculateFrameworkReadiness(["passed", "permissionRequired", "licenseRequired", "evidenceUnavailable"]);
  assert.equal(result.technicalReadiness, 100);
  assert.equal(result.assessmentCoverage, 25);
  assert.equal(result.unavailable, 3);
});

test("returns unavailable readiness when no controls were assessed", () => {
  const result = calculateFrameworkReadiness(["manual", "permissionRequired"]);
  assert.equal(result.technicalReadiness, null);
  assert.equal(result.assessmentCoverage, 0);
});
