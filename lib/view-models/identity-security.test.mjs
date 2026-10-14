import assert from "node:assert/strict";
import test from "node:test";
import { buildIdentitySecurityModel } from "./identity-security.ts";
import { sectionPermissionScopes, fullConsentScopes } from "../permissions/catalog.ts";

const collected = "2026-10-14T12:00:00Z";

test("registration models distinguish missing values from unregistered users", () => {
  const model = buildIdentitySecurityModel("mfa-registration", [
    { id: "registered", userDisplayName: "Test Registered", isMfaRegistered: true, methodsRegistered: ["microsoftAuthenticatorPush"] },
    { id: "unregistered", isMfaRegistered: false },
    { id: "unknown" },
  ], collected);
  assert.equal(model.metrics.find((item) => item.id === "unregistered").value, 1);
  assert.equal(model.rows[2].status, "Not reported");
  assert.equal(model.rows[0].properties["Registered methods"][0], "Microsoft Authenticator Push");
});

test("role models use expanded principal names and preserve assignment scope", () => {
  const model = buildIdentitySecurityModel("privileged-roles", [{ id: "assignment", principalId: "principal", roleDefinitionId: "role", directoryScopeId: "/", principal: { displayName: "Test Administrator" }, roleDefinition: { displayName: "Security Reader" } }], collected);
  assert.equal(model.rows[0].primary, "Test Administrator");
  assert.match(model.rows[0].secondary, /Security Reader/);
  assert.equal(model.rows[0].properties["Directory scope"], "/");
});

test("risk models preserve risk levels, states, and evidence without raw payloads", () => {
  const model = buildIdentitySecurityModel("risky-events", [{ id: "risk", userDisplayName: "Test User", riskLevel: "high", riskState: "atRisk", riskEventType: "unfamiliarFeatures", ipAddress: "192.0.2.1" }], collected);
  assert.equal(model.rows[0].status, "At Risk");
  assert.equal(model.metrics.find((item) => item.id === "high").value, 1);
  assert.equal(model.rows[0].properties["IP address"], "192.0.2.1");
  assert.equal(model.rows[0].raw, undefined);
});

test("sign-in failures are distinguished from unknown outcomes", () => {
  const model = buildIdentitySecurityModel("sign-in-activity", [{ id: "success", status: { errorCode: 0 } }, { id: "failure", status: { errorCode: 50076, failureReason: "MFA required" } }, { id: "unknown" }], collected);
  assert.deepEqual(model.rows.map((row) => row.status), ["Success", "Failure", "Not reported"]);
  assert.equal(model.metrics.find((item) => item.id === "failure").value, 1);
});

test("empty identity results remain explicit and activated modules request only existing read scopes", () => {
  assert.equal(buildIdentitySecurityModel("identity-risk", [], collected).state, "empty");
  for (const permissions of Object.values(sectionPermissionScopes)) {
    for (const scope of permissions) assert.ok(fullConsentScopes.includes(scope));
  }
  assert.deepEqual(sectionPermissionScopes["access-reviews"], ["AccessReview.Read.All"]);
});
