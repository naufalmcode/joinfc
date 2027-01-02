import test from "node:test";
import assert from "node:assert/strict";
import { buildPositions } from "../src/lib/formations.ts";
import { placeLatecomer } from "../src/lib/team-split.ts";

const positions = buildPositions("miniSoccer", "7", []);
const at = (teamNumber: number, assignedPosition: string, groupNumber: number | null = null) => ({ teamNumber, assignedPosition, groupNumber });
const place = (placed: ReturnType<typeof at>[], prefs: string[], group: number | null = null) => placeLatecomer(placed, positions, 2, prefs, group);

test("takes the chosen position in the team that still has room", () => {
  assert.deepEqual(place([at(1, "tengah")], ["tengah"]), { positionId: "tengah", teamNumber: 2 });
});

test("with room in both teams, the smaller team gets the player", () => {
  assert.deepEqual(place([at(1, "bek"), at(1, "sayap"), at(2, "bek")], ["tengah"]), { positionId: "tengah", teamNumber: 2 });
});

test("the next choice when the first is full everywhere", () => {
  assert.deepEqual(place([at(1, "tengah"), at(2, "tengah")], ["tengah", "striker"])?.positionId, "striker");
});

test("no open choice leaves the player without a team", () => {
  assert.equal(place([at(1, "tengah"), at(2, "tengah")], ["tengah"]), null);
});

test("a group member only joins the group's team, if need be at another position", () => {
  assert.deepEqual(place([at(1, "tengah", 5), at(1, "bek", 5)], ["tengah"], 5), { positionId: "sayap", teamNumber: 1 });
  const full = ["kiper", "bek", "bek", "tengah", "sayap", "sayap", "striker"].map((p) => at(1, p, 5));
  assert.equal(place(full, ["tengah"], 5), null);
});
