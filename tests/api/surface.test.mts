import test from "node:test";
import assert from "node:assert/strict";
import { admin, player } from "./setup.mts";

test("the pitch surface is kept, shown to players, and unknown values are dropped", async () => {
  const boss = await admin();
  const body = { title: "Lapangan", location: "L", eventDate: "2030-01-01T12:00:00Z", bankAccount: "BCA 123456 a/n Tes", maxPlayers: 10, maxGoalkeepers: 2 };
  const made = (await boss.post("/api/events", { ...body, surface: "synthetic" })).data;
  assert.equal(made.surface, "synthetic");
  const me = await player("@Rumput2027", "Si Rumput");
  assert.equal((await me.get(`/api/events/${made.id}`)).data.surface, "synthetic");
  assert.equal((await boss.put(`/api/events/${made.id}`, { surface: "grass" })).data.surface, "grass");
  assert.equal((await boss.put(`/api/events/${made.id}`, { title: "B" })).data.surface, "grass");
  assert.equal((await boss.put(`/api/events/${made.id}`, { surface: "karpet" })).data.surface, null);
  assert.equal((await boss.post("/api/events", body)).data.surface, null);
});
