import test from "node:test";
import assert from "node:assert/strict";
import { buildPositions, FORMATIONS } from "../src/lib/formations.ts";
import { checkFormation, parseSlots, positionsFromSlots, sameFormation, slotsFromPositions, type Slot } from "../src/lib/custom-formation.ts";
import { layoutTeam } from "../src/lib/pitch-layout.ts";
import { buildGuide } from "../src/lib/position-guide.ts";
import { shirtNumbers } from "../src/lib/shirt-numbers.ts";
import { parseMatchPositions } from "../src/lib/team-split.ts";

const slot = (role: string, x: number, y: number, name = role): Slot => ({ role: role || undefined, name, x, y });
const keeper = slot("kiper", 0.5, 0.08, "Kiper");
// 3-2-1 with a sweeper of the admin's own
const own: Slot[] = [keeper, slot("", 0.5, 0.2, "Libero"), slot("bek", 0.2, 0.32, "Bek"), slot("bek", 0.8, 0.32, "Bek"),
  slot("tengah", 0.3, 0.55, "Tengah"), slot("tengah", 0.7, 0.55, "Tengah"), slot("striker", 0.5, 0.85, "Striker")];

test("every built-in formation can be copied and passes the rules", () => {
  const all = [...FORMATIONS.miniSoccer.map((f) => ["miniSoccer", f.id] as const), ...FORMATIONS.football.map((f) => ["football", f.id] as const), ["futsal", "5"] as const];
  for (const [type, id] of all) {
    const slots = slotsFromPositions(buildPositions(type, id, []), type);
    assert.equal(checkFormation("Salinan", type, slots), null, `${type} ${id}`);
  }
});

test("the rules", () => {
  const check = (slots: Slot[], name = "Ok", type = "miniSoccer") => checkFormation(name, type, slots)?.error ?? null;
  assert.equal(check(own), null);
  assert.equal(check(own, " "), "formationName");
  assert.equal(check(own, "x".repeat(31)), "formationName");
  assert.equal(check(own.slice(0, 4)), "formationSize");
  assert.equal(check(own.slice(1).concat(slot("sayap", 0.9, 0.7))), "formationKeeper");
  assert.equal(check(own.map((s) => (s.role === "striker" ? keeper : s))), "formationKeeper");
  assert.equal(check([{ ...keeper, y: 0.5 }, ...own.slice(1)]), "formationKeeper");
  assert.deepEqual(checkFormation("Ok", "miniSoccer", own.map((s, i) => (i === 3 ? { ...s, x: 0.22 } : s))), { error: "formationOverlap", at: [2, 3] });
  assert.equal(check(own.map((s, i) => (i === 1 ? { ...s, x: 1.2 } : s))), "formationOutside");
  assert.equal(check(own.map((s, i) => (i === 1 ? slot("bekSayap", s.x, s.y) : s))), "formationRole");
  assert.equal(check(own.map((s, i) => (i === 1 ? slot("", s.x, s.y, "") : s))), "formationRole");
  assert.equal(check(own, "Ok", "catur"), "formationRole");
});

test("unreadable slots are dropped", () => {
  assert.deepEqual(parseSlots("rusak"), []);
  assert.deepEqual(parseSlots([null, { x: "1", y: 0, name: "a" }, keeper]), [keeper]);
});

test("positions keep their ids and places, and the picture, numbers and guide follow", () => {
  const before = buildPositions("miniSoccer", "7", []);
  const positions = positionsFromSlots("miniSoccer", own, before);
  assert.deepEqual(positions.map((p) => [p.name, p.perTeam]), [["Kiper", 1], ["Bek", 2], ["Tengah", 2], ["Striker", 1], ["Libero", 1]]);
  assert.deepEqual(positions.slice(0, 4).map((p) => p.id), ["kiper", "bek", "tengah", "striker"]);
  const saved = parseMatchPositions(JSON.stringify(positions));
  assert.deepEqual(saved.map((p) => p.spots), positions.map((p) => p.spots));
  assert.ok(sameFormation("miniSoccer", saved, own));
  assert.ok(!sameFormation("miniSoccer", before, own));
  assert.deepEqual(positionsFromSlots("miniSoccer", own, [], saved).map((p) => p.id), saved.map((p) => p.id));

  const members = saved.flatMap((p) => Array.from({ length: p.perTeam }, (_, i) => ({ id: `${p.id}${i}`, name: `${p.name}${i}`, assignedPosition: p.id })));
  const places = (list: { x: number; y: number }[]) => list.map((s) => `${s.x},${s.y}`).sort();
  assert.deepEqual(places(layoutTeam(saved, members, "miniSoccer").spots), places(own));
  const numbers = shirtNumbers(saved, members);
  assert.deepEqual([...numbers].sort((a, b) => a[1] - b[1]).map(([id]) => saved.find((p) => id.startsWith(p.id))!.name),
    ["Kiper", "Libero", "Bek", "Bek", "Tengah", "Tengah", "Striker"]);
  for (const p of saved) assert.equal(buildGuide(saved, p.id, "miniSoccer")!.scenes.length, 7, p.name);
});

test("a changed number per position goes back to the automatic places", () => {
  const positions = positionsFromSlots("miniSoccer", own, []).map((p) => (p.name === "Bek" ? { ...p, perTeam: 3 } : p));
  const { spots } = layoutTeam(positions, [], "miniSoccer");
  assert.equal(spots.length, 8);
  assert.ok(!sameFormation("miniSoccer", positions, own));
});

test("a futsal formation places the five on the court and keeps the squad size", () => {
  const square: Slot[] = [keeper, slot("pemain", 0.25, 0.3, "Pemain"), slot("pemain", 0.75, 0.3, "Pemain"), slot("pemain", 0.25, 0.7, "Pemain"), slot("pemain", 0.75, 0.7, "Pemain")];
  assert.equal(checkFormation("Kotak", "futsal", square), null);
  const positions = positionsFromSlots("futsal", square, buildPositions("futsal", "7", []));
  assert.equal(positions[1].perTeam, 6);
  assert.ok(sameFormation("futsal", positions, square));
  const members = [...Array(7)].map((_, i) => ({ name: `P${i}`, assignedPosition: i ? "pemain" : "kiper" }));
  const team = layoutTeam(positions, members, "futsal");
  assert.equal(team.spots.length, 5);
  assert.deepEqual(team.turns, ["P5", "P6"]);
});
