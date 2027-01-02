import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { admin, db, newEvent, player, reset, visitor } from "./setup.mts";
import { buildPositions } from "../../src/lib/formations.ts";

before(reset);
after(() => db.$disconnect());

const MINI = JSON.stringify(buildPositions("miniSoccer", "7", []));
const match = (data: Record<string, unknown> = {}) =>
  newEvent({ matchMode: true, gameType: "miniSoccer", teamCount: 2, maxPlayers: 14, matchPositions: MINI, ...data });
const seed = (eventId: string, name: string, extra: Record<string, unknown> = {}) =>
  db.eventRegistration.create({ data: { eventId, name, phone: "", status: "registered", positionPrefs: '["cm"]', ...extra } });
const at = (teamNumber: number, assignedPosition: string) => ({ teamNumber, assignedPosition });
const stateOf = async (eventId: string) => Object.fromEntries(
  (await db.eventRegistration.findMany({ where: { eventId } })).map((r) => [r.name, [r.status, r.teamNumber, r.assignedPosition]]));
const captains = async (eventId: string) =>
  JSON.parse((await db.event.findUniqueOrThrow({ where: { id: eventId } })).teamInfo ?? "[]").map((t: { captain?: string }) => t.captain);

test("only admins move players or change their choices", async () => {
  const event = await match();
  const a = await seed(event.id, "A", at(1, "cm"));
  const b = await seed(event.id, "B", at(2, "st"));
  for (const v of [visitor(), await player("@Tukar2027", "Si Tukar")]) {
    assert.equal((await v.post(`/api/events/${event.id}/swap`, { id: a.id, withId: b.id })).status, 401);
    assert.equal((await v.patch(`/api/events/registrations/${a.id}`, { positionPrefs: ["st"] })).status, 401);
  }
});

test("an admin swaps two players, and the captain's band stays with the team", async () => {
  const boss = await admin();
  const event = await match();
  const a = await seed(event.id, "A", at(1, "cm"));
  const b = await seed(event.id, "B", at(2, "st"));
  await db.event.update({ where: { id: event.id }, data: { teamInfo: JSON.stringify([{ name: "", color: "#dc2626", captain: a.id }, { name: "", color: "#2563eb", captain: b.id }]) } });
  assert.equal((await boss.post(`/api/events/${event.id}/swap`, { id: a.id, withId: b.id })).status, 200);
  assert.deepEqual(await stateOf(event.id), { A: ["registered", 2, "st"], B: ["registered", 1, "cm"] });
  assert.deepEqual(await captains(event.id), [b.id, a.id]);
});

test("a swap with someone on the waiting list trades the places", async () => {
  const boss = await admin();
  const event = await match();
  const a = await seed(event.id, "Main", at(1, "cm"));
  const b = await seed(event.id, "Antre", { status: "waiting" });
  await boss.post(`/api/events/${event.id}/swap`, { id: a.id, withId: b.id });
  assert.deepEqual(await stateOf(event.id), { Main: ["waiting", null, null], Antre: ["registered", 1, "cm"] });
});

test("an admin moves a player to an empty place, but never into a full one", async () => {
  const boss = await admin();
  const event = await match();
  const a = await seed(event.id, "A", at(1, "cm"));
  await seed(event.id, "B", at(2, "cm"));
  const move = (teamNumber: number, positionId: string) => boss.post(`/api/events/${event.id}/swap`, { id: a.id, teamNumber, positionId });
  assert.equal((await move(2, "cm")).error, "placeTaken");
  assert.equal((await move(3, "st")).error, "placeUnknown");
  assert.equal((await move(2, "libero")).error, "placeUnknown");
  assert.equal((await move(2, "st")).status, 200);
  assert.deepEqual((await stateOf(event.id)).A, ["registered", 2, "st"]);
});

test("cancelled, foreign and teamless pairs cannot be swapped", async () => {
  const boss = await admin();
  const event = await match();
  const a = await seed(event.id, "A", at(1, "cm"));
  const gone = await seed(event.id, "Batal", { status: "cancelled" });
  const c = await seed(event.id, "C");
  const d = await seed(event.id, "D");
  for (const [id, withId] of [[a.id, gone.id], [a.id, a.id], [a.id, "tidak-ada"], [c.id, d.id]]) {
    assert.equal((await boss.post(`/api/events/${event.id}/swap`, { id, withId })).status, 400);
  }
});

test("an admin changes the order of someone's choices", async () => {
  const boss = await admin();
  const event = await match();
  const a = await seed(event.id, "A");
  const set = (positionPrefs: unknown) => boss.patch(`/api/events/registrations/${a.id}`, { positionPrefs });
  const saved = async () => {
    const r = await db.eventRegistration.findUniqueOrThrow({ where: { id: a.id } });
    return [JSON.parse(r.positionPrefs), r.position];
  };
  assert.equal((await set(["st", "cm"])).status, 200);
  assert.deepEqual(await saved(), [["st", "cm"], "player"]);
  await set(["kiper", "st"]);
  assert.deepEqual(await saved(), [["kiper"], "goalkeeper"]);
  for (const bad of [[], ["libero"], ["st", "st"], "st"]) assert.equal((await set(bad)).error, "prefsInvalid");
});
