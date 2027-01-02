import test from "node:test";
import assert from "node:assert/strict";
import { placeCaptains } from "../src/lib/team-split.ts";

const teams = (list: [string, number, string][]) =>
  new Map(list.map(([id, teamNumber, positionId]) => [id, { teamNumber, positionId, byPreference: true }]));
const where = (m: ReturnType<typeof teams>) => Object.fromEntries([...m].map(([id, a]) => [id, a.teamNumber]));

test("whole teams change number so each captain leads the team asked for", () => {
  const result = placeCaptains(teams([["a", 2, "x"], ["b", 2, "y"], ["c", 1, "x"], ["d", 1, "y"]]), ["a", "c"], new Map(), 2);
  assert.deepEqual(where(result), { a: 1, b: 1, c: 2, d: 2 });
});

test("two captains in one team: one trades places with the same position", () => {
  const result = placeCaptains(teams([["a", 1, "x"], ["b", 1, "y"], ["c", 2, "x"], ["d", 2, "y"]]), ["a", "b"], new Map(), 2);
  assert.deepEqual(where(result), { a: 1, b: 2, c: 2, d: 1 });
});

test("a captain on the waiting list, or two from one group, is refused", () => {
  const map = teams([["a", 1, "x"], ["b", 1, "y"], ["c", 2, "x"]]);
  assert.throws(() => placeCaptains(map, ["z", ""], new Map(), 2), /captainNotPlaying/);
  assert.throws(() => placeCaptains(map, ["a", "b"], new Map([["a", 1], ["b", 1]]), 2), /captainsSameGroup/);
});
