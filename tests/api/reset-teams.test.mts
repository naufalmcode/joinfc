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
  await db.event.update({ where: { id: event.id }, data: { teamInfo } });
  await db.eventRegistration.create({ data: { eventId: event.id, name: "A", phone: "", status: "registered", positionPrefs: '["cm"]', teamNumber: 1, assignedPosition: "cm", paymentStatus: "paid" } });

  for (const v of [visitor(), await player("@Batal2027", "Si Batal")]) {
    assert.equal((await v.del(`/api/events/${event.id}/split-teams`)).status, 401);
  }
  assert.equal((await boss.del(`/api/events/${event.id}/split-teams`)).status, 200);
  const [reg] = await db.eventRegistration.findMany({ where: { eventId: event.id } });
  assert.deepEqual([reg.teamNumber, reg.assignedPosition, reg.status, reg.paymentStatus], [null, null, "registered", "paid"]);
  assert.equal((await db.event.findUniqueOrThrow({ where: { id: event.id } })).teamInfo, teamInfo);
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
