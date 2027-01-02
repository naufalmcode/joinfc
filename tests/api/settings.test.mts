import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { admin, db, reset, visitor } from "./setup.mts";

const PASSWORD = "sandi-tes-lama";

before(async () => {
  await reset();
  const data = { adminPassword: PASSWORD, siteName: "Tes" };
  await db.siteSettings.upsert({ where: { id: "default" }, update: data, create: { id: "default", ...data } });
});
after(() => db.$disconnect());

test("the admin password never leaves the server", async () => {
  const a = await admin();
  for (const res of [await visitor().get("/api/settings"), await a.get("/api/settings"), await a.send("PUT", "/api/settings", { siteName: "Baru" })]) {
    assert.equal(res.status, 200);
    assert.ok(res.data.siteName);
    assert.ok(!res.text.includes("adminPassword") && !res.text.includes(PASSWORD));
  }
});

test("saving settings cannot change the password", async () => {
  await (await admin()).send("PUT", "/api/settings", { siteName: "Lagi", adminPassword: "diganti", id: "lain" });
  const saved = await db.siteSettings.findUniqueOrThrow({ where: { id: "default" } });
  assert.deepEqual([saved.siteName, saved.adminPassword], ["Lagi", PASSWORD]);
});

test("changing the password signs out other admins", async () => {
  const [a, other] = [await admin(), await admin()];
  assert.equal((await other.get("/api/players")).status, 200);
  assert.equal((await a.send("PUT", "/api/settings/password", { currentPassword: PASSWORD, newPassword: "sandi-tes-baru" })).status, 200);
  assert.equal((await a.get("/api/players")).status, 200);
  assert.equal((await other.get("/api/players")).status, 401);
});

test("the first visitors at the same moment all get the site settings", async () => {
  // Nothing saved yet, as on a new database; rounds, because it takes two to collide
  for (let round = 0; round < 3; round++) {
    await db.siteSettings.deleteMany();
    const answers = await Promise.all(Array.from({ length: 8 }, () => visitor().get("/api/settings")));
    assert.deepEqual(answers.map((a) => a.status), Array(8).fill(200));
  }
});
