import test from "node:test";
import assert from "node:assert/strict";
import { buildPositions, FORMATIONS } from "../src/lib/formations.ts";
import { buildGuide, guideText, SCENES, type Point, type Zone } from "../src/lib/position-guide.ts";

const inside = ([x, y]: Point, z: Zone) => x >= z.left && x <= z.right && y >= z.from && y <= z.to;
const formations = [
  ...FORMATIONS.miniSoccer.map((f) => ["miniSoccer", f.id] as const),
  ...FORMATIONS.football.map((f) => ["football", f.id] as const),
  ["futsal", "5"] as const, ["futsal", "8"] as const,
];

test("every position of every formation has an area, tasks and the out-of-position warning", () => {
  for (const [type, id] of formations) {
    const positions = buildPositions(type, id, []);
    for (const p of positions) {
      const name = `${type} ${id} ${p.name}`;
      const guide = buildGuide(positions, p.id, type)!;
      assert.deepEqual(guide.scenes.map((s) => s.key), [...SCENES], name);
      const [area, defend, attack, stray, punished, back, safe] = guide.scenes;
      const zone = guide.zones[0];
      assert.ok(inside(area.me, zone), `${name}: home`);
      assert.ok(inside(defend.me, zone), `${name}: defend`);
      if (type !== "futsal") assert.ok(inside(attack.me, zone), `${name}: attack`);
      assert.ok(guide.zones.every((z) => !inside(stray.me, z)), `${name}: stray`);
      assert.deepEqual([stray.zone, punished.zone, back.zone, safe.zone], ["danger", "danger", "danger", "safe"]);
      assert.ok(inside(punished.ball, zone), `${name}: the empty space is used`);
      assert.deepEqual([back.me, safe.me], [area.me, area.me], name);
      for (const s of guide.scenes) {
        assert.equal(s.mates.length, area.mates.length);
        for (const [x, y] of [s.me, s.ball, ...s.mates, ...s.foes]) assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1, `${name} ${s.key}`);
      }
      for (const lang of ["id", "en"] as const) for (const s of SCENES) assert.ok(guideText(guide.role, s, lang).length > 10, `${name} ${s} ${lang}`);
    }
  }
});

test("a position for two shows both areas", () => {
  const guide = buildGuide(buildPositions("miniSoccer", "7", []), "bek", "miniSoccer")!;
  assert.equal(guide.zones.length, 2);
  assert.ok(guide.zones[0].right <= guide.zones[1].left);
});

test("in futsal everybody moves to the next place, so none is left empty", () => {
  const [area, , rotate] = buildGuide(buildPositions("futsal", "5", []), "pemain", "futsal")!.scenes;
  const outfield = (s: typeof area) => [s.me, ...s.mates].filter(([, y]) => y > 0.15).map(String).sort();
  assert.notDeepEqual(rotate.me, area.me);
  assert.deepEqual(outfield(rotate), outfield(area));
});

test("old events, own positions and unknown ids", () => {
  const old = [["a1", "Kiper", 1], ["a2", "Bek", 2], ["a3", "Libero", 1]].map(([id, name, perTeam]) => ({ id: id as string, name: name as string, perTeam: perTeam as number }));
  assert.equal(buildGuide(old, "a1", null)!.role, "kiper");
  assert.equal(buildGuide(old, "a2", null)!.role, "bek");
  const own = buildGuide(old, "a3", null)!;
  assert.equal(own.role, "lainnya");
  assert.ok(!inside(own.scenes[3].me, own.zones[0]));
  assert.equal(buildGuide(old, "gone", null), null);
});
