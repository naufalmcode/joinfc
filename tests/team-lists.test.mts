import test from "node:test";
import assert from "node:assert/strict";
import { eventLists } from "../src/lib/team-lists.ts";
import { parseTeamInfo } from "../src/lib/team-info.ts";

const positions = [{ id: "gk", name: "GK", perTeam: 1 }, { id: "cb", name: "CB", perTeam: 1 }, { id: "st", name: "ST", perTeam: 1 }];
const words = { player: "Pemain", goalkeeper: "Kiper" };

let clock = 0;
const reg = (name: string, more: Record<string, unknown> = {}) => ({
  id: name, name, position: "player", status: "confirmed", paymentStatus: "paid",
  paidAt: new Date(2027, 0, 1, 0, ++clock).toISOString(), createdAt: new Date(2027, 0, 1).toISOString(),
  assignedPosition: null as string | null, teamNumber: null as number | null, ...more,
});

test("each team has its own players, goalkeeper first, with numbers and the captain", () => {
  const teams = parseTeamInfo(JSON.stringify([{ name: "Merah", captain: "Ani" }, { name: "Biru" }]), 2);
  const lists = eventLists({
    matchPositions: JSON.stringify(positions), teamCount: 2,
    registrations: [
      reg("Ani", { teamNumber: 1, assignedPosition: "st" }),
      reg("Budi", { teamNumber: 1, assignedPosition: "gk", position: "goalkeeper" }),
      reg("Cici", { teamNumber: 2, assignedPosition: "cb" }),
      reg("Dodo", { status: "waiting" }),
      reg("Eko"),
      reg("Fani", { status: "cancelled", teamNumber: 1 }),
    ],
  }, teams, words);

  assert.equal(lists.split, true);
  assert.deepEqual(lists.teams.map((t) => t.name), ["Merah", "Biru"]);
  assert.deepEqual(lists.teams[0].rows, [
    { number: 1, name: "Budi", label: "GK", captain: false },
    { number: lists.teams[0].rows[1].number, name: "Ani", label: "ST", captain: true },
  ]);
  assert.deepEqual(lists.teams[1].rows.map((r) => [r.name, r.label]), [["Cici", "CB"]]);
  assert.deepEqual(lists.waiting, ["Dodo"]);
  assert.deepEqual(lists.unplaced, ["Eko"]);
});

test("before the teams are made there is one list of everybody registered", () => {
  const lists = eventLists({
    matchPositions: JSON.stringify(positions), teamCount: 2,
    registrations: [
      reg("Ani", { paymentStatus: "unpaid", paidAt: null }),
      reg("Budi", { position: "goalkeeper" }),
      reg("Dodo", { status: "waiting" }),
      reg("Fani", { status: "cancelled" }),
    ],
  }, parseTeamInfo(null, 2), words);

  assert.equal(lists.split, false);
  assert.deepEqual(lists.teams, []);
  // The paid ones first
  assert.deepEqual(lists.registered, [
    { number: 1, name: "Budi", label: "Kiper", captain: false },
    { number: 2, name: "Ani", label: "Pemain", captain: false },
  ]);
  assert.deepEqual(lists.waiting, ["Dodo"]);
});
