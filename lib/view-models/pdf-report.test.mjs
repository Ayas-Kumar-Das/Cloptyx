import assert from "node:assert/strict";
import test from "node:test";
import { createDashboardPdf, reportFields } from "../reports/pdf.ts";

export const reportFixture = () => ({
  section: "compliance-report", title: "Compliance Report", description: "Synthetic assessment fixture for export verification", source: "Microsoft Graph + Cloptyx", state: "ready", fetchedAt: "2026-10-14T12:00:00Z", metrics: [{ id: "total", label: "Technical controls", value: 31 }], rows: [], charts: {},
  compliance: {
    frameworks: [{ id: "test", name: "Test Framework", version: "1", description: "Synthetic mapping", source: "Test source", availability: "partial", score: 25, assessmentCoverage: 50, evidenceCompleteness: 75, passed: 1, partial: 1, open: 29, controls: [], availablePoints: 31, achievedPoints: 1 }],
    technicalControls: Array.from({ length: 31 }, (_, index) => ({ id: `control-${index}`, title: `TEST CONTROL ${index + 1}`, status: index ? "open" : "passed", severity: "High", service: "Microsoft Entra", category: "Identity", evidence: `COMPLETE EVIDENCE ${index + 1}`, objective: "Require registered authentication methods", currentState: "Not configured", expectedState: "Configured", recommendation: `RECOMMENDATION ${index + 1}`, owner: null, dueDate: null, score: index ? 0 : 1, maxScore: 1, confidence: "High", assessmentMethod: "Microsoft Graph", evidenceSource: "Graph", evidenceTimestamp: "2026-10-14T12:00:00Z", remediationStatus: "Not started", exceptionStatus: "None", frameworks: ["Test Framework"], references: [{ name: "Test reference", url: "https://example.com/reference" }], recommendationLinks: [], threats: ["Credential theft"] })),
    mappedControls: 31, scoreHistory: [{ name: "2026-10-01", value: 20 }, { name: "2026-10-14", value: 25 }], categories: [{ name: "Identity", value: 31 }], services: [{ name: "Entra", value: 31 }], evidenceSources: [{ id: "test", name: "Test Graph", state: "ready", records: 31, summary: "Synthetic evidence only" }], sourceNote: "Test data only. Not a tenant assessment.",
  },
});

test("PDF export retains all controls and detail fields beyond the old 25-record limit", () => {
  const pdf = createDashboardPdf(reportFixture(), "Synthetic test tenant");
  const output = pdf.output();
  assert.ok(pdf.getNumberOfPages() > 1);
  assert.ok(output.startsWith("%PDF"));
  // Page streams are compressed; inspect text operations rather than raw PDF bytes.
  const pages = pdf.internal.pages.flat().join("\n");
  assert.match(pages, /TEST CONTROL 31/);
  assert.match(pages, /COMPLETE EVIDENCE 31/);
  assert.match(pages, /RECOMMENDATION 31/);
  assert.match(pages, /Evidence sources/);
  assert.match(pages, /Framework assessments/);
});

test("PDF detail conversion keeps falsy values and omits raw Graph JSON", () => {
  assert.deepEqual(reportFields({ enabled: false, count: 0, nested: { name: "Example" }, raw: { secret: "excluded" } }), [["enabled", "false"], ["count", "0"], ["nested / name", "Example"]]);
});
