import test from "node:test";
import assert from "node:assert/strict";
import { buildPositions, FORMATIONS } from "../src/lib/formations.ts";
import { layoutTeam } from "../src/lib/pitch-layout.ts";
import { drawCaptains, parseTeamInfo, serializeTeamInfo, textOn } from "../src/lib/team-info.ts";

const members = (positions: { id: string; perTeam: number }[]) =>
  positions.flatMap((p) => Array.from({ length: p.perTeam }, (_, i) => ({ name: `${p.id}${i}`, assignedPosition: p.id })));

test("every formation puts everyone on the pitch without overlap", () => {
  const all = [
    ...FORMATIONS.miniSoccer.map((f) => ["miniSoccer", f.id] as const),
    ...FORMATIONS.football.map((f) => ["football", f.id] as const),
    ["futsal", "5"] as const,
  ];
  for (const [type, id] of all) {
    const positions = buildPositions(type, id, []);
    const { spots } = layoutTeam(positions, members(positions), type);
    assert.equal(spots.length, positions.reduce((n, p) => n + p.perTeam, 0), id);
    for (const [i, a] of spots.entries()) {
      assert.ok(a.x > 0.08 && a.x < 0.92 && a.y > 0 && a.y < 0.95, id);
      for (const b of spots.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) > 0.15 || Math.abs(a.y - b.y) > 0.1, `${id}: ${a.label} / ${b.label}`);
    }
    const keeper = spots.find((s) => s.label === "GK")!;
    assert.ok(spots.every((s) => s === keeper || s.y > keeper.y));
  }
});

test("wingers are wide and strikers in front", () => {
  const positions = buildPositions("miniSoccer", "7", []);
  const { spots } = layoutTeam(positions, members(positions), "miniSoccer");
  const y = (label: string) => spots.find((s) => s.label === label)!.y;
  assert.ok(y("CB") < y("CM") && y("CM") < y("RM") && y("RM") === y("LM") && y("LM") < y("ST"));
  // In the lower half of the centre circle, which reaches from 0.41 to the halfway line
  for (const n of ["7", "8", "9"]) {
    const f = buildPositions("miniSoccer", n, []);
    const middle = layoutTeam(f, members(f), "miniSoccer").spots.filter((s) => s.label === "CM");
    assert.ok(middle.every((s) => s.y > 0.41 && s.y < 0.47), n);
  }
  assert.deepEqual(spots.filter((s) => s.label === "RM" || s.label === "LM").map((s) => s.x < 0.25 || s.x > 0.75), [true, true]);
  const back = buildPositions("football", "4-4-2", []);
  const line = layoutTeam(back, members(back), "football").spots.filter((s) => ["LB", "CB", "RB"].includes(s.label)).sort((a, b) => a.x - b.x);
  assert.deepEqual(line.map((s) => s.label), ["LB", "CB", "CB", "RB"]);
});

test("empty places, futsal turns and removed positions", () => {
  const mini = buildPositions("miniSoccer", "7", []);
  const few = layoutTeam(mini, [{ name: "A", assignedPosition: "cb" }], "miniSoccer").spots;
  assert.equal(few.length, 7);
  assert.deepEqual(few.filter((s) => s.name).map((s) => s.name), ["A"]);
  const futsal = buildPositions("futsal", "7", []);
  const team = layoutTeam(futsal, members(futsal), "futsal");
  assert.equal(team.spots.length, 5);
  assert.deepEqual(team.turns, ["pemain4", "pemain5"]);
  assert.ok(layoutTeam(mini, [{ name: "B", assignedPosition: "gone" }], "miniSoccer").spots.some((s) => s.name === "B"));
});

test("team names and colours", () => {
  const empty = parseTeamInfo(null, 3);
  assert.deepEqual(empty.map((t) => t.name), ["", "", ""]);
  assert.equal(new Set(parseTeamInfo("rusak", 10).map((t) => t.color)).size, 10);
  const saved = serializeTeamInfo([{ name: "  Garuda  ", color: "#FF0000" }, { name: "x".repeat(99), color: "red" }, null]);
  const [a, b, c] = parseTeamInfo(saved, 3);
  assert.deepEqual(a, { name: "Garuda", color: "#ff0000", captain: null });
  assert.equal(b.name.length, 24);
  assert.equal(b.color, empty[1].color);
  assert.deepEqual(c, empty[2]);
  assert.equal(serializeTeamInfo("x"), null);
  assert.equal(textOn("#ffffff"), "#111827");
  assert.equal(textOn("#111827"), "#ffffff");
});

test("captains are drawn from their own team and names are kept", () => {
  const info = serializeTeamInfo([{ name: "Garuda", color: "#ff0000", captain: "old" }]);
  const members = [["a", 1], ["b", 1], ["c", 2]].map(([id, teamNumber]) => ({ id: id as string, teamNumber: teamNumber as number }));
  const draw = (random: number) => parseTeamInfo(drawCaptains(info, 3, members, () => random), 3);
  assert.deepEqual(draw(0).map((t) => t.captain), ["a", "c", null]);
  assert.deepEqual(draw(0.99).map((t) => t.captain), ["b", "c", null]);
  assert.deepEqual([draw(0)[0].name, draw(0)[0].color], ["Garuda", "#ff0000"]);
});

test("the admin's own captains are used, and an empty choice means none", () => {
  const captains = JSON.parse(drawCaptains(null, 2, [], Math.random, ["b", ""])).map((t: { captain: string | null }) => t.captain);
  assert.deepEqual(captains, ["b", null]);
});

test("the captain is marked on the pitch and among the futsal turns", () => {
  const mini = buildPositions("miniSoccer", "7", []);
  const { spots } = layoutTeam(mini, members(mini).map((m) => ({ ...m, captain: m.name === "cm0" })), "miniSoccer");
  assert.deepEqual(spots.filter((s) => s.captain).map((s) => s.name), ["cm0"]);
  const futsal = buildPositions("futsal", "7", []);
  const { turns } = layoutTeam(futsal, members(futsal).map((m) => ({ ...m, captain: m.name === "pemain4" })), "futsal");
  assert.deepEqual(turns, ["pemain4 (C)", "pemain5"]);
});
