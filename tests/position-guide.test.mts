import test from "node:test";
import assert from "node:assert/strict";
import { buildPositions, FORMATIONS, ROLES } from "../src/lib/formations.ts";
import { film, LEAST_FRAMES } from "../src/lib/match-engine.ts";
import { layoutTeam } from "../src/lib/pitch-layout.ts";
import { cutsOut } from "../src/lib/position-guide-text.ts";
import { buildGuide, stepText, type Guide, type Point, type Zone } from "../src/lib/position-guide.ts";

const inside = ([x, y]: Point, z: Zone) => x >= z.left && x <= z.right && y >= z.from && y <= z.to;
const apart = ([a, b]: Point, [c, d]: Point) => Math.hypot(a - c, (b - d) * 1.4);
const scene = (g: Guide, key: string) => g.scenes.find((s) => s.key === key)!;
const formations = [
  ...FORMATIONS.miniSoccer.map((f) => ["miniSoccer", f.id] as const),
  ...FORMATIONS.football.map((f) => ["football", f.id] as const),
  ["futsal", "5"] as const, ["futsal", "8"] as const,
];
const guides = formations.flatMap(([type, id]) => {
  const positions = buildPositions(type, id, []);
  return positions.map((p) => ({ name: `${type} ${id} ${p.name}`, type, guide: buildGuide(positions, p.id, type)! }));
});

test("every movement has one short sentence, with the names filled in", () => {
  for (const { name, guide } of guides) for (const s of guide.scenes) for (const lang of ["id", "en"] as const) {
    s.steps.forEach((_, i) => {
      const text = stepText(guide, s.key, i, lang);
      assert.ok(text.length > 5 && text.length <= 110, `${name} ${s.key} ${i}: ${text}`);
      assert.doesNotMatch(text, /[{}]|undefined/, `${name} ${s.key} ${i}: ${text}`);
    });
    assert.equal(stepText(guide, s.key, s.steps.length, lang), "", `${name} ${s.key}: a sentence without a movement`);
  }
});

test("the player keeps to the area, except where the lesson is about leaving it", () => {
  for (const { name, type, guide } of guides) {
    const zone = guide.zones[0];
    for (const key of ["area", "defend", ...(type === "futsal" ? [] : ["attack"])]) {
      for (const s of scene(guide, key).steps) assert.ok(inside(s.me, zone), `${name}: ${key}`);
    }
    const { steps } = scene(guide, "mistake");
    const stray = steps[0], punished = steps[cutsOut(guide.role) ? 1 : 2];
    assert.equal(steps.filter((s) => s.replay).length, 1, `${name}: shown again the right way`);
    for (const s of [stray, punished]) assert.ok(guide.zones.every((z) => !inside(s.me, z)) && s.zone === "danger", `${name}: stray`);
    assert.equal(punished.holder, "foe");
    if (guide.role !== "kiper") assert.ok(inside(punished.foes[punished.foe!], zone), `${name}: the empty space is used`);
    const end = scene(guide, "mistake").steps.at(-1)!;
    assert.ok(inside(end.me, zone) && end.zone === "safe", `${name}: back in place`);
  }
});

test("leaving the area is safe only while a teammate stands in it", () => {
  let shown = 0;
  for (const { name, guide } of guides) {
    const cover = scene(guide, "cover");
    if (!cover) { assert.ok(["kiper", "pemain"].includes(guide.role), name); continue; }
    shown++;
    const [before, away, back] = cover.steps;
    assert.ok(!inside(away.me, guide.zones[0]), name);
    assert.ok(apart(away.mates[away.runner!], before.me) < 0.02, `${name}: covered`);
    assert.ok(apart(back.me, before.me) < 0.02, name);
  }
  assert.ok(shown > 30);
});

test("the ball is always with somebody or in a goal, and nobody stands on top of another", () => {
  for (const { name, guide } of guides) for (const s of guide.scenes) s.steps.forEach((step, i) => {
    const at = `${name} ${s.key} ${i}`;
    for (const [x, y] of [step.me, step.ball, ...step.mates, ...step.foes]) assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1, at);
    assert.equal(step.mates.length, guide.labels.length, at);
    if (step.goal) assert.ok(step.goal === "ours" ? step.ball[1] > 0.98 : step.ball[1] < 0.02, at);
    else {
      const holder = step.holder === "me" ? step.me : step.holder === "foe" ? step.foes[step.foe!] : step.mates[step.holder as number];
      assert.ok(apart(holder, step.ball) < 0.08, `${at}: ball`);
    }
    const people = [step.me, ...step.mates, ...step.foes];
    people.forEach((a, n) => people.slice(n + 1).forEach((b) => assert.ok(apart(a, b) > 0.06, `${at}: ${a} on ${b}`)));
  });
});

test("as many opponents as players, nobody flies and passes are free", () => {
  const faults: string[] = [];
  for (const { name, guide } of guides) for (const s of guide.scenes) s.steps.forEach((step, i) => {
    const check = (ok: boolean, what: string) => { if (!ok) faults.push(`${name} ${s.key} ${i}: ${what}`); };
    check(step.foes.length === step.mates.length + 1, "opponents");
    const before = s.steps[i - 1];
    if (!before || step.replay) return;
    step.mates.forEach((p, n) => check(n === step.holder || n === step.runner || guide.role === "pemain" || apart(p, before.mates[n]) < 0.5, `mate ${n} ${apart(p, before.mates[n]).toFixed(2)}`));
    step.foes.forEach((p, n) => check(n === step.foe || apart(p, before.foes[n]) < 0.5, `foe ${n} ${apart(p, before.foes[n]).toFixed(2)}`));
  });
  assert.deepEqual([faults.length, ...faults.slice(0, 20)], [0]);
});

test("the guide is about the place the player got", () => {
  const positions = buildPositions("football", "4-4-2", []);
  const { spots } = layoutTeam(positions, [], "football");
  const backs = spots.flatMap((s, i) => (s.label === "CB" ? [i] : []));
  const [left, right] = backs.map((i) => buildGuide(positions, "cb", "football", i)!.scenes[0].steps[0].me);
  assert.deepEqual([left, right], backs.map((i) => [spots[i].x, spots[i].y]));
});

test("positions that differ on the pitch have their own explanation", () => {
  const role = (code: string) => buildGuide([{ id: "kiper", role: "kiper", name: "GK", perTeam: 1 }, { id: code, role: code, name: code, perTeam: 1 }], code, "football")!.role;
  for (const [a, b] of [["rb", "rwb"], ["rw", "rm"], ["st", "cf"], ["cdm", "cm"], ["cm", "cam"]]) assert.notEqual(role(a), role(b));
  for (const r of ROLES.football) if (r.role !== "kiper") assert.notEqual(role(r.role), "lainnya", r.name);
  const back = guides.find((g) => g.name === "football 3-5-2 (Wing Back) RWB")!.guide.zones[0];
  assert.ok(back.from < 0.25 && back.to > 0.75, "a wing-back has the whole side");
});

test("a position for two shows both areas", () => {
  const guide = buildGuide(buildPositions("miniSoccer", "7", []), "cb", "miniSoccer")!;
  assert.equal(guide.zones.length, 2);
  assert.ok(guide.zones[0].right <= guide.zones[1].left);
});

test("in futsal everybody moves to the next place, so none is left empty", () => {
  const { steps } = scene(buildGuide(buildPositions("futsal", "5", []), "pemain", "futsal")!, "attack");
  const outfield = (s: (typeof steps)[number]) => [s.me, ...s.mates].filter(([, y]) => y > 0.15).map(String).sort();
  assert.notDeepEqual(steps[2].me, steps[1].me);
  assert.deepEqual(outfield(steps[2]), outfield(steps[1]));
  assert.deepEqual(outfield(steps[3]), outfield(steps[1]));
});

test("old events, own positions, a team of one and unknown ids", () => {
  const old = [["a1", "Kiper", 1], ["a2", "Bek", 2], ["a3", "Libero", 1]].map(([id, name, perTeam]) => ({ id: id as string, name: name as string, perTeam: perTeam as number }));
  assert.equal(buildGuide(old, "a1", null)!.role, "kiper");
  assert.equal(buildGuide(old, "a2", null)!.role, "bek");
  assert.equal(buildGuide(old, "a3", null)!.role, "lainnya");
  const alone = buildGuide([{ id: "st", role: "st", name: "ST", perTeam: 1 }, { id: "x", name: "X", perTeam: 0 }], "st", "football")!;
  for (const s of alone.scenes) s.steps.forEach((_, i) => assert.doesNotMatch(stepText(alone, s.key, i, "id"), /[{}]|undefined/));
  assert.equal(buildGuide(old, "gone", null), null);
});

test("every part of the guide is long enough to follow", () => {
  for (const { name, guide } of guides) for (const s of guide.scenes) assert.ok(film(s.steps).length >= LEAST_FRAMES, `${name} ${s.key}: ${film(s.steps).length}`);
});
