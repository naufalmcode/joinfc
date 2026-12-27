import test from "node:test";
import assert from "node:assert/strict";
import * as r from "../src/lib/player-rules.ts";

test("username", () => {
  assert.equal(r.normalizeUsername("  Budi.10 "), "budi.10");
  for (const ok of ["abc", "budi_10", "a.b", "a".repeat(20)]) assert.equal(r.isValidUsername(ok), true, ok);
  for (const bad of ["ab", "a".repeat(21), "budi 10", "budi-10", "búdi", ""]) assert.equal(r.isValidUsername(bad), false, bad);
});

test("nickname ignores case and extra spaces", () => {
  assert.equal(r.cleanNickname("  Budi   Kecil "), "Budi Kecil");
  assert.equal(r.nicknameKey("BUDI  kecil "), r.nicknameKey("Budi Kecil"));
  assert.equal(r.isValidNickname(" B "), false);
  assert.equal(r.isValidNickname("Bo"), true);
  assert.equal(r.isValidNickname("x".repeat(21)), false);
});

test("age changes at the start of the birth month in WIB", () => {
  assert.equal(r.ageFromBirth(5, 1998, new Date("2026-04-30T16:59:00Z")), 27);
  assert.equal(r.ageFromBirth(5, 1998, new Date("2026-04-30T17:00:00Z")), 28);
  assert.equal(r.ageFromBirth(5, 1998, new Date("2026-06-15T00:00:00Z")), 28);
});

test("birth range", () => {
  const now = new Date("2026-12-27T00:00:00Z");
  assert.equal(r.isValidBirth(1, 1940, now), true);
  assert.equal(r.isValidBirth(12, 2021, now), true);
  for (const [m, y] of [[0, 1998], [13, 1998], [1, 1939], [1, 2022], [1.5, 1998], [NaN, 1998]])
    assert.equal(r.isValidBirth(m, y, now), false, `${m}/${y}`);
});

test("next path stays inside the site", () => {
  assert.equal(r.safeNextPath("/event/abc?x=1"), "/event/abc?x=1");
  for (const bad of [null, "", "event", "//evil.com", "/\\evil.com", "https://evil.com", "/\t/evil.com", "/masuk?next=/"])
    assert.equal(r.safeNextPath(bad), "/", String(bad));
});

test("nickname without invisible characters", () => {
  for (const name of ["\u200b\u200b", "Bu\u200bdi", "\u202eBudi", "Bu\u0000di"]) assert.equal(r.isValidNickname(name), false, JSON.stringify(name));
  assert.equal(r.isValidNickname("Budi ⚽"), true);
});
