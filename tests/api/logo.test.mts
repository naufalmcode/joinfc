import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { admin, db, player, reset, visitor } from "./setup.mts";

before(async () => { await reset(); await db.logo.deleteMany(); });
after(() => db.$disconnect());

const image = "data:image/png;base64,iVBORw0KGgo=";

test("only admins see, add and delete logos", async () => {
  for (const v of [visitor(), await player("@Logo2027", "Si Logo")]) {
    assert.equal((await v.get("/api/logos")).status, 401);
    assert.equal((await v.post("/api/logos", { name: "A", image })).status, 401);
    assert.equal((await v.del("/api/logos/x")).status, 401);
  }
});

test("an admin keeps several named logos", async () => {
  const boss = await admin();
  for (const name of [" Garuda FC ", "Rajawali"]) assert.equal((await boss.post("/api/logos", { name, image })).status, 201);
  assert.equal((await boss.post("/api/logos", { name: " ", image })).error, "logoName");
  for (const bad of ["", "https://example.com/a.png", "data:text/html;base64,AAAA", `data:image/png;base64,${"A".repeat(3_100_000)}`]) {
    assert.equal((await boss.post("/api/logos", { name: "X", image: bad })).error, "logoImage");
  }
  const list = (await boss.get("/api/logos")).data;
  assert.deepEqual(list.map((l: { name: string }) => l.name), ["Garuda FC", "Rajawali"]);
  // The picture comes on its own, for admins only
  assert.equal(list[0].image, `/api/logos/${list[0].id}/image`);
  assert.equal((await visitor().get(list[0].image)).status, 401);
  const picture = await boss.get(list[0].image);
  assert.equal(picture.status, 200);
  assert.ok(picture.text.includes("PNG"));
  assert.equal((await boss.get("/api/logos/x/image")).status, 404);
  assert.equal((await boss.del(`/api/logos/${list[0].id}`)).status, 200);
  assert.equal((await boss.get("/api/logos")).data.length, 1);
});

test("sponsors are kept apart from Join FC logos", async () => {
  await db.logo.deleteMany();
  const boss = await admin();
  await boss.post("/api/logos", { name: "Logo utama", image });
  await boss.post("/api/logos", { name: "Toko Bola", image, kind: "sponsor" });
  await boss.post("/api/logos", { name: "Aneh", image, kind: "lainnya" });
  const list = (await boss.get("/api/logos")).data;
  assert.deepEqual(list.map((l: { name: string; kind: string }) => [l.name, l.kind]),
    [["Aneh", "joinfc"], ["Logo utama", "joinfc"], ["Toko Bola", "sponsor"]]);
});

test("an admin renames a saved logo; its picture stays", async () => {
  await db.logo.deleteMany();
  const boss = await admin();
  const { id } = (await boss.post("/api/logos", { name: "Utama", image })).data;
  assert.equal((await visitor().send("PATCH", `/api/logos/${id}`, { name: "X" })).status, 401);
  assert.equal((await boss.send("PATCH", `/api/logos/${id}`, { name: "  " })).error, "logoName");
  assert.equal((await boss.send("PATCH", "/api/logos/x", { name: "X" })).status, 404);
  assert.equal((await boss.send("PATCH", `/api/logos/${id}`, { name: " Biru Putih " })).status, 200);
  const saved = await db.logo.findUnique({ where: { id } });
  assert.deepEqual([saved?.name, saved?.image, saved?.kind], ["Biru Putih", image, "joinfc"]);
});
