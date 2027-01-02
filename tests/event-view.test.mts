import test from "node:test";
import assert from "node:assert/strict";
import { toAdminEvent, toPlayerEvent } from "../src/lib/event-view.ts";

const reg = (id: string, playerId: string | null) => ({
  id, playerId, eventId: "e", name: `Nama ${id}`, phone: "0812345678", position: "player", status: "registered",
  paymentStatus: "paid", paidAt: new Date(0), positionPrefs: "[]", assignedPosition: "x", teamNumber: 1, groupNumber: 1, invitedBy: "Teman", createdAt: new Date(0),
});
const event = { id: "e", title: "T", gameType: null as string | null, matchPositions: "[]", registrations: [reg("1", "p1"), reg("2", null)] };

test("players only see names, status and the teams", () => {
  const view = toPlayerEvent(event, "p1");
  assert.equal(view.title, "T");
  for (const r of view.registrations) assert.deepEqual(Object.keys(r).sort(), ["assignedPosition", "id", "isMe", "name", "position", "status", "teamNumber", "turn"]);
  assert.deepEqual(view.registrations.map((r) => r.isMe), [true, false]);
});

test("registrations without an account belong to nobody", () => {
  assert.deepEqual(toPlayerEvent(event, null).registrations.map((r) => r.isMe), [false, false]);
});

test("admins see everything plus their own registration", () => {
  const [first] = toAdminEvent(event, "p1").registrations;
  assert.deepEqual([first.phone, first.paymentStatus, first.isMe], ["0812345678", "paid", true]);
});

test("futsal turns follow the payment order without showing it", () => {
  const matchPositions = JSON.stringify([{ id: "kiper", role: "kiper", name: "Kiper", perTeam: 1 }, { id: "pemain", role: "pemain", name: "Pemain", perTeam: 6 }]);
  const registrations = [6, 5, 4, 3, 2, 1, 0].map((i) => ({ ...reg(String(i), null), assignedPosition: i === 0 ? "kiper" : "pemain", paidAt: new Date(i * 1000) }));
  const view = toPlayerEvent({ ...event, gameType: "futsal", matchPositions, registrations: registrations.map((r) => (r.id === "3" ? { ...r, playerId: "me" } : r)) }, "me");
  assert.deepEqual(view.registrations.map((r) => [r.id, r.turn]), [["6", 2], ["5", 1], ["4", null], ["3", null], ["2", null], ["1", null], ["0", null]]);
});

test("teams and positions show only to a player who has paid", () => {
  const unpaid = { ...event, gameType: "futsal", registrations: [{ ...reg("1", "p1"), paymentStatus: "unpaid" }, reg("2", null)] };
  const cancelled = { ...event, registrations: [{ ...reg("1", "p1"), status: "cancelled" }, reg("2", null)] };
  for (const view of [toPlayerEvent(unpaid, "p1"), toPlayerEvent(cancelled, "p1"), toPlayerEvent(event, "p9"), toPlayerEvent(event, null)]) {
    for (const r of view.registrations) assert.deepEqual([r.teamNumber, r.assignedPosition, r.turn], [null, null, null]);
  }
  assert.deepEqual(toPlayerEvent(event, "p1").registrations.map((r) => r.teamNumber), [1, 1]);
});
