import test from "node:test";
import assert from "node:assert/strict";
import { draftTeams, eventLists } from "../src/lib/team-lists.ts";
import { parseTeamInfo } from "../src/lib/team-info.ts";

const positions = [{ id: "gk", name: "GK", perTeam: 1 }, { id: "cb", name: "CB", perTeam: 1 }, { id: "st", name: "ST", perTeam: 1 }];
const words = { player: "Pemain", goalkeeper: "Kiper" };

let clock = 0;
const reg = (name: string, more: Record<string, unknown> = {}) => ({
  id: name, name, position: "player", status: "confirmed", paymentStatus: "paid",
  paidAt: new Date(2027, 0, 1, 0, ++clock).toISOString(), createdAt: new Date(2027, 0, 1).toISOString(),
  assignedPosition: null as string | null, teamNumber: null as number | null, positionPrefs: "[]", groupNumber: null as number | null, ...more,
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

test("before the split a draft shows the teams as they would be, without saving anything", () => {
  const pick = (ids: string[]) => ({ positionPrefs: JSON.stringify(ids), groupNumber: null });
  const open = { status: "registered", assignedPosition: null, teamNumber: null };
  const registrations = [
    reg("Ani", { ...open, ...pick(["st"]) }),
    reg("Budi", { ...open, ...pick(["gk"]), position: "goalkeeper" }),
    reg("Cici", { ...open, ...pick(["cb"]) }),
    reg("Dodo", { ...open, ...pick(["st"]) }),
    reg("Eko", { ...open, ...pick(["cb"]), paymentStatus: "unpaid", paidAt: null }),
    reg("Fani", { ...open, ...pick(["cb"]), status: "cancelled" }),
  ];
  const ev = { matchMode: true, matchPositions: JSON.stringify(positions), teamCount: 2, registrations };
  const draft = draftTeams(ev)!;
  const placed = draft.filter((r) => r.teamNumber !== null);
  assert.deepEqual(placed.map((r) => r.name).sort(), ["Ani", "Budi", "Cici", "Dodo", "Eko"]);
  assert.deepEqual(draft.filter((r) => r.name === "Ani" || r.name === "Budi").map((r) => r.assignedPosition), ["st", "gk"]);
  // The same every time it is opened, and the event itself is left alone
  assert.deepEqual(draftTeams(ev), draft);
  assert.ok(registrations.every((r) => r.teamNumber === null && r.assignedPosition === null));

  // With one team there are three places: the unpaid one waits
  const full = draftTeams({ ...ev, teamCount: 1 })!;
  assert.deepEqual(full.filter((r) => r.status === "waiting").map((r) => r.name).sort(), ["Dodo", "Eko"]);

  // Nothing to draft: not a match, already split, or nobody there
  assert.equal(draftTeams({ ...ev, matchMode: false }), null);
  assert.equal(draftTeams({ ...ev, registrations: draft }), null);
  assert.equal(draftTeams({ ...ev, registrations: [] }), null);
});
