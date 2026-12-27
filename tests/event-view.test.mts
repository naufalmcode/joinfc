import test from "node:test";
import assert from "node:assert/strict";
import { toAdminEvent, toPlayerEvent } from "../src/lib/event-view.ts";

const reg = (id: string, playerId: string | null) => ({
  id, playerId, eventId: "e", name: `Nama ${id}`, phone: "0812345678", position: "player", status: "registered",
  paymentStatus: "paid", paidAt: new Date(0), positionPrefs: "[]", assignedPosition: "x", teamNumber: 1, groupNumber: 1, createdAt: new Date(0),
});
const event = { id: "e", title: "T", registrations: [reg("1", "p1"), reg("2", null)] };

test("players only see names and status", () => {
  const view = toPlayerEvent(event, "p1");
  assert.equal(view.title, "T");
  for (const r of view.registrations) assert.deepEqual(Object.keys(r).sort(), ["id", "isMe", "name", "position", "status"]);
  assert.deepEqual(view.registrations.map((r) => r.isMe), [true, false]);
});

test("registrations without an account belong to nobody", () => {
  assert.deepEqual(toPlayerEvent(event, null).registrations.map((r) => r.isMe), [false, false]);
});

test("admins see everything plus their own registration", () => {
  const [first] = toAdminEvent(event, "p1").registrations;
  assert.deepEqual([first.phone, first.paymentStatus, first.isMe], ["0812345678", "paid", true]);
});
