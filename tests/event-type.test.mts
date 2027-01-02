import test from "node:test";
import assert from "node:assert/strict";
import { cleanEventType, eventTypeName, eventTypeOf, customEventTypes, foeName, matchup } from "../src/lib/event-type.ts";

test("Sparing and Internal are recognised however they are typed", () => {
  assert.deepEqual(["Sparing", " INTERNAL ", "sparring", "Fun  Game", "", 5, null].map(cleanEventType),
    ["sparring", "internal", "sparring", "Fun Game", null, null, null]);
  assert.equal(cleanEventType("x".repeat(90))!.length, 60);
});

test("an older event without a type is a sparring when it has an opponent", () => {
  assert.deepEqual([eventTypeOf(null, "Garuda"), eventTypeOf(null, null), eventTypeOf("Turnamen", null)], ["sparring", "internal", "Turnamen"]);
  assert.deepEqual(["sparring", "internal", "Turnamen"].map(eventTypeName), ["Sparing", "Internal", "Turnamen"]);
});

test("the club always plays, against the opponent when there is one", () => {
  assert.deepEqual([null, "", "  ", "Garuda"].map((o) => matchup(o)), ["Join FC", "Join FC", "Join FC", "Join FC 🆚 Garuda"]);
  // Older titles already say it
  assert.equal(matchup(null, "Sparing: JOIN FC vs Golba"), null);
});

test("types the admin added before are offered once each", () => {
  assert.deepEqual(customEventTypes([{ eventType: "Turnamen" }, { eventType: "sparring" }, { eventType: null }, { eventType: "turnamen" }, { eventType: "Latihan" }]), ["Latihan", "Turnamen"]);
});

test("a sparring always has an opponent to name, even before it is typed in", () => {
  assert.equal(foeName("sparring", " Garuda FC ", "Lawan"), "Garuda FC");
  assert.equal(foeName("sparring", null, "Lawan"), "Lawan");
  assert.equal(foeName(null, "Garuda FC", "Lawan"), "Garuda FC");
  assert.equal(foeName("internal", null, "Lawan"), null);
  assert.equal(foeName(null, "  ", "Lawan"), null);
});
