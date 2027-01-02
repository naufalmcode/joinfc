import test from "node:test";
import assert from "node:assert/strict";
import { goalkeeperPosition, parseMatchPositions } from "../src/lib/team-split.ts";

test("keepers of older events read GK like the rest of the position codes", () => {
  const positions = parseMatchPositions(JSON.stringify([
    { id: "a", name: "Kiper", role: "kiper", perTeam: 1, isGoalkeeper: true },
    { id: "b", name: "CB", role: "cb", perTeam: 2 },
  ]));
  assert.deepEqual(positions.map((p) => p.name), ["GK", "CB"]);
  assert.equal(goalkeeperPosition(positions)?.id, "a");
});

test("a position the admin named keeps its name", () => {
  assert.equal(parseMatchPositions(JSON.stringify([{ id: "a", name: "Penjaga", role: "kiper", perTeam: 1 }]))[0].name, "Penjaga");
});
