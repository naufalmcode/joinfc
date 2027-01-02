import test from "node:test";
import assert from "node:assert/strict";
import { buildPositions, FORMATIONS, ROLES, roleOf } from "../src/lib/formations.ts";
import { layoutTeam } from "../src/lib/pitch-layout.ts";
import { buildGuide } from "../src/lib/position-guide.ts";

const CODES = "GK,CB,RB,LB,RWB,LWB,CDM,CM,CAM,RM,LM,RW,LW,CF,ST".split(",");
const all = [...FORMATIONS.miniSoccer.map((f) => ["miniSoccer", f.id] as const), ...FORMATIONS.football.map((f) => ["football", f.id] as const)];
const team = (positions: ReturnType<typeof buildPositions>) =>
  positions.flatMap((p) => Array.from({ length: p.perTeam }, () => ({ name: p.name, assignedPosition: p.id })));

test("mini soccer and football use the position codes", () => {
  assert.deepEqual(ROLES.miniSoccer.map((r) => r.name), CODES);
  assert.deepEqual(ROLES.football.map((r) => r.name), CODES);
  assert.deepEqual(ROLES.futsal.map((r) => r.name), ["GK", "Pemain"]);
});

test("every formation has the right size and left and right on their own side", () => {
  for (const [type, id] of all) {
    const positions = buildPositions(type, id, []);
    assert.equal(positions.reduce((n, p) => n + p.perTeam, 0), type === "football" ? 11 : Number(id), `${type} ${id}`);
    const { spots } = layoutTeam(positions, team(positions), type);
    for (const s of spots) {
      if (/^L/.test(s.label)) assert.ok(s.x < 0.4, `${id} ${s.label} ${s.x}`);
      if (/^R/.test(s.label)) assert.ok(s.x > 0.6, `${id} ${s.label} ${s.x}`);
    }
    for (const p of positions) assert.equal(buildGuide(positions, p.id, type)!.scenes.length, 7, `${id} ${p.name}`);
    assert.notEqual(buildGuide(positions, positions.at(-1)!.id, type)!.role, "lainnya");
  }
});

test("every code has a position guide of its own kind", () => {
  for (const { role, name } of ROLES.football) {
    const positions = [{ id: "kiper", role: "kiper", name: "GK", perTeam: 1 }, ...(role === "kiper" ? [] : [{ id: role, role, name, perTeam: 1 }])];
    assert.notEqual(buildGuide(positions, role, "football")!.role, "lainnya", name);
  }
});

test("events made with the old names keep working", () => {
  const old = [["kiper", "Kiper", 1], ["bek", "Bek", 2], ["tengah", "Tengah", 1], ["sayap", "Sayap", 2], ["striker", "Striker", 1]]
    .map(([id, name, perTeam]) => ({ id: id as string, name: name as string, perTeam: perTeam as number }));
  assert.equal(roleOf(old[1]), "bek");
  const { spots } = layoutTeam(old, team(old), "miniSoccer");
  assert.equal(spots.find((s) => s.label === "Tengah")!.y, 0.43);
  assert.ok(spots.filter((s) => s.label === "Sayap").every((s) => s.x < 0.3 || s.x > 0.7));
  for (const p of old) assert.notEqual(buildGuide(old, p.id, "miniSoccer")!.role, "lainnya", p.name);
});
