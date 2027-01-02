// Who is in which team of an event, ready to be written on a picture. Pure
// functions only, no "@/" imports, so the tests can load this file directly.
import { paidOrder } from "./formations.ts";
import { positionOrder, shirtNumbers } from "./shirt-numbers.ts";
import { parseMatchPositions } from "./team-split.ts";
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
