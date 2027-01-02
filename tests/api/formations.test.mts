import test, { before } from "node:test";
import assert from "node:assert/strict";
import { admin, db, player, reset, visitor } from "./setup.mts";

before(async () => {
  await reset();
  await db.formation.deleteMany();
});

const slot = (role: string, x: number, y: number) => ({ role, name: role, x, y });
const slots = [slot("kiper", 0.5, 0.08), slot("cb", 0.25, 0.3), slot("cb", 0.75, 0.3), slot("lm", 0.2, 0.5), slot("cm", 0.5, 0.5), slot("rm", 0.8, 0.5), slot("st", 0.5, 0.85)];
const body = { name: "  Tujuh  ", gameType: "miniSoccer", slots };

test("only admins see and change formations", async () => {
  const p = await player("@Formasi1", "Si Formasi");
  for (const v of [visitor(), p]) {
    assert.equal((await v.get("/api/formations")).status, 401);
    assert.equal((await v.post("/api/formations", body)).status, 401);
    assert.equal((await v.send("PUT", "/api/formations/x", body)).status, 401);
    assert.equal((await v.del("/api/formations/x")).status, 401);
  }
  assert.equal(await db.formation.count(), 0);
});

test("admins make, change and delete formations", async () => {
  const boss = await admin();
  const made = await boss.post("/api/formations", body);
  assert.equal(made.status, 201);
  assert.equal(made.data.name, "Tujuh");
  assert.equal((await boss.post("/api/formations", body)).error, "formationNameTaken");
  assert.equal((await boss.post("/api/formations", { ...body, name: "Rusak", slots: slots.slice(1) })).error, "formationSize");
  const changed = await boss.send("PUT", `/api/formations/${made.data.id}`, { ...body, name: "Tujuh Baru" });
  assert.equal(changed.data.name, "Tujuh Baru");
  assert.equal((await boss.send("PUT", "/api/formations/none", body)).status, 404);
  assert.deepEqual((await boss.get("/api/formations")).data.map((f: { name: string; slots: unknown[] }) => [f.name, f.slots.length]), [["Tujuh Baru", 7]]);
  assert.equal((await boss.del(`/api/formations/${made.data.id}`)).status, 200);
  assert.equal((await boss.del(`/api/formations/${made.data.id}`)).status, 404);
});
