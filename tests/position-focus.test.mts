import test from "node:test";
import assert from "node:assert/strict";
import { buildPositions, FORMATIONS } from "../src/lib/formations.ts";
import { layoutTeam } from "../src/lib/pitch-layout.ts";
import { positionFocus } from "../src/lib/position-focus.ts";
import { buildGuide } from "../src/lib/position-guide.ts";
import { strategiesFor } from "../src/lib/team-strategy.ts";

test("every strategy has two tasks of its own for every position in every formation", () => {
  for (const [type, ids] of [["football", FORMATIONS.football.map((f) => f.id)], ["miniSoccer", FORMATIONS.miniSoccer.map((f) => f.id)]] as const) for (const id of ids) {
    const positions = buildPositions(type, id, []);
    layoutTeam(positions, [], type).spots.forEach((s, place) => {
      const p = positions.find((q) => q.name === s.label)!;
      const { role } = buildGuide(positions, p.id, type, place)!;
      for (const lang of ["id", "en"] as const) {
        const seen = strategiesFor(type).filter((k) => k !== "joinfc").map((k) => positionFocus(k, role, [s.x, s.y], lang)!);
        for (const t of seen) assert.ok([t.ours, t.theirs].every((x) => x.length > 10 && x.length <= 75), JSON.stringify(t));
        assert.equal(new Set(seen.map((t) => t.ours)).size, seen.length, `${id} ${s.label}`);
        assert.equal(new Set(seen.map((t) => t.theirs)).size, seen.length, `${id} ${s.label}`);
      }
    });
  }
  assert.equal(positionFocus(null, "striker", [0.5, 0.88], "id"), null);
});

test("the position video follows the strategy: the last ball of a winger, and how deep the team stands", () => {
  const positions = buildPositions("football", "4-3-3 (Defend)", []);
  const scene = (key: Parameters<typeof positionFocus>[0], name: string) => buildGuide(positions, "rw", "football", -1, key)!.scenes.find((s) => s.key === name)!.steps;
  assert.deepEqual((["wing", "tiki"] as const).map((k) => scene(k, "attack")[2].pass), ["highCross", "lowCross"]);
  const height = (key: "gegenpress" | "park") => scene(key, "defend")[1].mates.reduce((n, p) => n + p[1], 0);
  assert.ok(height("gegenpress") > height("park") + 0.5);
});
