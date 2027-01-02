import test from "node:test";
import assert from "node:assert/strict";
import { id } from "date-fns/locale";
import { eventTimeLines } from "../src/lib/event-time.ts";

test("players read the day, the date and the time on three lines", () => {
  assert.equal(eventTimeLines("2027-01-24T09:00:00.000Z", "2027-01-24T11:00:00.000Z", id), "Minggu\n24 Januari 2027\n16:00–18:00 WIB");
  assert.equal(eventTimeLines("2027-01-24T09:00:00.000Z", null, id), "Minggu\n24 Januari 2027\n16:00 WIB");
});
