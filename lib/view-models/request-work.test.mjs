import assert from "node:assert/strict";
import test from "node:test";
import { memoizeRequest, singleFlight } from "../graph/request-work.ts";

test("request work shares concurrent lookups without sharing authorization between requests", async () => {
  let reads = 0;
  const resolve = memoizeRequest(async (request) => { reads++; return request.tenant; });
  const request = { tenant: "one" };
  assert.deepEqual(await Promise.all(Array.from({ length: 24 }, () => resolve(request))), Array(24).fill("one"));
  assert.equal(reads, 1);
  assert.equal(await resolve({ tenant: "two" }), "two");
  assert.equal(reads, 2);
});

test("token renewal shares concurrent work only within the same tenant and consent version", async () => {
  let renewals = 0;
  const renew = singleFlight();
  const load = async () => { renewals++; return "token"; };
  await Promise.all(Array.from({ length: 24 }, () => renew("tenant-one:version-one", load)));
  assert.equal(renewals, 1);
  await Promise.all([renew("tenant-two:version-one", load), renew("tenant-one:version-two", load)]);
  assert.equal(renewals, 3);
});

test("token renewal failure releases the in-flight entry for a later retry", async () => {
  const renew = singleFlight();
  const results = await Promise.allSettled([renew("tenant", async () => { throw new Error("temporary failure"); }), renew("tenant", async () => "must share failure")]);
  assert.ok(results.every((result) => result.status === "rejected"));
  assert.equal(await renew("tenant", async () => "recovered"), "recovered");
});
