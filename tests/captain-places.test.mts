import test from "node:test";
import assert from "node:assert/strict";
import { placeCaptains } from "../src/lib/team-split.ts";

const teams = (list: [string, number, string][]) =>
  new Map(list.map(([id, teamNumber, positionId]) => [id, { teamNumber, positionId, byPreference: true }]));
const where = (m: ReturnType<typeof teams>) => Object.fromEntries([...m].map(([id, a]) => [id, a.teamNumber]));

test("captains lead the team they are in, whatever its number", () => {
  const map = teams([["a", 2, "x"], ["b", 2, "y"], ["c", 1, "x"], ["d", 1, "y"]]);
  assert.deepEqual(where(placeCaptains(map, ["a", "c"], new Map(), 2)), where(map));
});

test("one captain is enough, also with more teams", () => {
  const map = teams([["a", 2, "x"], ["b", 1, "x"], ["c", 3, "x"]]);
  assert.deepEqual(where(placeCaptains(map, ["a"], new Map(), 3)), where(map));
});

test("two captains in one team: one trades places with the same position", () => {
  const result = where(placeCaptains(teams([["a", 1, "x"], ["b", 1, "y"], ["c", 2, "x"], ["d", 2, "y"]]), ["a", "b"], new Map(), 2));
  assert.notEqual(result.a, result.b);
  assert.notEqual(result.a, result.c);
  assert.notEqual(result.b, result.d);
});

test("a captain who must move does not land in the team of another captain, and a group stays together", () => {
  const map = teams([["a", 1, "x"], ["b", 1, "y"], ["c", 2, "y"], ["d", 3, "y"], ["e", 1, "z"]]);
  assert.deepEqual(where(placeCaptains(map, ["a", "b", "c"], new Map(), 3)), { a: 1, b: 3, c: 2, d: 1, e: 1 });
  // a is not in a group, so a moves and b stays with e
  const moved = where(placeCaptains(teams([["a", 1, "x"], ["b", 1, "y"], ["e", 1, "z"], ["c", 2, "x"]]), ["a", "b"], new Map([["b", 1], ["e", 1]]), 2));
  assert.deepEqual(moved, { a: 2, b: 1, e: 1, c: 1 });
});

test("a captain on the waiting list, or two from one group, is refused", () => {
  const map = teams([["a", 1, "x"], ["b", 1, "y"], ["c", 2, "x"]]);
  assert.throws(() => placeCaptains(map, ["z"], new Map(), 2), /captainNotPlaying/);
  assert.throws(() => placeCaptains(map, ["a", "b"], new Map([["a", 1], ["b", 1]]), 2), /captainsSameGroup/);
});
