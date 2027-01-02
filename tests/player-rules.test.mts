import test from "node:test";
import assert from "node:assert/strict";
import * as r from "../src/lib/player-rules.ts";

test("username needs upper case, lower case, a digit and a symbol", () => {
  assert.equal(r.normalizeUsername("  @JoinFC2020 "), "@JoinFC2020");
  for (const ok of ["@JoinFC2020", "Budi_10", "aB1!", "aB1!" + "x".repeat(16)]) assert.equal(r.isValidUsername(ok), true, ok);
  for (const bad of ["@joinfc2020", "@JOINFC2020", "@JoinFC", "JoinFC2020", "@Join FC2020", "@Jo\u00efnFC2020", "B1!", "aB1!" + "x".repeat(17), ""])
    assert.equal(r.isValidUsername(bad), false, bad);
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

test("phone numbers are digits, optionally starting with +", () => {
  for (const ok of ["081234567890", "+6281234567890", "12345678"]) assert.ok(r.isValidPhone(ok), ok);
  for (const bad of ["", "+", "1234567", "1234567890123456", "0812 345 678", "0812-345-678", "62+812345678", "abcdefghij"]) assert.ok(!r.isValidPhone(bad), bad);
});

test("typing keeps only digits and a leading +", () => {
  assert.equal(r.phoneInput("+62 812-abc"), "+62812");
  assert.equal(r.phoneInput("08+12"), "0812");
  assert.equal(r.phoneInput("++62"), "+62");
  assert.equal(r.phoneInput(" +62"), "+62");
});

test("a refused username says exactly what is wrong with it", () => {
  const p = r.usernameProblems;
  assert.deepEqual(p("@Budi10"), []);
  assert.deepEqual(p("@Budi 10"), [{ code: "space" }]);
  assert.deepEqual(p("@Budi"), [{ code: "missing", what: ["digit"] }]);
  assert.deepEqual(p("budi10"), [{ code: "missing", what: ["upper", "symbol"] }]);
  assert.deepEqual(p("aB1"), [{ code: "short", length: 3 }, { code: "missing", what: ["symbol"] }]);
  assert.deepEqual(p("aB1!" + "x".repeat(17)), [{ code: "long", length: 21 }]);
  assert.deepEqual(p("@Budié10"), [{ code: "char", chars: "é" }]);
  assert.deepEqual(p("@Budi😀😀1"), [{ code: "char", chars: "😀" }]);
  // A space or an emoji is not the symbol that is asked for
  assert.deepEqual(p("Budi 10"), [{ code: "space" }, { code: "missing", what: ["symbol"] }]);
});

test("a username is valid exactly when nothing is wrong with it", () => {
  for (const name of ["@JoinFC2020", "Budi_10", "aB1!", "", "ab", "budi10", "@Budi 10", "@Budié10", "aB1!" + "x".repeat(17)]) {
    assert.equal(r.isValidUsername(name), r.usernameProblems(name).length === 0, name);
  }
});
