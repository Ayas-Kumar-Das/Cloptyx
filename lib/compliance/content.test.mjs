import assert from "node:assert/strict";
import test from "node:test";
import { decodeHtmlEntities, extractLists, extractSafeLinks, plainTextFromHtml, recommendationSummary, safeSpreadsheetCell } from "./content.ts";

test("decodes HTML entities without preserving markup", () => {
  assert.equal(decodeHtmlEntities("MFA&nbsp;&amp;&nbsp;identity&#39;s"), "MFA & identity's");
  assert.equal(plainTextFromHtml("<p>Enable <b>MFA</b></p><script>alert(1)</script>"), "Enable MFA");
});

test("extracts lists and safe links", () => {
  const html = '<ol><li>First</li><li>Second &amp; final</li></ol><a href="https://learn.microsoft.com/test">Guidance</a><a href="javascript:alert(1)">Unsafe</a>';
  assert.deepEqual(extractLists(html), ["First", "Second & final"]);
  assert.deepEqual(extractSafeLinks(html), [{ label: "Guidance", url: "https://learn.microsoft.com/test" }]);
});

test("summarizes content and protects spreadsheet cells", () => {
  assert.equal(recommendationSummary("<p>123456789</p>", 8), "12345...");
  assert.equal(safeSpreadsheetCell("=HYPERLINK(\"bad\")"), "'=HYPERLINK(\"bad\")");
});
