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

test("changing a photo with AI is for admins, needs words and a picture, and says when it is not set up", async () => {
  const image = "data:image/png;base64,iVBORw0KGgo=";
  const body = { prompt: "make it brighter", image, width: 512, height: 512 };
  assert.equal((await visitor().send("POST", "/api/photo-edit", body)).status, 401);
  const boss = await admin();
  assert.equal((await boss.send("POST", "/api/photo-edit", { ...body, prompt: " " })).error, "aiPromptEmpty");
  for (const wrong of [undefined, "https://example.com/a.png", "data:text/html;base64,QUJD"]) assert.equal((await boss.send("POST", "/api/photo-edit", { ...body, image: wrong })).status, 400);
  const res = await boss.send("POST", "/api/photo-edit", body);
  assert.deepEqual([res.status, res.error], [503, "aiNotSetUp"]);
});
