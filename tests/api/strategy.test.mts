import test from "node:test";
import assert from "node:assert/strict";
import { admin, player } from "./setup.mts";

test("the strategy is kept, shown to players, and unknown values mean the club's own", async () => {
  const boss = await admin();
  const body = { title: "Strategi", location: "L", eventDate: "2030-01-01T12:00:00Z", bankAccount: "BCA 123456 a/n Tes", maxPlayers: 10, maxGoalkeepers: 2 };
  const made = (await boss.post("/api/events", { ...body, strategy: "gegenpress" })).data;
  assert.equal(made.strategy, "gegenpress");
  const me = await player("@Strategi2027", "Si Strategi");
  assert.equal((await me.get(`/api/events/${made.id}`)).data.strategy, "gegenpress");
  assert.equal((await boss.put(`/api/events/${made.id}`, { title: "B" })).data.strategy, "gegenpress");
  assert.notEqual((await me.put(`/api/events/${made.id}`, { strategy: "park" })).status, 200);
  for (const strategy of ["", "ngawur", "joinfc"]) assert.equal((await boss.put(`/api/events/${made.id}`, { strategy })).data.strategy, null);
  assert.equal((await boss.post("/api/events", body)).data.strategy, null);
});
