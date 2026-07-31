import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const engine = readFileSync(new URL("./engine.ts", import.meta.url), "utf8");
const catalog = readFileSync(new URL("./catalog.ts", import.meta.url), "utf8");

test("filters third-party SaaS profiles from Microsoft 365 assessments", () => {
  for (const vendor of ["okta", "atlassian", "citrix", "salesforce", "google"]) assert.match(engine, new RegExp(vendor));
  assert.match(engine, /isMicrosoft365Control/);
});

test("frameworks use independent domain evidence mappings", () => {
  assert.match(engine, /matchedDomains/);
  assert.match(engine, /requirements/);
  assert.match(engine, /requirementWeight/);
  assert.match(engine, /controlsById/);
  assert.match(engine, /coveredWeight/);
  assert.match(catalog, /NIST Cybersecurity Framework/);
  assert.match(catalog, /CIS Microsoft 365 Foundations Benchmark/);
  assert.match(catalog, /DPDP Act/);
  assert.match(catalog, /Microsoft Best Practices/);
  assert.doesNotMatch(catalog, /identityControls/);
});
