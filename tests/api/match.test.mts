import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { admin, db, newEvent, player, reset, visitor } from "./setup.mts";
import { buildPositions } from "../../src/lib/formations.ts";

before(reset);
after(() => db.$disconnect());

const MINI = buildPositions("miniSoccer", "7", []);
const outfield = ["cb", "cm", "rm", "st"];

/** A match event with `size` registrations; the first ones paid first. */
async function matchEvent(size: number, data: Record<string, unknown> = {}) {
  const event = await newEvent({ matchMode: true, gameType: "miniSoccer", teamCount: 2, maxPlayers: 14, matchPositions: JSON.stringify(MINI), ...data });
  await db.eventRegistration.createMany({
    data: Array.from({ length: size }, (_, i) => ({
      id: `${event.id}-${i}`, eventId: event.id, name: `P${i}`, phone: "", status: "registered",
      paymentStatus: "paid", paidAt: new Date(1_800_000_000_000 + i * 1000),
      positionPrefs: JSON.stringify(i === 0 || i === 7 ? ["kiper"] : [...outfield.slice(i % 4), ...outfield.slice(0, i % 4)]),
    })),
  });
  const ids = (...indexes: number[]) => indexes.map((i) => `${event.id}-${i}`);
  const regs = () => db.eventRegistration.findMany({ where: { eventId: event.id } });
  return { event, ids, regs };
}

test("game type is stored and unknown values are dropped", async () => {
  const boss = await admin();
  const body = { title: "A", location: "L", eventDate: "2030-01-01T12:00:00Z", bankAccount: "x", matchMode: true, teamCount: 4, matchPositions: MINI };
  const made = await boss.post("/api/events", { ...body, gameType: "miniSoccer" });
  assert.equal(made.status, 201);
  assert.equal(made.data.gameType, "miniSoccer");
  assert.equal(made.data.maxPlayers, 28);
  assert.equal(JSON.parse(made.data.matchPositions)[1].role, "cb");
  assert.equal((await boss.send("PUT", `/api/events/${made.data.id}`, { gameType: "football" })).data.gameType, "football");
  assert.equal((await boss.send("PUT", `/api/events/${made.data.id}`, { title: "B" })).data.gameType, "football");
  for (const gone of ["futsal", "catur"]) assert.equal((await boss.send("PUT", `/api/events/${made.data.id}`, { gameType: gone })).data.gameType, null);
});

test("one outfield position needs no ranking", async () => {
  const event = await newEvent({ matchMode: true, gameType: "miniSoccer", teamCount: 2, maxPlayers: 10, matchPositions: JSON.stringify([{ id: "kiper", role: "kiper", name: "GK", perTeam: 1, isGoalkeeper: true }, { id: "bebas", name: "Bebas", perTeam: 6 }]) });
  const [a, b] = [await player("@Bebas1", "Bebas Satu"), await player("@Bebas2", "Bebas Dua")];
  assert.equal((await a.post(`/api/events/${event.id}/register`, { position: "player", phone: "+6281234567890" })).status, 201);
  assert.equal((await b.post(`/api/events/${event.id}/register`, { position: "goalkeeper", phone: "+6281234567890" })).status, 201);
  const regs = await db.eventRegistration.findMany({ where: { eventId: event.id }, orderBy: { createdAt: "asc" } });
  const byName = Object.fromEntries(regs.map((r) => [r.name, [r.position, r.positionPrefs]]));
  assert.deepEqual(byName, { "Bebas Satu": ["player", '["bebas"]'], "Bebas Dua": ["goalkeeper", '["kiper"]'] });
});

test("mini soccer players still have to rank", async () => {
  const { event } = await matchEvent(0);
  const p = await player("@Ranker1", "Si Ranker");
  assert.equal((await p.post(`/api/events/${event.id}/register`, { position: "player", phone: "+6281234567890" })).status, 400);
});

test("groups are saved, replaced and cleared", async () => {
  const boss = await admin();
  const { event, ids, regs } = await matchEvent(8);
  const groupsOf = async () => Object.fromEntries((await regs()).filter((r) => r.groupNumber !== null).map((r) => [r.name, r.groupNumber]));
  const save = (groups: unknown) => boss.send("PUT", `/api/events/${event.id}/groups`, { groups });
  assert.equal((await save([ids(0, 1, 2), ids(4, 5)])).status, 200);
  assert.deepEqual(await groupsOf(), { P0: 1, P1: 1, P2: 1, P4: 2, P5: 2 });
  assert.equal((await save([ids(5, 6)])).status, 200);
  assert.deepEqual(await groupsOf(), { P5: 1, P6: 1 });

  const other = await matchEvent(2);
  for (const [groups, code] of [
    [[ids(1)], "groupTooSmall"],
    [[ids(1, 1)], "groupDuplicate"],
    [[ids(1, 2), ids(2, 3)], "groupDuplicate"],
    [[[...ids(1), ...other.ids(0)]], "groupUnknown"],
    [[[1, null]], "groupUnknown"],
    ["x", "groupUnknown"],
  ] as const) {
    const res = await save(groups);
    assert.deepEqual([res.status, res.error], [400, code]);
  }
  assert.deepEqual(await groupsOf(), { P5: 1, P6: 1 });
  assert.equal((await save([])).status, 200);
  assert.deepEqual(await groupsOf(), {});
  assert.equal((await boss.send("PUT", "/api/events/none/groups", { groups: [] })).status, 404);
});

test("only admins make groups and players never see them", async () => {
  const boss = await admin();
  const { event, ids } = await matchEvent(4);
  const p = await player("@Intip1", "Si Intip");
  for (const v of [visitor(), p]) assert.equal((await v.send("PUT", `/api/events/${event.id}/groups`, { groups: [ids(1, 2)] })).status, 401);
  assert.equal((await boss.send("PUT", `/api/events/${event.id}/groups`, { groups: [ids(1, 2)] })).status, 200);
  assert.ok((await boss.get(`/api/events/${event.id}`)).text.includes("groupNumber"));
  for (const path of ["/api/events", `/api/events/${event.id}`]) assert.ok(!(await p.get(path)).text.includes("groupNumber"));
});

test("splitting keeps a group together and fills the waiting list", async () => {
  const boss = await admin();
  const { event, ids, regs } = await matchEvent(16);
  await db.eventRegistration.update({ where: { id: ids(3)[0] }, data: { status: "waiting" } });
  await boss.send("PUT", `/api/events/${event.id}/groups`, { groups: [ids(1, 2, 3, 9)] });
  const res = await boss.post(`/api/events/${event.id}/split-teams`);
  assert.deepEqual([res.status, res.data], [200, { assigned: 14, waiting: 2, emptySlots: 0 }]);
  const after = await regs();
  assert.equal(new Set(after.filter((r) => r.groupNumber === 1).map((r) => r.teamNumber)).size, 1);
  assert.deepEqual(after.filter((r) => r.status === "waiting").map((r) => r.name).sort(), ["P14", "P15"]);
  assert.ok(after.every((r) => (r.status === "waiting") === (r.teamNumber === null)));
});

test("an impossible split changes nothing", async () => {
  const boss = await admin();
  const { event, ids, regs } = await matchEvent(14);
  await boss.post(`/api/events/${event.id}/split-teams`);
  const teams = async () => (await regs()).map((r) => [r.id, r.teamNumber, r.assignedPosition]).sort();
  const before = await teams();
  for (const [groups, code] of [
    [[ids(0, 1, 2, 3, 4, 5, 6, 7)], "groupTooBig"],
    [[ids(0, 1, 2, 3), ids(4, 5, 6, 7), ids(8, 9, 10, 11)], "groupsDontFit"],
  ] as const) {
    await boss.send("PUT", `/api/events/${event.id}/groups`, { groups });
    const res = await boss.post(`/api/events/${event.id}/split-teams`);
    assert.deepEqual([res.status, res.error], [400, code]);
    assert.deepEqual(await teams(), before);
  }
});

test("the report shows who is on the waiting list", async () => {
  const boss = await admin();
  const { event, ids } = await matchEvent(2, { title: "JOIN FC / GOLBA: tanding" });
  await db.eventRegistration.update({ where: { id: ids(1)[0] }, data: { status: "waiting" } });
  for (const query of [`type=event&id=${event.id}`, "type=all-events"]) {
    const res = await fetch(`${process.env.TEST_BASE_URL}/api/reports?${query}`, { headers: { cookie: `jfc_admin_token=${boss.jar.jfc_admin_token}` } });
    assert.equal(res.status, 200, query);
    const book = XLSX.read(new Uint8Array(await res.arrayBuffer()));
    const rows = book.SheetNames.flatMap((n) => XLSX.utils.sheet_to_json<{ Nama: string; Telepon: string; Status: string }>(book.Sheets[n]));
    const status = (name: string) => new Set(rows.filter((r) => r.Nama === name).map((r) => r.Status));
    assert.ok(status("P0").has("Terdaftar"));
    assert.ok(status("P1").has("Waiting List"));
  }
});

test("team names and colours are cleaned and kept", async () => {
  const boss = await admin();
  const { event } = await matchEvent(0);
  const save = (teamInfo: unknown) => boss.send("PUT", `/api/events/${event.id}`, { teamInfo });
  const res = await save([{ name: " Garuda ", color: "#FF0000", extra: 1 }, { name: "Elang", color: "javascript:x" }]);
  assert.equal(res.status, 200);
  assert.deepEqual(JSON.parse(res.data.teamInfo), [{ name: "Garuda", color: "#ff0000", captain: null }, { name: "Elang", color: "#2563eb", captain: null }]);
  assert.equal((await boss.send("PUT", `/api/events/${event.id}`, { title: "Baru" })).data.teamInfo, res.data.teamInfo);
  assert.equal((await (await player("@Warna1", "Si Warna")).send("PUT", `/api/events/${event.id}`, { teamInfo: [] })).status, 401);
});

test("every team gets a captain, whom the admin can change", async () => {
  const boss = await admin();
  const { event, regs } = await matchEvent(14);
  await boss.send("PUT", `/api/events/${event.id}`, { teamInfo: [{ name: "Garuda", color: "#ff0000" }] });
  await boss.post(`/api/events/${event.id}/split-teams`, { captains: "draw" });
  const info = async () => JSON.parse((await db.event.findUniqueOrThrow({ where: { id: event.id } })).teamInfo!);
  const teams = await info();
  const after = await regs();
  assert.equal(teams[0].name, "Garuda");
  assert.deepEqual(teams.map((t: { captain: string }) => after.find((r) => r.id === t.captain)?.teamNumber), [1, 2]);
  const other = after.find((r) => r.teamNumber === 1 && r.id !== teams[0].captain)!;
  await boss.send("PUT", `/api/events/${event.id}`, { teamInfo: [{ ...teams[0], captain: other.id }, teams[1]] });
  assert.deepEqual((await info()).map((t: { captain: string }) => t.captain), [other.id, teams[1].captain]);
});

test("the admin picks the captains by name, and they end up in different teams", async () => {
  const boss = await admin();
  const { event, ids, regs } = await matchEvent(14);
  const picked = ids(0, 1);
  const res = await boss.send("POST", `/api/events/${event.id}/split-teams`, { captains: picked });
  assert.equal(res.status, 200);
  const info = JSON.parse((await db.event.findUniqueOrThrow({ where: { id: event.id } })).teamInfo!);
  const after = await regs();
  assert.deepEqual(info.map((t: { captain: string }) => t.captain).sort(), [...picked].sort());
  info.forEach((t: { captain: string }, i: number) => assert.equal(after.find((r) => r.id === t.captain)?.teamNumber, i + 1));
  const sizes = [1, 2].map((n) => after.filter((r) => r.teamNumber === n).length);
  assert.deepEqual(sizes, [7, 7]);

  // One name is enough, although there are two teams
  assert.equal((await boss.send("POST", `/api/events/${event.id}/split-teams`, { captains: [picked[0]] })).status, 200);
  const one = JSON.parse((await db.event.findUniqueOrThrow({ where: { id: event.id } })).teamInfo!).map((t: { captain: string | null }) => t.captain);
  assert.deepEqual(one.filter(Boolean), [picked[0]]);
});

test("after the split a cancelled keeper is replaced by the waiting keeper", async () => {
  const boss = await admin();
  const { event, ids, regs } = await matchEvent(14);
  await boss.post(`/api/events/${event.id}/split-teams`);
  const add = (id: string, prefs: string, paidAt: number) => db.eventRegistration.create({ data: {
    id: `${event.id}-${id}`, eventId: event.id, name: id, phone: "", status: "waiting", paymentStatus: "paid",
    paidAt: new Date(paidAt), positionPrefs: prefs } });
  await add("outfield", '["cm"]', 1_900_000_000_000);
  await add("keeper", '["kiper"]', 1_900_000_001_000);
  const gone = (await regs()).find((r) => r.id === ids(0)[0])!;
  await boss.patch(`/api/events/registrations/${gone.id}`, { status: "cancelled" });
  const after = Object.fromEntries((await regs()).map((r) => [r.name, r]));
  assert.deepEqual([after.keeper.status, after.keeper.teamNumber, after.keeper.assignedPosition], ["registered", gone.teamNumber, "kiper"]);
  assert.equal(after.outfield.status, "waiting");
});

test("a paid player sees the teams but neither payments nor groups", async () => {
  const boss = await admin();
  const { event, ids } = await matchEvent(14);
  const p = await player("@Lihat1", "Si Lihat");
  const me = await db.player.findFirstOrThrow({ where: { nickname: "Si Lihat" } });
  await db.eventRegistration.update({ where: { id: ids(1)[0] }, data: { playerId: me.id, paymentStatus: "paid" } });
  assert.ok((await p.get(`/api/events/${event.id}`)).data.registrations.every((r: { teamNumber: number | null }) => r.teamNumber === null));
  await boss.post(`/api/events/${event.id}/split-teams`);
  const seen = await p.get(`/api/events/${event.id}`);
  assert.deepEqual([...new Set(seen.data.registrations.map((r: { teamNumber: number }) => r.teamNumber))].sort(), [1, 2]);
  for (const secret of ["paymentStatus", "paidAt", "groupNumber", "positionPrefs", "phone"]) assert.ok(!seen.text.includes(secret), secret);
});

test("paying after the split fills the empty place without moving anyone", async () => {
  const boss = await admin();
  const { event, ids, regs } = await matchEvent(0);
  const add = (i: number, paymentStatus: string, extra: Record<string, unknown>) => db.eventRegistration.create({ data: {
    id: `${event.id}-${i}`, eventId: event.id, name: `P${i}`, phone: "", status: "registered", paymentStatus, positionPrefs: '["cm"]', ...extra } });
  await add(0, "paid", { teamNumber: 1, assignedPosition: "cm" });
  await add(1, "unpaid", { status: "waiting" });
  assert.equal((await boss.patch(`/api/events/registrations/${ids(1)[0]}`, { paymentStatus: "paid" })).status, 200);
  const byName = Object.fromEntries((await regs()).map((r) => [r.name, [r.teamNumber, r.assignedPosition, r.status]]));
  assert.deepEqual(byName, { P0: [1, "cm", "registered"], P1: [2, "cm", "registered"] });
});

test("the split can leave every team without a captain, and one can be taken away", async () => {
  const boss = await admin();
  const { event, regs } = await matchEvent(14);
  const captains = async () => JSON.parse((await db.event.findUniqueOrThrow({ where: { id: event.id } })).teamInfo!).map((t: { captain: string | null }) => t.captain);
  await boss.send("POST", `/api/events/${event.id}/split-teams`, { captains: "none" });
  assert.deepEqual(await captains(), [null, null]);
  await boss.post(`/api/events/${event.id}/split-teams`);
  assert.deepEqual(await captains(), [null, null]);
  await boss.post(`/api/events/${event.id}/split-teams`, { captains: "draw" });
  const [first, second] = await captains();
  assert.ok(first && second);
  const teams = JSON.parse((await db.event.findUniqueOrThrow({ where: { id: event.id } })).teamInfo!);
  await boss.send("PUT", `/api/events/${event.id}`, { teamInfo: [{ ...teams[0], captain: "" }, teams[1]] });
  assert.deepEqual(await captains(), [null, second]);
  assert.ok((await regs()).length === 14);
});
