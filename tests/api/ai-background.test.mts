import test from "node:test";
import assert from "node:assert/strict";
import { admin, visitor } from "./setup.mts";

test("the AI background is for admins, and says so when it is not set up", async () => {
  assert.equal((await visitor().send("POST", "/api/poster-background", { prompt: "stadium" })).status, 401);
  const boss = await admin();
  assert.deepEqual((await boss.get("/api/poster-background")).data, { ready: false });
  assert.equal((await boss.send("POST", "/api/poster-background", { prompt: "  " })).status, 400);
  const res = await boss.send("POST", "/api/poster-background", { prompt: "stadium at night" });
  assert.deepEqual([res.status, res.error], [503, "aiNotSetUp"]);
});
