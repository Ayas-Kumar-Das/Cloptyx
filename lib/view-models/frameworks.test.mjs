import assert from "node:assert/strict";
import test from "node:test";
import { calculateEvidenceCompleteness, calculateFrameworkReadiness } from "./frameworks.ts";

test("weights partial controls without penalizing manual controls", () => {
  const result = calculateFrameworkReadiness(["passed", "partial", "open", "manual"]);
  assert.equal(result.technicalReadiness, 50);
  assert.equal(result.assessmentCoverage, 75);
  assert.equal(result.assessed, 3);
  assert.equal(result.manual, 1);
});

test("calculates evidence completeness independently", () => {
  const base = { id: "a", title: "A", references: [], category: "Identity", service: "Entra", score: 1, maxScore: 1, recommendation: "", threats: [], frameworks: [], assessmentMethod: "Microsoft Graph", evidenceSource: "Graph", evidenceTimestamp: "2026-01-01", confidence: "High", severity: "Low", currentState: "Enabled", expectedState: "Enabled", remediationStatus: "Completed", exceptionStatus: "None", recommendationLinks: [] };
  assert.equal(calculateEvidenceCompleteness([{ ...base, status: "passed", evidence: "Verified" }, { ...base, id: "b", status: "evidenceUnavailable", evidence: "" }]), 50);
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
