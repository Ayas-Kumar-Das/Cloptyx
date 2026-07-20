import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const findings = readFileSync(new URL("../../components/tables/FindingsTable.tsx", import.meta.url), "utf8");
const recommendations = readFileSync(new URL("../../components/tables/RecommendationsTable.tsx", import.meta.url), "utf8");
const controls = readFileSync(new URL("../../components/tables/PaginationControls.tsx", import.meta.url), "utf8");

test("findings and recommendations paginate at 25 rows by default", () => {
  assert.match(findings, /useState\(25\)/);
  assert.match(recommendations, /useState\(25\)/);
  assert.match(controls, /<option>25<\/option><option>50<\/option><option>100<\/option>/);
});

test("findings derive service filters from returned records", () => {
  assert.match(findings, /new Set\(findings\.map\(\(item\) => item\.service\)\)/);
  assert.match(findings, /Search critical findings/);
});

test("chart driven filters do not remove table pagination", () => {
  assert.match(findings, /PaginationControls/);
  assert.match(recommendations, /PaginationControls/);
});

test("security tables avoid desktop horizontal overflow", () => {
  assert.doesNotMatch(findings, /Saved views/);
  assert.doesNotMatch(findings, /min-w-\[1180px\]/);
  assert.doesNotMatch(recommendations, /min-w-\[1180px\]/);
  assert.match(findings, /table-fixed/);
  assert.match(recommendations, /table-fixed/);
  assert.doesNotMatch(recommendations, />\{item\.expectedBenefit\}<\/td>/);
});
