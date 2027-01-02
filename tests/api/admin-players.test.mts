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
  db.eventRegistration.create({ data: { eventId, name, phone: "", status: "registered", positionPrefs: '["cm"]', ...extra } });

test("only admins add players", async () => {
  const event = await match();
  for (const v of [visitor(), await player("@Tamu2027", "Si Tamu")]) {
    assert.equal((await v.post(`/api/events/${event.id}/registrations`, { name: "Teman", position: "cm" })).status, 401);
  }
  assert.equal((await regsOf(event.id)).length, 0);
});

test("an admin adds a friend without an account", async () => {
  const boss = await admin();
  const event = await match();
  const add = (body: Record<string, unknown>) => boss.post(`/api/events/${event.id}/registrations`, body);
  assert.equal((await add({ name: "  Teman Budi ", position: "cm", paid: true })).status, 201);
  assert.equal((await add({ name: "Kiper Tamu", position: "kiper" })).status, 201);
  assert.equal((await add({ name: "Bebas", position: "" })).status, 201);
  assert.equal((await add({ name: " ", position: "cm" })).error, "guestName");
  assert.equal((await add({ name: "X", position: "libero" })).error, "guestPosition");
  // By name: times are kept to the second, so quick additions have no order
  const all = await regsOf(event.id);
  const [a, b, c] = ["Teman Budi", "Kiper Tamu", "Bebas"].map((name) => all.find((r) => r.name === name)!);
  assert.deepEqual([a.name, a.playerId, a.paymentStatus, !!a.paidAt, a.position, JSON.parse(a.positionPrefs)], ["Teman Budi", null, "paid", true, "player", ["cm", "cb", "rm", "lm", "st"]]);
  assert.deepEqual([b.position, b.positionPrefs, b.paymentStatus], ["goalkeeper", '["kiper"]', "unpaid"]);
  assert.deepEqual(JSON.parse(c.positionPrefs), ["cb", "cm", "rm", "lm", "st"]);
});

test("a full event puts a guest on the waiting list, and a removal moves the paid one up first", async () => {
  const boss = await admin();
  const event = await match({ teamCount: 1, maxPlayers: 2 });
  const first = await seed(event.id, "A");
  await seed(event.id, "B");
  await seed(event.id, "Belum", { status: "waiting" });
  await seed(event.id, "Lunas", { status: "waiting", paymentStatus: "paid", paidAt: new Date() });
  assert.equal((await boss.post(`/api/events/${event.id}/registrations`, { name: "Tamu", position: "cm" })).data.status, "waiting");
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
  const out = await seed(event.id, "Batal", { ...paid, teamNumber: 2, assignedPosition: "cm" });
  await seed(event.id, "Tetap", { ...paid, teamNumber: 1, assignedPosition: "cm" });
  await seed(event.id, "Cadang", { ...paid, status: "waiting" });
  await boss.del(`/api/events/registrations/${out.id}`);
  assert.deepEqual(await stateOf(event.id), { Tetap: ["registered", 1, "cm"], Cadang: ["registered", 2, "cm"] });
});

test("cancel keeps the record, frees the place, and choosing a payment status brings the person back", async () => {
  const boss = await admin();
  const event = await match({ maxPlayers: 14 });
  const paid = { paymentStatus: "paid", paidAt: new Date() };
  const out = await seed(event.id, "Batal", { ...paid, teamNumber: 2, assignedPosition: "cm", groupNumber: 1 });
  await seed(event.id, "Tetap", { ...paid, teamNumber: 1, assignedPosition: "cm" });
  await seed(event.id, "Antre", { ...paid, status: "waiting" });
  const set = (body: Record<string, unknown>) => boss.patch(`/api/events/registrations/${out.id}`, body);

  assert.equal((await set({ status: "cancelled" })).status, 200);
  assert.deepEqual(await stateOf(event.id),
    { Batal: ["cancelled", null, null], Tetap: ["registered", 1, "cm"], Antre: ["registered", 2, "cm"] });
  const [gone] = await regsOf(event.id);
  assert.deepEqual([gone.paymentStatus, gone.groupNumber], ["paid", null]);

  assert.equal((await boss.post(`/api/events/${event.id}/split-teams`, {})).status, 200);
  assert.deepEqual((await stateOf(event.id)).Batal, ["cancelled", null, null]);

  await set({ paymentStatus: "unpaid" });
  assert.deepEqual((await regsOf(event.id)).map((r) => [r.name, r.status, r.paymentStatus])[0], ["Batal", "registered", "unpaid"]);
});

test("someone brought back waits when the event is full", async () => {
  const boss = await admin();
  const event = await match({ teamCount: 1, maxPlayers: 1 });
  const out = await seed(event.id, "Batal", { status: "cancelled" });
  await seed(event.id, "Isi");
  await boss.patch(`/api/events/registrations/${out.id}`, { paymentStatus: "paid" });
  assert.deepEqual((await stateOf(event.id)).Batal, ["waiting", null, null]);
});

test("players see their own cancellation but nobody else's", async () => {
  const event = await match();
  const me = await player("@Lihat2027", "Si Lihat");
  const own = await db.player.findFirstOrThrow({ where: { nickname: "Si Lihat" } });
  await seed(event.id, "Saya", { status: "cancelled", playerId: own.id });
  await seed(event.id, "Orang", { status: "cancelled" });
  await seed(event.id, "Main");
  const seen = await me.get(`/api/events/${event.id}`);
  assert.deepEqual(seen.data.registrations.map((r: { name: string }) => r.name).sort(), ["Main", "Saya"]);
});
