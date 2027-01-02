import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { admin, db, player, reset } from "./setup.mts";

before(reset);
after(() => db.$disconnect());

const base = { title: "Main", location: "Lapangan", eventDate: "2030-01-01T19:00:00Z", bankAccount: "BCA 1 a/n A", maxPlayers: 14 };

test("the entry fee is saved, changed, cleared and shown to players", async () => {
  const boss = await admin();
  const made = await boss.post("/api/events", { ...base, fee: 50000 });
  assert.equal(made.data.fee, 50000);
  const me = await player("@Htm2027", "Si Htm");
  assert.equal((await me.get(`/api/events/${made.data.id}`)).data.fee, 50000);

  const put = (body: Record<string, unknown>) => boss.put(`/api/events/${made.data.id}`, body);
  assert.equal((await put({ fee: 75000 })).data.fee, 75000);
  assert.equal((await put({ fee: -5 })).status, 400);
  assert.equal((await put({ title: "Baru" })).data.fee, 75000);
  assert.equal((await put({ fee: null })).data.fee, null);
  assert.equal((await boss.post("/api/events", { ...base, fee: "abc" })).status, 400);
  assert.equal((await boss.post("/api/events", base)).data.fee, null);
});

test("the goalkeeper can have a fee of their own", async () => {
  const boss = await admin();
  const made = await boss.post("/api/events", { ...base, fee: 50000, goalkeeperFee: 25000 });
  assert.equal(made.data.goalkeeperFee, 25000);
  const me = await player("@HtmKiper2027", "Si Kiper");
  assert.equal((await me.get(`/api/events/${made.data.id}`)).data.goalkeeperFee, 25000);

  const put = (body: Record<string, unknown>) => boss.put(`/api/events/${made.data.id}`, body);
  assert.equal((await put({ goalkeeperFee: 0 })).data.goalkeeperFee, 0);
  assert.equal((await put({ goalkeeperFee: -5 })).status, 400);
  assert.equal((await put({ title: "Baru" })).data.goalkeeperFee, 0);
  assert.equal((await put({ goalkeeperFee: null })).data.goalkeeperFee, null);
  assert.equal((await boss.post("/api/events", { ...base, goalkeeperFee: "abc" })).status, 400);
  assert.equal((await boss.post("/api/events", base)).data.goalkeeperFee, null);
});
