import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(new URL("../frameworks/catalog.ts", import.meta.url), "utf8");
const engine = readFileSync(new URL("../frameworks/engine.ts", import.meta.url), "utf8");
const workspace = readFileSync(new URL("../../components/dashboard/ComplianceWorkspace.tsx", import.meta.url), "utf8");

test("catalog labels Cloptyx mappings and cites publisher references", () => {
  assert.match(engine, /Cloptyx control mapping based on/);
  assert.match(source, /https:\/\/www\.nist\.gov\/cyberframework/);
  assert.match(source, /https:\/\/www\.cisecurity\.org\/benchmark\/microsoft_365/);
});

test("framework workspace exposes dedicated assessment tabs", () => {
  for (const tab of ["summary", "controls", "settings", "evidence", "recommendations", "manual validation", "history"]) assert.match(workspace, new RegExp(`"${tab}"`));
  assert.match(workspace, /Open framework assessment/);
});
