import assert from "node:assert/strict";
import test from "node:test";
import { bundleScope, getBundle, hasBundle, initialLoginScopes, permissionBundles } from "../permissions/catalog.ts";

test("initial login requests only core identity access", () => {
  assert.deepEqual(initialLoginScopes, ["openid", "profile", "email", "offline_access", "User.Read", "Organization.Read.All"]);
  assert.equal(initialLoginScopes.includes("Reports.Read.All"), false);
  assert.equal(initialLoginScopes.includes("SecurityEvents.Read.All"), false);
});

test("permission bundles contain no write scopes", () => {
  const names = permissionBundles.flatMap((bundle) => bundle.permissions.map((permission) => permission.name));
  assert.equal(names.some((name) => /ReadWrite|\.Write/i.test(name)), false);
  assert.equal(names.includes("Files.Read.All"), false);
  assert.equal(names.includes("Chat.Read.All"), false);
  assert.equal(names.includes("ChannelMessage.Read.All"), false);
});

test("incremental consent requests only core plus selected bundle", () => {
  const scope = bundleScope(getBundle("reports"));
  assert.match(scope, /Reports\.Read\.All/);
  assert.doesNotMatch(scope, /DeviceManagement/);
  assert.equal(hasBundle(scope.split(" "), getBundle("reports")), true);
});

test("scheduled mode remains separate and unconfigured", () => {
  assert.equal(getBundle("scheduled").permissions.length, 0);
  assert.match(getBundle("scheduled").description, /certificate-based application access/i);
});
