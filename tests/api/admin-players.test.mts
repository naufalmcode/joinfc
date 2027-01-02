import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { admin, db, newEvent, player, reset, visitor } from "./setup.mts";
import { buildPositions } from "../../src/lib/formations.ts";

before(reset);
after(() => db.$disconnect());

const MINI = JSON.stringify(buildPositions("miniSoccer", "7", []));
const match = (data: Record<string, unknown> = {}) =>
  newEvent({ matchMode: true, gameType: "miniSoccer", teamCount: 2, maxPlayers: 14, matchPositions: MINI, ...data });
const regsOf = (eventId: string) => db.eventRegistration.findMany({ where: { eventId }, orderBy: { createdAt: "asc" } });
const stateOf = async (eventId: string) =>
  Object.fromEntries((await regsOf(eventId)).map((r) => [r.name, [r.status, r.teamNumber, r.assignedPosition]]));
const seed = (eventId: string, name: string, extra: Record<string, unknown> = {}) =>
  db.eventRegistration.create({ data: { eventId, name, phone: "", status: "registered", positionPrefs: '["tengah"]', ...extra } });

test("only admins add players", async () => {
  const event = await match();
  for (const v of [visitor(), await player("@Tamu2027", "Si Tamu")]) {
    assert.equal((await v.post(`/api/events/${event.id}/registrations`, { name: "Teman", position: "tengah" })).status, 401);
  }
  assert.equal((await regsOf(event.id)).length, 0);
});

test("an admin adds a friend without an account", async () => {
  const boss = await admin();
  const event = await match();
  const add = (body: Record<string, unknown>) => boss.post(`/api/events/${event.id}/registrations`, body);
  assert.equal((await add({ name: "  Teman Budi ", position: "tengah", paid: true })).status, 201);
  assert.equal((await add({ name: "Kiper Tamu", position: "kiper" })).status, 201);
  assert.equal((await add({ name: "Bebas", position: "" })).status, 201);
  assert.equal((await add({ name: " ", position: "tengah" })).error, "guestName");
  assert.equal((await add({ name: "X", position: "libero" })).error, "guestPosition");
  const [a, b, c] = await regsOf(event.id);
  assert.deepEqual([a.name, a.playerId, a.paymentStatus, !!a.paidAt, a.position, JSON.parse(a.positionPrefs)], ["Teman Budi", null, "paid", true, "player", ["tengah", "bek", "sayap", "striker"]]);
  assert.deepEqual([b.position, b.positionPrefs, b.paymentStatus], ["goalkeeper", '["kiper"]', "unpaid"]);
  assert.deepEqual(JSON.parse(c.positionPrefs), ["bek", "tengah", "sayap", "striker"]);
});

test("a full event puts a guest on the waiting list, and a removal moves the paid one up first", async () => {
  const boss = await admin();
  const event = await match({ teamCount: 1, maxPlayers: 2 });
  const first = await seed(event.id, "A");
  await seed(event.id, "B");
  await seed(event.id, "Belum", { status: "waiting" });
  await seed(event.id, "Lunas", { status: "waiting", paymentStatus: "paid", paidAt: new Date() });
  assert.equal((await boss.post(`/api/events/${event.id}/registrations`, { name: "Tamu", position: "tengah" })).data.status, "waiting");
  assert.equal((await boss.del(`/api/events/registrations/${first.id}`)).status, 200);
  assert.deepEqual(Object.fromEntries((await regsOf(event.id)).map((r) => [r.name, r.status])),
    { B: "registered", Belum: "waiting", Lunas: "registered", Tamu: "waiting" });
});

test("without match mode the waiting list moves up by position", async () => {
  const boss = await admin();
  const event = await newEvent({ maxPlayers: 1, maxGoalkeepers: 1 });
  const keeper = await seed(event.id, "Kiper", { position: "goalkeeper" });
  await seed(event.id, "Pemain", { position: "player" });
  await seed(event.id, "Antre Pemain", { position: "player", status: "waiting" });
  await seed(event.id, "Antre Kiper", { position: "goalkeeper", status: "waiting" });
  await boss.del(`/api/events/registrations/${keeper.id}`);
  assert.deepEqual(Object.fromEntries((await regsOf(event.id)).map((r) => [r.name, r.status])),
    { Pemain: "registered", "Antre Pemain": "waiting", "Antre Kiper": "registered" });
});

test("after the split, the place of someone removed goes to the next paid player", async () => {
  const boss = await admin();
  const event = await match({ maxPlayers: 14 });
  const paid = { paymentStatus: "paid", paidAt: new Date() };
  const out = await seed(event.id, "Batal", { ...paid, teamNumber: 2, assignedPosition: "tengah" });
  await seed(event.id, "Tetap", { ...paid, teamNumber: 1, assignedPosition: "tengah" });
  await seed(event.id, "Cadang", { ...paid, status: "waiting" });
  await boss.del(`/api/events/registrations/${out.id}`);
  assert.deepEqual(await stateOf(event.id), { Tetap: ["registered", 1, "tengah"], Cadang: ["registered", 2, "tengah"] });
});
