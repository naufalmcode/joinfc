import test from "node:test";
import assert from "node:assert/strict";
import { fillRest, pickPosition, positionLongName, rankingComplete } from "../src/lib/position-ranking.ts";

const rank = { single: false, goalkeeperId: "gk" };

test("tapping adds to the end, and tapping again takes it out", () => {
  assert.deepEqual([pickPosition(["cm"], "st", rank), pickPosition(["cm", "st"], "cm", rank)], [["cm", "st"], ["st"]]);
});

test("one choice replaces the other, and the goalkeeper stands alone", () => {
  assert.deepEqual(pickPosition(["cm"], "st", { ...rank, single: true }), ["st"]);
  assert.deepEqual([pickPosition(["cm", "st"], "gk", rank), pickPosition(["gk"], "cm", rank)], [["gk"], ["cm"]]);
});

test("the rest can be filled in after the favourites", () => {
  assert.deepEqual(fillRest(["st", "cm"], ["cb", "cm", "lw", "st"]), ["st", "cm", "cb", "lw"]);
});

test("a ranking is complete as the event asks", () => {
  const done = (list: string[], mode: "single" | "rankSome" | "rankAll") => rankingComplete(list, mode, 3, "gk");
  assert.deepEqual([done([], "rankSome"), done(["a"], "rankSome"), done(["a"], "rankAll"), done(["a", "b", "c"], "rankAll"), done(["gk"], "rankAll"), done(["a"], "single")],
    [false, true, false, true, true, true]);
});

test("position codes have a name people understand", () => {
  assert.deepEqual([positionLongName("cm", "id"), positionLongName("cm", "en"), positionLongName("own", "id"), positionLongName(undefined, "id")],
    ["Gelandang tengah", "Central midfielder", "", ""]);
});
