import assert from "node:assert/strict";
import test from "node:test";

import { consentVersion, fullConsentScopes } from "./catalog.ts";

test("full tenant consent uses the delegated information protection scope", () => {
  assert.ok(fullConsentScopes.includes("InformationProtectionPolicy.Read"));
  assert.ok(!fullConsentScopes.includes("InformationProtectionPolicy.Read.All"));
  assert.equal(consentVersion, 3);
});
