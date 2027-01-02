import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { admin, db, newEvent, player, reset } from "./setup.mts";

before(reset);
after(() => db.$disconnect());

const base = { title: "Main", location: "Lapangan", eventDate: "2030-01-01T19:00:00Z", bankAccount: "BCA 1 a/n A", maxPlayers: 14 };

test("the opponent is saved and shown, and can be cleared", async () => {
  const boss = await admin();
  const made = await boss.post("/api/events", { ...base, opponent: " Garuda FC " });
  assert.equal(made.data.opponent, "Garuda FC");
  const me = await player("@Lawan2027", "Si Lawan");
  assert.equal((await me.get(`/api/events/${made.data.id}`)).data.opponent, "Garuda FC");
  assert.equal((await boss.put(`/api/events/${made.data.id}`, { opponent: "" })).data.opponent, null);
});

test("closing with a result keeps score and scorers; all of it is optional", async () => {
  const boss = await admin();
  const event = await newEvent();
  const result = { home: 3, away: 1, scorers: [{ name: "Budi", goals: 2 }, { name: "Eko", goals: 1 }] };
  const closed = await boss.put(`/api/events/${event.id}`, { status: "closed", result });
  assert.deepEqual([closed.data.status, JSON.parse(closed.data.result)], ["closed", result]);
  assert.equal((await boss.put(`/api/events/${event.id}`, { status: "open" })).data.result, closed.data.result);
  // Closing needs both scores
  for (const without of [null, { home: 2, away: null, scorers: [] }]) {
    const res = await boss.put(`/api/events/${event.id}`, { status: "closed", result: without });
    assert.deepEqual([res.status, res.error], [400, "scoreRequired"]);
  }
});

test("a player can say who invited them, and only the admin sees it", async () => {
  const boss = await admin();
  const event = await newEvent();
  const me = await player("@Diajak2027", "Si Diajak");
  assert.equal((await me.post(`/api/events/${event.id}/register`, { phone: "08123456789", invitedBy: "  Budi Tetangga " })).status, 201);
  const [mine] = (await me.get(`/api/events/${event.id}`)).data.registrations;
  assert.equal("invitedBy" in mine, false);
  const [seen] = (await boss.get(`/api/events/${event.id}`)).data.registrations;
  assert.equal(seen.invitedBy, "Budi Tetangga");
});
