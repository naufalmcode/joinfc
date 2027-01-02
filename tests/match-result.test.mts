import test from "node:test";
import assert from "node:assert/strict";
import { cleanShortText, parseResult, serializeResult, sideNames } from "../src/lib/match-result.ts";

const read = (value: unknown) => parseResult(serializeResult(value));

test("every part of a result is optional", () => {
  for (const empty of [null, undefined, "", {}, { home: "", away: null, scorers: [] }, { scorers: [{ name: " ", goals: 2 }] }]) {
    assert.equal(serializeResult(empty), null);
  }
  assert.deepEqual(read({ home: 3 }), { home: 3, away: null, scorers: [] });
  assert.deepEqual(read({ scorers: [{ name: " Budi " }] }), { home: null, away: null, scorers: [{ name: "Budi", goals: null }] });
  assert.deepEqual(read({ home: 0, away: 2, scorers: [{ name: "Eko", goals: 2 }] }), { home: 0, away: 2, scorers: [{ name: "Eko", goals: 2 }] });
});

test("nonsense is left out", () => {
  assert.equal(serializeResult({ home: -1, away: 1.5, scorers: "x" }), null);
  assert.equal(parseResult("bukan json"), null);
  assert.equal(cleanShortText("  Garuda FC  "), "Garuda FC");
  assert.equal(cleanShortText("   "), null);
  assert.equal(cleanShortText(5), null);
  assert.equal(cleanShortText("a".repeat(80))!.length, 60);
});

test("without an opponent the score is between the first two teams", () => {
  assert.deepEqual(sideNames("Garuda", [{ name: "Merah" }], "Tim"), ["Join FC", "Garuda"]);
  assert.deepEqual(sideNames(null, [{ name: "Merah" }, { name: "" }], "Tim"), ["Merah", "Tim 2"]);
  assert.deepEqual(sideNames(null, [], "Tim"), ["Tim 1", "Tim 2"]);
});

test("against an opponent both our teams are Join FC, and the poster can say how many we bring", () => {
  const teams = [{ name: "Merah" }, { name: "Biru" }];
  assert.deepEqual(sideNames("Garuda", teams, "Tim"), ["Join FC", "Garuda"]);
  assert.deepEqual(sideNames("Garuda", teams, "Tim", 2), ["Join FC (2 Tim)", "Garuda"]);
  assert.deepEqual(sideNames("Garuda", teams, "Tim", 1), ["Join FC", "Garuda"]);
  // An internal match is still between the teams
  assert.deepEqual(sideNames(null, teams, "Tim", 2), ["Merah", "Biru"]);
});
