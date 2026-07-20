import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

test("uses differentiated server models for overview and executive pages", () => {
  const source = read("lib/graph/models.ts");
  assert.match(source, /function tenantOverviewModel/);
  assert.match(source, /function executiveSummaryModel/);
  assert.match(source, /case "overview": return tenantOverviewModel/);
  assert.match(source, /case "executive-summary": return executiveSummaryModel/);
});

test("drawer is portaled and anchored to the viewport", () => {
  const source = read("components/overlays/DetailsDrawer.tsx");
  assert.match(source, /createPortal/);
  assert.match(source, /fixed inset-0/);
  assert.match(source, /h-\[100dvh\]/);
  assert.match(source, /document\.body\.style\.overflow = "hidden"/);
  assert.match(source, /event\.key === "Escape"/);
});

test("shared search input owns the only focus ring", () => {
  const source = read("components/forms/SearchInput.tsx");
  assert.match(source, /focus-within:ring-1/);
  assert.match(source, /focus:ring-0/);
  assert.match(source, /focus:outline-none/);
});

test("Graph cache keys include tenant context", () => {
  const source = read("lib/graph/client.ts");
  assert.match(source, /const cacheKey = `\$\{tenantId\}:\$\{url\}`/);
});
