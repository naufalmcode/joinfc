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
    assert.equal(positions.reduce((n, p) => n + p.perTeam, 0), type === "football" ? 11 : id.split("-").reduce((n, x) => n + Number(x), 1), `${type} ${id}`);
    const { spots } = layoutTeam(positions, team(positions), type);
    for (const s of spots) {
      if (/^L/.test(s.label)) assert.ok(s.x < 0.4, `${id} ${s.label} ${s.x}`);
      if (/^R/.test(s.label)) assert.ok(s.x > 0.6, `${id} ${s.label} ${s.x}`);
    }
    for (const p of positions) assert.ok(buildGuide(positions, p.id, type)!.scenes.length >= 4, `${id} ${p.name}`);
    assert.notEqual(buildGuide(positions, positions.at(-1)!.id, type)!.role, "lainnya");
  }
});

test("wide midfielders stand between CM and CAM, wingers between CAM and ST", () => {
  const ys = (codes: string, type = "football") => {
    const positions = ["GK", "CB", ...codes.split(",")].map((name) => ({ id: name.toLowerCase(), role: name === "GK" ? "kiper" : name.toLowerCase(), name, perTeam: 1 }));
    return Object.fromEntries(layoutTeam(positions, [], type).spots.map((s) => [s.label, s.y]));
  };
  for (const type of ["football", "miniSoccer"]) {
    const all = ys("CM,CAM,RM,LM,RW,LW,ST", type);
    assert.ok(all.CM < all.LM && all.LM < all.CAM && all.CAM < all.LW && all.LW < all.ST, JSON.stringify(all));
    assert.ok(all.LM === all.RM && all.LW === all.RW);
    // Without a CAM the wingers still stand closer to the striker than to the midfield
    const without = ys("CDM,CM,RW,LW,ST", type);
    assert.ok(without.ST - without.RW < without.RW - without.CM && without.RW < without.ST, JSON.stringify(without));
    const wide = ys("CM,RM,LM,ST", type);
    assert.ok(wide.RM > wide.CM && wide.RM - wide.CM < wide.ST - wide.RM, JSON.stringify(wide));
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

test("everyone stands between the lines the club named, whatever the formation", () => {
  const check = (y: Record<string, number>, where: string) => {
    const order = (...codes: string[]) => {
      const here = codes.filter((c) => c in y);
      for (let i = 1; i < here.length; i++) assert.ok(y[here[i - 1]] < y[here[i]], `${where}: ${here[i - 1]} ${y[here[i - 1]]} / ${here[i]} ${y[here[i]]}`);
    };
    order("GK", "CB", "CDM", "CM", "CAM", "CF", "ST");
    order("CB", "RB", "CDM", "RWB", "CM");
    order("CB", "LB", "CDM", "LWB", "CM");
    // Clearly between the two, not level with one of them
    for (const [low, mid, high] of [["CB", "RB", "CDM"], ["CDM", "RWB", "CM"]]) {
      if (low in y && mid in y && high in y) assert.ok(Math.min(y[mid] - y[low], y[high] - y[mid]) > 0.3 * (y[high] - y[low]), `${where}: ${mid}`);
    }
  };
  const ys = (positions: ReturnType<typeof buildPositions>, type: string) => Object.fromEntries(layoutTeam(positions, [], type).spots.map((s) => [s.label, s.y]));
  for (const [type, id] of all) check(ys(buildPositions(type, id, []), type), `${type} ${id}`);
  const own = (codes: string) => ["GK", ...codes.split(",")].map((name) => ({ id: name.toLowerCase(), role: name === "GK" ? "kiper" : name.toLowerCase(), name, perTeam: 1 }));
  for (const type of ["football", "miniSoccer"]) {
    for (const codes of ["CB,RB,LB,RWB,LWB,CDM,CM,CAM,CF,ST", "CB,CDM,CM,ST", "RB,LB,CDM,CM,ST", "CB,RWB,LWB,CM,CAM,CF", "CB,RB,LB,CDM,CM,CF,ST"]) check(ys(own(codes), type), `${type} ${codes}`);
  }
});
