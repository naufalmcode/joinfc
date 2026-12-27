import test, { after } from "node:test";
import assert from "node:assert/strict";
import { db, visitor } from "./setup.mts";

after(() => db.$disconnect());

function pathOf(location: string | null) {
  const url = new URL(location ?? "", "http://x");
  return url.pathname + url.search;
}

test("player pages lead to the login page and remember the address", async () => {
  for (const path of ["/", "/event/x?a=1&b=2", "/jersey/x", "/vote/x", "/highlight/x", "/profil"]) {
    const res = await visitor().get(path);
    assert.equal(res.status, 307, path);
    assert.equal(pathOf(res.location), `/masuk?next=${encodeURIComponent(path)}`);
  }
});

test("the login page never redirects, even with a dead cookie", async () => {
  assert.equal((await visitor().get("/masuk")).status, 200);
  assert.equal((await visitor({ jfc_player_token: "palsu" }).get("/masuk?next=%2F")).status, 200);
});

test("a player cookie does not open the admin pages", async () => {
  const res = await visitor({ jfc_player_token: "palsu" }).get("/manage-jfc/dashboard");
  assert.deepEqual([res.status, pathOf(res.location)], [307, "/manage-jfc"]);
});
