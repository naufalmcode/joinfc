import test from "node:test";
import assert from "node:assert/strict";
import { formationLabel } from "../src/lib/custom-formation.ts";
import { buildPositions, FORMATIONS, GAME_TYPES, isGameType, matchFormation, paidOrder, roleOf, ROLES } from "../src/lib/formations.ts";

const total = (list: { perTeam: number }[]) => list.reduce((n, p) => n + p.perTeam, 0);
const counts = (list: { role?: string; perTeam: number }[]) => Object.fromEntries(list.map((p) => [p.role, p.perTeam]));

test("every formation has the right size and one goalkeeper", () => {
  for (const f of FORMATIONS.miniSoccer) assert.equal(total(buildPositions("miniSoccer", f.id, [])), f.id.split("-").reduce((n, x) => n + Number(x), 1), f.id);
  for (const f of FORMATIONS.football) {
    const list = buildPositions("football", f.id, []);
    assert.equal(total(list), 11, f.id);
    assert.equal(list.find((p) => p.isGoalkeeper)?.perTeam, 1);
    for (const p of list) assert.ok(ROLES.football.some((r) => r.role === p.role && r.name === p.name));
  }
});

test("mini soccer 7, 8 and 9", () => {
  const seven = { kiper: 1, cb: 2, cm: 1, rm: 1, lm: 1, st: 1 };
  assert.deepEqual(counts(buildPositions("miniSoccer", "7", [])), seven);
  assert.deepEqual(counts(buildPositions("miniSoccer", "8", [])), { ...seven, cb: 1, rb: 1, lb: 1 });
  assert.deepEqual(counts(buildPositions("miniSoccer", "9", [])), { ...seven, cb: 1, rb: 1, lb: 1, cm: 2 });
});

test("changing the formation keeps the ids people already chose", () => {
  const old = [{ id: "abc", name: "cb", perTeam: 2 }, { id: "cb", name: "Libero", perTeam: 1 }, { id: "gk1", name: "Kiper", perTeam: 1 }];
  const list = buildPositions("miniSoccer", "8", old);
  assert.equal(list.find((p) => p.role === "cb")?.id, "abc");
  assert.equal(list.find((p) => p.role === "kiper")?.id, "gk1");
  const clash = buildPositions("miniSoccer", "7", [{ id: "cb", role: "rm", name: "RM", perTeam: 1 }]);
  assert.equal(new Set(clash.map((p) => p.id)).size, clash.length);
});

test("a goalkeeper under another name keeps their id", () => {
  for (const gk of [{ id: "g", name: "GK", perTeam: 1 }, { id: "g", name: "Penjaga", perTeam: 1, isGoalkeeper: true }]) {
    assert.equal(buildPositions("miniSoccer", "7", [gk]).find((p) => p.role === "kiper")?.id, "g");
  }
});

test("trying another game type first does not lose the original ids", () => {
  const original = ["GK", "CB", "CM", "RM", "LM", "ST"].map((name, i) => ({ id: `a${i}`, name, perTeam: 1 }));
  let current = original as ReturnType<typeof buildPositions>;
  for (const [type, formation] of [["football", "4-3-3"], ["miniSoccer", "7"]] as const) current = buildPositions(type, formation, current, original);
  assert.deepEqual(current.map((p) => p.id), original.map((p) => p.id));
});

test("old positions are recognised by name", () => {
  const role = (name: string) => roleOf({ id: "x", name, perTeam: 1 });
  assert.deepEqual(["KIPER", "bek", "Tengah ", "Sayap", "striker"].map(role), ["kiper", "bek", "tengah", "sayap", "striker"]);
  assert.equal(role("Libero"), undefined);
  assert.equal(roleOf({ id: "x", name: "Apa saja", role: "bekSayap", perTeam: 1 }), "bekSayap");
});

test("the chosen formation is recognised again", () => {
  assert.equal(matchFormation("miniSoccer", buildPositions("miniSoccer", "8", [])), "3-3-1");
  assert.equal(matchFormation("football", buildPositions("football", "3-5-2", [])), "3-5-2");
  assert.equal(matchFormation("miniSoccer", buildPositions("miniSoccer", "7", []).slice(1)), undefined);
  assert.equal(matchFormation("miniSoccer", [{ id: "a", name: "Bebas", perTeam: 6 }]), undefined);
});

test("game type values", () => {
  assert.deepEqual(GAME_TYPES, ["miniSoccer", "football"]);
  for (const v of ["futsal", "", null, 1, "toString"]) assert.equal(isGameType(v), false);
});

test("paid first by payment time, then unpaid by registration time", () => {
  const reg = (id: string, paidAt: number | null, createdAt: number) => ({ id, paymentStatus: paidAt === null ? "unpaid" : "paid", paidAt: paidAt === null ? null : new Date(paidAt).toISOString(), createdAt: new Date(createdAt) });
  assert.deepEqual(paidOrder([reg("a", null, 1), reg("b", 20, 9), reg("c", 10, 8), reg("d", null, 0)]).map((r) => r.id), ["c", "b", "d", "a"]);
});

test("the name of the formation is known from the positions", () => {
  assert.equal(formationLabel("football", buildPositions("football", "4-3-3 (Defend)", [])), "4-3-3 (Defend)");
  assert.equal(formationLabel("miniSoccer", buildPositions("miniSoccer", "3-2-3", [])), "3-2-3");
  // One of the admin's own is called after its rows
  const own = ["GK", "CB", "CB", "CB", "CB", "CDM", "CM", "CM", "CM", "CF", "ST"].map((name, i) => ({ id: String(i), name, perTeam: 1, role: { GK: "kiper" }[name] ?? name.toLowerCase() }));
  assert.equal(formationLabel("football", own), "4-1-3-2");
});
