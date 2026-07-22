import assert from "node:assert/strict";
import test from "node:test";

import { displayNameFromEmail } from "./display-name.ts";

test("derives a readable display name from an email address", () => {
  assert.equal(displayNameFromEmail("jane.doe23@example.com"), "Jane Doe");
  assert.equal(displayNameFromEmail("alex_smith@example.com"), "Alex Smith");
  assert.equal(displayNameFromEmail("marie-curie+alerts@example.com"), "Marie Curie");
});

test("falls back when an email has no usable local part", () => {
  assert.equal(displayNameFromEmail("@example.com"), "Cloptyx User");
});
