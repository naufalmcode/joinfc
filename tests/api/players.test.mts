import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { admin, db, newEvent, player, reset, visitor } from "./setup.mts";

const body = (username: unknown, nickname: unknown, more = {}) => ({ username, nickname, birthMonth: 5, birthYear: 1998, ...more });

before(reset);
after(() => db.$disconnect());

test("register signs in and hides birth data", async () => {
  const v = visitor();
  assert.equal((await v.post("/api/players", body("Budi10", "Budi"))).status, 201);
  const me = await v.get("/api/players/me");
  assert.equal(me.status, 200);
  assert.deepEqual(Object.keys(me.data).sort(), ["id", "nickname", "username"]);
  assert.equal(me.data.username, "budi10");
  assert.equal(me.data.nickname, "Budi");
});

test("names already used are refused", async () => {
  const a = await visitor().post("/api/players", body("BUDI10", "Lain"));
  assert.deepEqual([a.status, a.error], [409, "usernameTaken"]);
  const b = await visitor().post("/api/players", body("lain", " budi "));
  assert.deepEqual([b.status, b.error], [409, "nicknameTaken"]);
});

test("invalid input is refused", async () => {
  const cases: [unknown, string][] = [
    [body("ab", "Nama"), "usernameInvalid"],
    [body(5, "Nama"), "usernameInvalid"],
    [body("nama1", "N"), "nicknameInvalid"],
    [body("nama1", "Nama", { birthMonth: 13 }), "birthInvalid"],
    ["not json", "usernameInvalid"],
    ["null", "usernameInvalid"],
  ];
  for (const [input, code] of cases) {
    const res = await visitor().post("/api/players", input);
    assert.deepEqual([res.status, res.error], [400, code]);
  }
});

test("registering the same name at once succeeds only once", async () => {
  const all = await Promise.all([1, 2, 3, 4, 5].map((i) => visitor().post("/api/players", body("serentak", `Serentak ${i}`))));
  assert.deepEqual(all.map((r) => r.status).sort(), [201, 409, 409, 409, 409]);
});

test("login and logout", async () => {
  const v = visitor();
  assert.equal((await v.post("/api/players/session", { username: " BUDI10 " })).status, 200);
  assert.equal((await v.get("/api/players/me")).data.nickname, "Budi");
  await v.del("/api/players/session");
  assert.equal((await v.get("/api/players/me")).status, 401);
  const none = await visitor().post("/api/players/session", { username: "tidakada" });
  assert.deepEqual([none.status, none.error], [404, "usernameNotFound"]);
});

test("an expired session is refused", async () => {
  const v = await player("lama1", "Lama");
  await db.playerSession.updateMany({ where: { playerId: v.id }, data: { expiresAt: new Date(0) } });
  assert.equal((await v.get("/api/players/me")).status, 401);
});

test("availability ignores your own nickname", async () => {
  const v = visitor();
  await v.post("/api/players/session", { username: "budi10" });
  assert.deepEqual((await v.get("/api/players/availability?nickname=BUDI&username=Budi10")).data, { nickname: true, username: false });
  assert.deepEqual((await visitor().get("/api/players/availability?nickname=BUDI")).data, { nickname: false });
});

test("rename checks uniqueness and updates registrations", async () => {
  const v = await player("ganti1", "Ganti");
  const event = await newEvent();
  await db.eventRegistration.create({ data: { eventId: event.id, playerId: v.id, name: "Ganti", phone: "" } });
  const taken = await v.patch("/api/players/me", { nickname: "BUDI" });
  assert.deepEqual([taken.status, taken.error], [409, "nicknameTaken"]);
  assert.equal((await v.patch("/api/players/me", { nickname: "GANTI" })).status, 200);
  assert.equal((await v.patch("/api/players/me", { nickname: " Nama  Baru " })).data.nickname, "Nama Baru");
  assert.equal((await db.eventRegistration.findFirstOrThrow({ where: { playerId: v.id } })).name, "Nama Baru");
});

test("only admins manage players", async () => {
  const v = await player("target1", "Target");
  for (const res of [await v.get("/api/players"), await v.patch(`/api/players/${v.id}`, { nickname: "X1" }), await v.del(`/api/players/${v.id}`)]) {
    assert.equal(res.status, 401);
  }
  const a = await admin();
  const row = (await a.get("/api/players")).data.find((p: { id: string }) => p.id === v.id);
  assert.equal(row.username, "target1");
  assert.equal(typeof row.age, "number");
  assert.equal((await a.patch(`/api/players/${v.id}`, { nickname: "Target Baru" })).status, 200);
});

test("deleting a player keeps the registration", async () => {
  const v = await player("hapus1", "Hapus");
  const event = await newEvent();
  const reg = await db.eventRegistration.create({ data: { eventId: event.id, playerId: v.id, name: "Hapus", phone: "" } });
  const a = await admin();
  assert.equal((await a.del(`/api/players/${v.id}`)).status, 200);
  assert.equal((await v.get("/api/players/me")).status, 401);
  const kept = await db.eventRegistration.findUniqueOrThrow({ where: { id: reg.id } });
  assert.deepEqual([kept.name, kept.playerId], ["Hapus", null]);
  assert.equal((await a.del(`/api/players/${v.id}`)).status, 404);
});

test("the nickname cannot give the username away", async () => {
  const same = await visitor().post("/api/players", body("rahasia", " Rahasia "));
  assert.deepEqual([same.status, same.error], [400, "nicknameIsUsername"]);
  const v = await player("rahasia", "Terbuka");
  const mine = await v.patch("/api/players/me", { nickname: "RAHASIA" });
  assert.deepEqual([mine.status, mine.error], [400, "nicknameIsUsername"]);
  const byAdmin = await (await admin()).patch(`/api/players/${v.id}`, { nickname: "rahasia" });
  assert.deepEqual([byAdmin.status, byAdmin.error], [400, "nicknameIsUsername"]);
});

test("strange input is not a server error", async () => {
  assert.equal((await visitor().post("/api/players/session", { username: "a\u0000b" })).status, 404);
  assert.deepEqual((await visitor().get("/api/players/availability?username=a%00b&nickname=a%00b")).data, { username: false, nickname: false });
});
