import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { admin, db, newEvent, player, reset, visitor } from "./setup.mts";
import { buildPositions } from "../../src/lib/formations.ts";

before(reset);
after(() => db.$disconnect());

const MINI = JSON.stringify(buildPositions("miniSoccer", "7", []));

test("an admin can undo the team split, and only an admin", async () => {
  const boss = await admin();
  const event = await newEvent({ matchMode: true, gameType: "miniSoccer", teamCount: 2, maxPlayers: 14, matchPositions: MINI });
  const teamInfo = JSON.stringify([{ name: "Merah", color: "#dc2626" }, { name: "Biru", color: "#2563eb" }]);
  await db.event.update({ where: { id: event.id }, data: { teamInfo: JSON.stringify([
    { name: "Merah", color: "#dc2626", captain: "x", numbers: { x: 9 } }, { name: "Biru", color: "#2563eb", captain: "y" },
  ]) } });
  // Put on the waiting list by the split because no position fitted
  await db.eventRegistration.create({ data: { eventId: event.id, name: "Z", phone: "", status: "waiting", positionPrefs: '["cm"]' } });
  await db.eventRegistration.create({ data: { eventId: event.id, name: "A", phone: "", status: "registered", positionPrefs: '["cm"]', teamNumber: 1, assignedPosition: "cm", paymentStatus: "paid" } });

  for (const v of [visitor(), await player("@Batal2027", "Si Batal")]) {
    assert.equal((await v.del(`/api/events/${event.id}/split-teams`)).status, 401);
  }
  assert.equal((await boss.del(`/api/events/${event.id}/split-teams`)).status, 200);
  const regs = await db.eventRegistration.findMany({ where: { eventId: event.id } });
  assert.deepEqual(regs.map((r) => r.status), ["registered", "registered"]);
  const reg = regs.find((r) => r.name === "A")!;
  assert.deepEqual([reg.teamNumber, reg.assignedPosition, reg.status, reg.paymentStatus], [null, null, "registered", "paid"]);
  // Names and colours stay; captains and chosen numbers belonged to the split
  assert.deepEqual(JSON.parse((await db.event.findUniqueOrThrow({ where: { id: event.id } })).teamInfo!),
    JSON.parse(teamInfo).map((t: object) => ({ ...t, captain: null })));
  assert.equal((await boss.del("/api/events/tidak-ada/split-teams")).status, 400);
});

test("the event page gets the players' view, also for an admin", async () => {
  const boss = await admin();
  const event = await newEvent({ matchMode: true, gameType: "miniSoccer", teamCount: 2, maxPlayers: 14, matchPositions: MINI });
  await db.eventRegistration.create({ data: { eventId: event.id, name: "B", phone: "0812", status: "registered", positionPrefs: "[]", teamNumber: 1, assignedPosition: "cm" } });
  const full = (await boss.get(`/api/events/${event.id}`)).data.registrations[0];
  assert.deepEqual([full.phone, full.teamNumber], ["0812", 1]);
  const seen = (await boss.get(`/api/events/${event.id}?view=player`)).data.registrations[0];
  assert.deepEqual([seen.phone, seen.teamNumber], [undefined, null]);
});

test("teams fill in order, unless the admin asks for random", async () => {
  const boss = await admin();
  const event = await newEvent({ matchMode: true, gameType: "miniSoccer", teamCount: 2, maxPlayers: 14, matchPositions: MINI });
  await db.eventRegistration.create({ data: { eventId: event.id, name: "Sendiri", phone: "", status: "registered", positionPrefs: '["cm"]' } });
  const teamAfter = async (body?: object) => {
    assert.equal((await boss.post(`/api/events/${event.id}/split-teams`, body)).status, 200);
    return (await db.eventRegistration.findFirstOrThrow({ where: { eventId: event.id } })).teamNumber;
  };
  for (let i = 0; i < 3; i++) assert.equal(await teamAfter(), 1);
  // One of two teams; 20 tries without ever seeing Tim 2 is one in a million
  let second = false;
  for (let i = 0; i < 20 && !second; i++) second = (await teamAfter({ order: "random" })) === 2;
  assert.ok(second);
});
