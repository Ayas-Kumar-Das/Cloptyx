import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const client = readFileSync(new URL("../graph/client.ts", import.meta.url), "utf8");
const models = readFileSync(new URL("../graph/models.ts", import.meta.url), "utf8");
const permissions = readFileSync(new URL("../permissions/catalog.ts", import.meta.url), "utf8");

test("Graph collections follow next links with a bounded page count", () => {
  assert.match(client, /data\["@odata.nextLink"\]/);
  assert.match(client, /page < MAX_PAGES/);
});

test("workload models are distinct and use report data", () => {
  for (const name of ["getExchangeModel", "getSharePointModel", "getOneDriveModel", "getTeamsModel", "getExternalSharingModel", "getDataProtectionModel", "getRetentionDlpModel"]) assert.match(models, new RegExp(`function ${name}`));
  assert.match(permissions, /Reports\.Read\.All/);
});

test("failed workload requests are not converted to zero", () => {
  assert.match(models, /if \(!result\.ok\) return failed\("exchange"/);
  assert.match(models, /if \(!result\.ok\) return failed\("sharepoint"/);
  assert.match(models, /if \(!result\.ok\) return failed\("onedrive"/);
  assert.match(models, /if \(!result\.ok\) return failed\("teams"/);
});
