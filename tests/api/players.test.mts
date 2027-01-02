import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { admin, db, newEvent, player, reset, visitor } from "./setup.mts";

const body = (username: unknown, nickname: unknown, more = {}) => ({ username, nickname, birthMonth: 5, birthYear: 1998, ...more });

before(reset);
after(() => db.$disconnect());

test("register signs in and hides birth data", async () => {
  const v = visitor();
  assert.equal((await v.post("/api/players", body(" @Budi10 ", "Budi"))).status, 201);
  const me = await v.get("/api/players/me");
  assert.equal(me.status, 200);
  assert.deepEqual(Object.keys(me.data).sort(), ["id", "nickname", "username"]);
  assert.equal(me.data.username, "@Budi10");
  assert.equal(me.data.nickname, "Budi");
});

test("names already used are refused", async () => {
  const a = await visitor().post("/api/players", body("@Budi10", "Lain"));
  assert.deepEqual([a.status, a.error], [409, "usernameTaken"]);
  const b = await visitor().post("/api/players", body("@Lain1", " budi "));
  assert.deepEqual([b.status, b.error], [409, "nicknameTaken"]);
});

test("invalid input is refused", async () => {
  const cases: [unknown, string][] = [
    [body("budi10", "Nama"), "usernameInvalid"],
    [body(5, "Nama"), "usernameInvalid"],
    [body("@Nama1", "N"), "nicknameInvalid"],
    [body("@Nama1", "Nama", { birthMonth: 13 }), "birthInvalid"],
    ["not json", "usernameInvalid"],
    ["null", "usernameInvalid"],
  ];
  for (const [input, code] of cases) {
    const res = await visitor().post("/api/players", input);
    assert.deepEqual([res.status, res.error], [400, code]);
  }
});

test("registering the same name at once succeeds only once", async () => {
  const all = await Promise.all([1, 2, 3, 4, 5].map((i) => visitor().post("/api/players", body("@Serentak1", `Serentak ${i}`))));
  assert.deepEqual(all.map((r) => r.status).sort(), [201, 409, 409, 409, 409]);
});

test("login and logout", async () => {
  const v = visitor();
  assert.equal((await v.post("/api/players/session", { username: " @Budi10 " })).status, 200);
  assert.equal((await v.get("/api/players/me")).data.nickname, "Budi");
  await v.del("/api/players/session");
  assert.equal((await v.get("/api/players/me")).status, 401);
  const none = await visitor().post("/api/players/session", { username: "@budi10" });
  assert.deepEqual([none.status, none.error], [404, "usernameNotFound"]);
});

test("an expired session is refused", async () => {
  const v = await player("@Lama1", "Lama");
  await db.playerSession.updateMany({ where: { playerId: v.id }, data: { expiresAt: new Date(0) } });
  assert.equal((await v.get("/api/players/me")).status, 401);
});

test("availability ignores your own nickname", async () => {
  const v = visitor();
  await v.post("/api/players/session", { username: "@Budi10" });
  assert.deepEqual((await v.get("/api/players/availability?nickname=BUDI&username=@Budi10")).data, { nickname: true, username: false });
  assert.deepEqual((await visitor().get("/api/players/availability?nickname=BUDI")).data, { nickname: false });
});

test("rename checks uniqueness and updates registrations", async () => {
  const v = await player("@Ganti1", "Ganti");
  const event = await newEvent();
  await db.eventRegistration.create({ data: { eventId: event.id, playerId: v.id, name: "Ganti", phone: "" } });
  const taken = await v.patch("/api/players/me", { nickname: "BUDI" });
  assert.deepEqual([taken.status, taken.error], [409, "nicknameTaken"]);
  assert.equal((await v.patch("/api/players/me", { nickname: "GANTI" })).status, 200);
  assert.equal((await v.patch("/api/players/me", { nickname: " Nama  Baru " })).data.nickname, "Nama Baru");
  assert.equal((await db.eventRegistration.findFirstOrThrow({ where: { playerId: v.id } })).name, "Nama Baru");
});

test("only admins manage players", async () => {
  const v = await player("@Target1", "Target");
  for (const res of [await v.get("/api/players"), await v.patch(`/api/players/${v.id}`, { nickname: "X1" }), await v.del(`/api/players/${v.id}`)]) {
    assert.equal(res.status, 401);
  }
  const a = await admin();
  const row = (await a.get("/api/players")).data.find((p: { id: string }) => p.id === v.id);
  assert.equal(row.username, "@Target1");
  assert.equal(typeof row.age, "number");
  assert.equal((await a.patch(`/api/players/${v.id}`, { nickname: "Target Baru" })).status, 200);
});

test("deleting a player keeps the registration", async () => {
  const v = await player("@Hapus1", "Hapus");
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
  const same = await visitor().post("/api/players", body("@Rahasia1", " @RAHASIA1 "));
  assert.deepEqual([same.status, same.error], [400, "nicknameIsUsername"]);
  const v = await player("@Rahasia1", "Terbuka");
  const mine = await v.patch("/api/players/me", { nickname: "@RAHASIA1" });
  assert.deepEqual([mine.status, mine.error], [400, "nicknameIsUsername"]);
  const byAdmin = await (await admin()).patch(`/api/players/${v.id}`, { nickname: "@rahasia1" });
  assert.deepEqual([byAdmin.status, byAdmin.error], [400, "nicknameIsUsername"]);
});

test("strange input is not a server error", async () => {
  assert.equal((await visitor().post("/api/players/session", { username: "a\u0000b" })).status, 404);
  assert.deepEqual((await visitor().get("/api/players/availability?username=a%00b&nickname=a%00b")).data, { username: false, nickname: false });
});

test("accounts made under the old username rules can still log in", async () => {
  await db.player.create({ data: { username: "lama.10", nickname: "Orang Lama", nicknameKey: "orang lama", birthMonth: 1, birthYear: 1990 } });
  for (const username of ["lama.10", "Lama.10"]) assert.equal((await visitor().post("/api/players/session", { username })).status, 200);
});

test("the username from the example cannot be registered", async () => {
  for (const name of ["@JoinFC20", "@joinFC20", "@JoinFC2020", "Jo!nFC20"]) {
    const res = await visitor().post("/api/players", body(name, "Si Contoh"));
    assert.deepEqual([res.status, res.error], [400, "usernameExample"]);
    assert.equal((await visitor().get(`/api/players/availability?username=${name}`)).data.username, false);
  }
});

test("spaces before and after a username are cut off, when registering and when signing in", async () => {
  const me = await player("  @Spasi2027  ", "Si Spasi");
  assert.equal((await me.get("/api/players/me")).data.username, "@Spasi2027");
  const again = await visitor().post("/api/players/session", { username: " @Spasi2027 " });
  assert.equal(again.data.username, "@Spasi2027");
});
