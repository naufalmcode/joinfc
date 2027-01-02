import test from "node:test";
import assert from "node:assert/strict";
import { currentEvent } from "../src/lib/event-time.ts";

test("the event to work on is the next one to come, else the last one that was", () => {
  const at = (id: string, eventDate: string) => ({ id, eventDate });
  const now = new Date("2027-01-02T12:00:00Z");
  const list = [at("april", "2026-04-25T09:00:00Z"), at("maret", "2027-03-01T09:00:00Z"), at("januari", "2027-01-24T09:00:00Z")];
  assert.equal(currentEvent(list, now)!.id, "januari");
  assert.equal(currentEvent([list[0], at("mei", "2026-05-01T09:00:00Z")], now)!.id, "mei");
  // Still today's event a few hours after it started
  assert.equal(currentEvent([at("tadi", "2027-01-02T09:00:00Z"), list[2]], now)!.id, "tadi");
  assert.equal(currentEvent([], now), null);
});
