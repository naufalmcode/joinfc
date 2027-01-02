import test from "node:test";
import assert from "node:assert/strict";
import { admin } from "./setup.mts";

test("the type and the opponent are kept apart", async () => {
  const boss = await admin();
  const body = { title: "Jenis", location: "L", eventDate: "2030-01-01T12:00:00Z", bankAccount: "BCA 123456 a/n Tes", maxPlayers: 10, maxGoalkeepers: 2 };
  const sparring = (await boss.post("/api/events", { ...body, eventType: "sparring", opponent: "Garuda" })).data;
  assert.deepEqual([sparring.eventType, sparring.opponent], ["sparring", "Garuda"]);
  const changed = (await boss.put(`/api/events/${sparring.id}`, { eventType: " Turnamen ", opponent: "Garuda" })).data;
  assert.deepEqual([changed.eventType, changed.opponent], ["Turnamen", "Garuda"]);
  const other = (await boss.post("/api/events", { ...body, eventType: "internal", opponent: "Elang" })).data;
  assert.deepEqual([other.eventType, other.opponent], ["internal", "Elang"]);
});

test("the opponent is cleared when the box is unticked", async () => {
  const boss = await admin();
  const made = (await boss.post("/api/events", { title: "Lawan", location: "L", eventDate: "2030-01-01T12:00:00Z", bankAccount: "BCA 123456 a/n Tes", maxPlayers: 10, maxGoalkeepers: 2, eventType: "Lawan", opponent: "Garuda" })).data;
  assert.equal(made.opponent, "Garuda");
  assert.equal((await boss.put(`/api/events/${made.id}`, { eventType: "Lawan", opponent: "" })).data.opponent, null);
});
