import test from "node:test";
import assert from "node:assert/strict";
import { cleanEventType, eventTypeName, eventTypeOf, customEventTypes } from "../src/lib/event-type.ts";

test("Sparing and Internal are recognised however they are typed", () => {
  assert.deepEqual(["Sparing", " INTERNAL ", "sparring", "Fun  Game", "", 5, null].map(cleanEventType),
    ["sparring", "internal", "sparring", "Fun Game", null, null, null]);
  assert.equal(cleanEventType("x".repeat(50))!.length, 30);
});

test("an older event without a type is a sparring when it has an opponent", () => {
  assert.deepEqual([eventTypeOf(null, "Garuda"), eventTypeOf(null, null), eventTypeOf("Turnamen", null)], ["sparring", "internal", "Turnamen"]);
  assert.deepEqual(["sparring", "internal", "Turnamen"].map(eventTypeName), ["Sparing", "Internal", "Turnamen"]);
});

test("types the admin added before are offered once each", () => {
  assert.deepEqual(customEventTypes([{ eventType: "Turnamen" }, { eventType: "sparring" }, { eventType: null }, { eventType: "turnamen" }, { eventType: "Latihan" }]), ["Latihan", "Turnamen"]);
});
