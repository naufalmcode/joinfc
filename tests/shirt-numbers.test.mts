import test from "node:test";
import assert from "node:assert/strict";
import { OLD7 } from "./old-positions.mts";
import { layoutTeam } from "../src/lib/pitch-layout.ts";
import { shirtNumbers } from "../src/lib/shirt-numbers.ts";
import { parseTeamInfo, serializeTeamInfo } from "../src/lib/team-info.ts";

const positions = OLD7;
// Deliberately front to back, to prove that the positions decide
const team = ["striker", "sayap", "sayap", "tengah", "bek", "bek", "kiper"].map((assignedPosition, i) => ({ id: `${assignedPosition}${i}`, name: `P${i}`, assignedPosition }));
const byNumber = (numbers: Map<string, number>) => [...numbers].sort((a, b) => a[1] - b[1]).map(([id, n]) => `${n}:${id.replace(/\d/g, "")}`);

test("the goalkeeper is 1, then the numbers go from the back to the front", () => {
  assert.deepEqual(byNumber(shirtNumbers(positions, team, {})), ["1:kiper", "2:bek", "3:bek", "4:tengah", "5:sayap", "6:sayap", "7:striker"]);
  assert.deepEqual([...shirtNumbers(positions, [...team].reverse(), {})].sort(), [...shirtNumbers(positions, team, {})].sort());
});

test("number 1 stays free when a team has no goalkeeper", () => {
  assert.equal(Math.min(...shirtNumbers(positions, team.filter((m) => m.assignedPosition !== "kiper"), {}).values()), 2);
});

test("custom numbers are kept and nobody shares one", () => {
  const numbers = shirtNumbers(positions, team, { striker0: 2, sayap1: 10, gone: 3 });
  assert.equal(numbers.get("striker0"), 2);
  assert.equal(numbers.get("sayap1"), 10);
  assert.equal(numbers.get("kiper6"), 1);
  assert.equal(new Set(numbers.values()).size, team.length);
  const taken = shirtNumbers(positions, team, { striker0: 1, sayap1: 1 });
  assert.equal(new Set(taken.values()).size, team.length);
});

test("only whole numbers from 1 to 99 are saved, each once per team", () => {
  const saved = serializeTeamInfo([{ numbers: { a: 7, b: 7, c: 0, d: 100, e: 2.5, f: "9", g: 99 } }, { numbers: { a: 7 } }]);
  assert.deepEqual(parseTeamInfo(saved, 2).map((t) => t.numbers), [{ a: 7, g: 99 }, { a: 7 }]);
  assert.equal(parseTeamInfo(serializeTeamInfo([{ numbers: [1] }]), 1)[0].numbers, undefined);
});

test("the number goes with the player onto the pitch", () => {
  const { spots } = layoutTeam(positions, [{ name: "A", assignedPosition: "bek", number: 12 }], "miniSoccer");
  assert.equal(spots.find((s) => s.name === "A")!.number, 12);
});

test("each place in the formation has its own number, however many have signed up", () => {
  const one = (id: string, assignedPosition: string) => ({ id, name: id, assignedPosition });
  // GK 1, Bek 2-3, Tengah 4, Sayap 5-6, Striker 7
  assert.deepEqual([...shirtNumbers(positions, [one("t", "tengah")], {})], [["t", 4]]);
  const two = shirtNumbers(positions, [one("s", "striker"), one("w", "sayap")], {});
  assert.deepEqual([two.get("w"), two.get("s")], [5, 7]);
  // More players in a position than it holds: they get numbers after the formation
  const full = shirtNumbers(positions, [one("a", "tengah"), one("b", "tengah"), one("s", "striker")], {});
  assert.deepEqual([full.get("a"), full.get("b"), full.get("s")], [4, 8, 7]);
});
