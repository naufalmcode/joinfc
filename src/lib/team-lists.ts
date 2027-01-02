// Who is in which team of an event, ready to be written on a picture. Pure
// functions only, no "@/" imports, so the tests can load this file directly.
import { paidOrder } from "./formations.ts";
import { positionOrder, shirtNumbers } from "./shirt-numbers.ts";
import { parseMatchPositions, parsePrefs, splitTeams, totalSlots } from "./team-split.ts";
import type { TeamInfo } from "./team-info.ts";

export interface ListRow { number: number; name: string; label: string; captain: boolean }

interface Person {
  id: string;
  name: string;
  position: string;
  status: string;
  paymentStatus: string;
  paidAt: Date | string | null;
  createdAt: Date | string;
  assignedPosition: string | null;
  teamNumber: number | null;
}

/** The same numbers every time for the same text, so a draft does not change at every look. */
function seeded(text: string): () => number {
  let state = [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let n = Math.imul(state ^ (state >>> 15), 1 | state);
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The registrations as "Split teams" would leave them, for a look before it is
 * done; nothing is saved. Null when there is nothing to draft.
 */
export function draftTeams<P extends Person & { positionPrefs: string; groupNumber: number | null }>(
  ev: { registrations: P[]; matchMode: boolean; matchPositions: string; teamCount: number }
): P[] | null {
  const positions = parseMatchPositions(ev.matchPositions);
  const coming = ev.registrations.filter((r) => r.status !== "cancelled");
  if (!ev.matchMode || totalSlots(positions, ev.teamCount) === 0) return null;
  if (coming.length === 0 || coming.some((r) => r.teamNumber !== null)) return null;
  try {
    const { assignments } = splitTeams(
      paidOrder(coming).map((r) => ({ id: r.id, prefs: parsePrefs(r.positionPrefs), paid: r.paymentStatus === "paid", group: r.groupNumber })),
      positions, ev.teamCount, seeded(coming.map((r) => r.id).sort().join())
    );
    return ev.registrations.map((r) => {
      if (r.status === "cancelled") return r;
      const a = assignments.get(r.id);
      const status = !a ? "waiting" : r.status === "waiting" ? "registered" : r.status;
      return { ...r, status, assignedPosition: a?.positionId ?? null, teamNumber: a?.teamNumber ?? null };
    });
  } catch {
    // The groups cannot be kept together: Split teams says so too
    return null;
  }
}

/** `teams` already carry the names to show; `words` are for people without a position yet. */
export function eventLists<P extends Person>(
  ev: { registrations: P[]; matchPositions: string; teamCount: number },
  teams: TeamInfo[],
  words: { player: string; goalkeeper: string }
) {
  const positions = parseMatchPositions(ev.matchPositions);
  const order = positionOrder(positions);
  const ordered = paidOrder(ev.registrations.filter((r) => r.status !== "cancelled"));
  const coming = ordered.filter((r) => r.status !== "waiting");
  const split = ordered.some((r) => r.teamNumber !== null);

  return {
    split,
    positions,
    teams: (split ? teams : []).map((team, i) => {
      const own = ordered.filter((r) => r.teamNumber === i + 1);
      const numbers = shirtNumbers(positions, own, team.numbers);
      const members = own.map((r) => ({ ...r, captain: r.id === team.captain, number: numbers.get(r.id)! }));
      const rows: ListRow[] = [...members]
        .sort((a, b) => order(a.assignedPosition) - order(b.assignedPosition) || a.number - b.number)
        .map((r) => ({ number: r.number, name: r.name, captain: r.captain, label: positions.find((p) => p.id === r.assignedPosition)?.name ?? "?" }));
      return { ...team, members, rows };
    }),
    /** Everybody who has a place, for before the teams are made. */
    registered: coming.map((r, i): ListRow => ({ number: i + 1, name: r.name, captain: false, label: r.position === "goalkeeper" ? words.goalkeeper : words.player })),
    waiting: ordered.filter((r) => r.status === "waiting").map((r) => r.name),
    /** Joined after the teams were made and not put in one yet. */
    unplaced: split ? coming.filter((r) => r.teamNumber === null).map((r) => r.name) : [],
  };
}
