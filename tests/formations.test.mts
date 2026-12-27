import test from "node:test";
import assert from "node:assert/strict";
import { buildPositions, FORMATIONS, futsalTurns, isGameType, matchFormation, paidOrder, roleOf, ROLES } from "../src/lib/formations.ts";

const total = (list: { perTeam: number }[]) => list.reduce((n, p) => n + p.perTeam, 0);
const counts = (list: { role?: string; perTeam: number }[]) => Object.fromEntries(list.map((p) => [p.role, p.perTeam]));

test("every formation has the right size and one goalkeeper", () => {
  for (const f of FORMATIONS.miniSoccer) assert.equal(total(buildPositions("miniSoccer", f.id, [])), Number(f.id));
  assert.deepEqual(FORMATIONS.football.map((f) => f.id), ["4-4-2", "4-3-3", "4-2-3-1", "3-5-2"]);
  for (const f of FORMATIONS.football) {
    const list = buildPositions("football", f.id, []);
    assert.equal(total(list), 11, f.id);
    assert.equal(list.find((p) => p.isGoalkeeper)?.perTeam, 1);
    for (const p of list) assert.ok(ROLES.football.some((r) => r.role === p.role && r.name === p.name));
  }
});

test("mini soccer 7, 8 and 9", () => {
  const seven = { kiper: 1, bek: 2, tengah: 1, sayap: 2, striker: 1 };
  assert.deepEqual(counts(buildPositions("miniSoccer", "7", [])), seven);
  assert.deepEqual(counts(buildPositions("miniSoccer", "8", [])), { ...seven, bek: 3 });
  assert.deepEqual(counts(buildPositions("miniSoccer", "9", [])), { ...seven, bek: 3, tengah: 2 });
});

test("futsal has one goalkeeper and at least four players", () => {
  assert.deepEqual(counts(buildPositions("futsal", "7", [])), { kiper: 1, pemain: 6 });
  for (const size of ["3", "", "x"]) assert.deepEqual(counts(buildPositions("futsal", size, [])), { kiper: 1, pemain: 4 });
});

test("changing the formation keeps the ids people already chose", () => {
  const old = [{ id: "abc", name: "bek", perTeam: 2 }, { id: "bek", name: "Libero", perTeam: 1 }, { id: "gk1", name: "Kiper", perTeam: 1 }];
  const list = buildPositions("miniSoccer", "8", old);
  assert.equal(list.find((p) => p.role === "bek")?.id, "abc");
  assert.equal(list.find((p) => p.role === "kiper")?.id, "gk1");
  const clash = buildPositions("miniSoccer", "7", [{ id: "bek", role: "sayap", name: "Sayap", perTeam: 2 }]);
  assert.equal(new Set(clash.map((p) => p.id)).size, clash.length);
});

test("a goalkeeper under another name keeps their id", () => {
  for (const gk of [{ id: "g", name: "GK", perTeam: 1 }, { id: "g", name: "Penjaga", perTeam: 1, isGoalkeeper: true }]) {
    assert.equal(buildPositions("miniSoccer", "7", [gk]).find((p) => p.role === "kiper")?.id, "g");
  }
});

test("trying another game type first does not lose the original ids", () => {
  const original = ["Kiper", "Bek", "Tengah", "Sayap", "Striker"].map((name, i) => ({ id: `a${i}`, name, perTeam: 1 }));
  let current = original as ReturnType<typeof buildPositions>;
  for (const [type, formation] of [["football", "4-3-3"], ["futsal", "5"], ["miniSoccer", "7"]] as const) current = buildPositions(type, formation, current, original);
  assert.deepEqual(current.map((p) => p.id), original.map((p) => p.id));
});

test("old positions are recognised by name", () => {
  const role = (name: string) => roleOf({ id: "x", name, perTeam: 1 });
  assert.deepEqual(["KIPER", "bek", "Tengah ", "Sayap", "striker"].map(role), ["kiper", "bek", "tengah", "sayap", "striker"]);
  assert.equal(role("Libero"), undefined);
  assert.equal(roleOf({ id: "x", name: "Apa saja", role: "bekSayap", perTeam: 1 }), "bekSayap");
});

test("the chosen formation is recognised again", () => {
  assert.equal(matchFormation("miniSoccer", buildPositions("miniSoccer", "8", [])), "8");
  assert.equal(matchFormation("football", buildPositions("football", "3-5-2", [])), "3-5-2");
  assert.equal(matchFormation("futsal", buildPositions("futsal", "7", [])), "7");
  assert.equal(matchFormation("miniSoccer", buildPositions("miniSoccer", "7", []).slice(1)), undefined);
  assert.equal(matchFormation("futsal", [{ id: "a", name: "Bebas", perTeam: 6 }]), undefined);
});

test("game type values", () => {
  assert.ok(isGameType("futsal"));
  for (const v of ["", null, 1, "toString"]) assert.equal(isGameType(v), false);
});

test("paid first by payment time, then unpaid by registration time", () => {
  const reg = (id: string, paidAt: number | null, createdAt: number) => ({ id, paymentStatus: paidAt === null ? "unpaid" : "paid", paidAt: paidAt === null ? null : new Date(paidAt).toISOString(), createdAt: new Date(createdAt) });
  assert.deepEqual(paidOrder([reg("a", null, 1), reg("b", 20, 9), reg("c", 10, 8), reg("d", null, 0)]).map((r) => r.id), ["c", "b", "d", "a"]);
});

test("futsal turns", () => {
  assert.deepEqual(futsalTurns([1, 2, 3]), { starters: [1, 2, 3], turns: [] });
  assert.deepEqual(futsalTurns([1, 2, 3, 4]), { starters: [1, 2, 3, 4], turns: [] });
  assert.deepEqual(futsalTurns([1, 2, 3, 4, 5, 6]), { starters: [1, 2, 3, 4], turns: [5, 6] });
});
