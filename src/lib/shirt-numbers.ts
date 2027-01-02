// Shirt numbers of one team. Pure functions only, no "@/" imports, so the
// tests can load this file directly.
import { roleOf } from "./formations.ts";
import { LINES } from "./pitch-layout.ts";
import { goalkeeperPosition, type MatchPosition } from "./team-split.ts";

export const SHIRT_NUMBER_MAX = 99;

export const isShirtNumber = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= SHIRT_NUMBER_MAX;

/** Sorts positions from the goalkeeper at the back to the striker in front. */
export function positionOrder(positions: MatchPosition[]): (positionId: string | null) => number {
  const goalkeeperId = goalkeeperPosition(positions)?.id;
  // A drawn formation says itself what is in front of what
  const drawn = positions.every((p) => p.spots?.length);
  return (positionId) => {
    const i = positions.findIndex((p) => p.id === positionId);
    if (i < 0) return 100000;
    if (positionId === goalkeeperId) return 0;
    const spots = positions[i].spots;
    if (drawn && spots) return 1 + (spots.reduce((sum, [, y]) => sum + y, 0) / spots.length) * 1000 + i / 100;
    return (LINES[roleOf(positions[i]) ?? ""] ?? 3.5) * 1000 + i;
  };
}

/**
 * Number by registration id. Every place in the formation has its own number:
 * the goalkeeper 1, then from the back to the front, so a player keeps theirs
 * however many have signed up. The admin's own numbers (`custom`) come first.
 * Only uses what players may see too, so everybody gets the same result.
 */
export function shirtNumbers(
  positions: MatchPosition[],
  members: { id: string; name: string; assignedPosition: string | null }[],
  custom: Record<string, number> = {}
): Map<string, number> {
  const goalkeeperId = goalkeeperPosition(positions)?.id;
  const order = positionOrder(positions);

  // The first number of each position; 1 stays with the goalkeeper even while there is none
  const first = new Map<string, number>();
  let next = goalkeeperId ? 1 : 0;
  for (const p of [...positions].sort((a, b) => order(a.id) - order(b.id))) {
    first.set(p.id, p.id === goalkeeperId ? 1 : next + 1);
    next = p.id === goalkeeperId ? Math.max(next, p.perTeam) : next + p.perTeam;
  }

  const numbers = new Map<string, number>();
  const used = new Set<number>();
  const give = (id: string, n: number) => {
    numbers.set(id, n);
    used.add(n);
  };
  for (const m of members) {
    const own = custom[m.id];
    if (isShirtNumber(own) && !used.has(own)) give(m.id, own);
  }

  const rest = members.filter((m) => !numbers.has(m.id))
    .sort((a, b) => order(a.assignedPosition) - order(b.assignedPosition) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  const left: string[] = [];
  for (const m of rest) {
    const position = positions.find((p) => p.id === m.assignedPosition);
    const from = position ? first.get(position.id)! : 0;
    const free = position ? Array.from({ length: position.perTeam }, (_, i) => from + i).find((n) => !used.has(n)) : undefined;
    if (free === undefined) left.push(m.id);
    else give(m.id, free);
  }
  // Too many for their position, or without one: numbers after the formation
  let n = next + 1;
  for (const id of left) {
    while (used.has(n)) n++;
    give(id, n);
  }
  return numbers;
}
