import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { admin, db, newEvent, player, reset, visitor } from "./setup.mts";

const PRIVATE = ["phone", "paymentStatus", "paidAt", "playerId", "username", "birth"];

before(reset);
after(() => db.$disconnect());

test("content needs a signed-in player", async () => {
  const event = await newEvent();
  const paths = ["events", `events/${event.id}`, "news", "highlights", "highlights/x", "jerseys", "jerseys/x", "jerseys/slug/x", "votes", "votes/x", "calendar"];
  for (const path of paths) assert.equal((await visitor().get(`/api/${path}`)).status, 401, path);
  for (const path of [`events/${event.id}/register`, "jerseys/x/register", "votes/x/vote"]) {
    assert.equal((await visitor().post(`/api/${path}`)).status, 401, path);
  }
  assert.equal((await visitor().get("/api/settings")).status, 200);
});

test("registering uses the account's nickname", async () => {
  const v = await player("@Daftar1", "Daftar Satu");
  const event = await newEvent();
  const res = await v.post(`/api/events/${event.id}/register`, { name: "Orang Lain", phone: "+6281234567890", position: "player" });
  assert.deepEqual([res.status, res.data], [201, { status: "registered" }]);
  const saved = await db.eventRegistration.findFirstOrThrow({ where: { eventId: event.id } });
  assert.deepEqual([saved.name, saved.playerId, saved.phone], ["Daftar Satu", v.id, "+6281234567890"]);

  const again = await v.post(`/api/events/${event.id}/register`, { position: "player", phone: "+6281234567890" });
  assert.deepEqual([again.status, again.error], [409, "alreadyRegistered"]);

  for (const path of ["/api/events", `/api/events/${event.id}`]) {
    const { text } = await v.get(path);
    assert.ok(text.includes("Daftar Satu"));
    for (const word of PRIVATE) assert.ok(!text.includes(word), `${path} contains ${word}`);
  }
});

test("a double tap registers once", async () => {
  const v = await player("@Dobel1", "Dobel");
  for (const extra of [{}, { matchMode: true, matchPositions: JSON.stringify([{ id: "a", name: "Kiper", perTeam: 1 }]) }]) {
    const event = await newEvent(extra);
    const body = { phone: "+6281234567890", position: "player", positionPrefs: ["a"] };
    const all = await Promise.all([1, 2].map(() => v.post(`/api/events/${event.id}/register`, body)));
    assert.deepEqual(all.map((r) => r.status).sort(), [201, 409]);
  }
});

test("an admin who is also a player keeps isMe", async () => {
  const v = await player("@Ganda1", "Ganda");
  const event = await newEvent();
  await v.post(`/api/events/${event.id}/register`, { position: "player", phone: "+6281234567890" });
  const both = visitor({ ...v.jar, ...(await admin()).jar });
  const [reg] = (await both.get(`/api/events/${event.id}`)).data.registrations;
  assert.deepEqual([reg.isMe, reg.paymentStatus], [true, "unpaid"]);
});

test("jersey phone numbers are for admins", async () => {
  await db.jerseyLaunch.create({
    data: { title: "J", slug: "tes", registrations: { create: { name: "BUDI", phone: "081234567890", number: 7 } } },
  });
  const v = await player("@Jersey1", "Jersey");
  for (const path of ["/api/jerseys", "/api/jerseys/slug/tes"]) {
    const asPlayer = await v.get(path);
    assert.ok(asPlayer.text.includes("BUDI"));
    assert.ok(!asPlayer.text.includes("phone"), path);
    assert.ok((await (await admin()).get(path)).text.includes("081234567890"), path);
  }
});

test("a WhatsApp number of digits, optionally starting with +, is required", async () => {
  const p = await player("@Nomor1", "Si Nomor");
  const event = await db.event.create({ data: { title: "E", location: "L", eventDate: new Date("2027-03-01T12:00:00Z"), bankAccount: "BCA 1", maxPlayers: 10, maxGoalkeepers: 2 } });
  for (const phone of [undefined, "", "0812-3456-789", "08123abc456", "62+812345678", "++6281234567", "0812345", 81234567890]) {
    const res = await p.post(`/api/events/${event.id}/register`, { position: "player", phone });
    assert.deepEqual([res.status, res.error], [400, "phoneInvalid"], String(phone));
  }
  assert.equal(await db.eventRegistration.count({ where: { eventId: event.id } }), 0);
  assert.equal((await p.post(`/api/events/${event.id}/register`, { position: "player", phone: "081234567890" })).status, 201);
  assert.ok(!(await p.get(`/api/events/${event.id}`)).text.includes("081234567890"));
});
