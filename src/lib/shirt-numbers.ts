// Shirt numbers of one team. Pure functions only, no "@/" imports, so the
// tests can load this file directly.
import { roleOf } from "./formations.ts";
import { LINES } from "./pitch-layout.ts";
import { goalkeeperPosition, type MatchPosition } from "./team-split.ts";

export const SHIRT_NUMBER_MAX = 99;

export const isShirtNumber = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= SHIRT_NUMBER_MAX;

/**
 * Number by registration id. The goalkeeper is 1 and the rest count from the
 * back to the front; the admin's own numbers (`custom`) come first. Only uses
 * what players may see too, so everybody gets the same result.
 */
export function shirtNumbers(
  positions: MatchPosition[],
  members: { id: string; name: string; assignedPosition: string | null }[],
  custom: Record<string, number> = {}
): Map<string, number> {
  const goalkeeperId = goalkeeperPosition(positions)?.id;
  // A drawn formation says itself what is in front of what
  const drawn = positions.every((p) => p.spots?.length);
  const order = (positionId: string | null) => {
    const i = positions.findIndex((p) => p.id === positionId);
    if (i < 0) return 100000;
    if (positionId === goalkeeperId) return 0;
    const spots = positions[i].spots;
    if (drawn && spots) return 1 + (spots.reduce((sum, [, y]) => sum + y, 0) / spots.length) * 1000 + i / 100;
    return (LINES[roleOf(positions[i]) ?? ""] ?? 3.5) * 1000 + i;
  };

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
  for (const m of rest) {
    // 1 belongs to the goalkeeper, even while a team has none
    let n = goalkeeperId && m.assignedPosition !== goalkeeperId ? 2 : 1;
    while (used.has(n)) n++;
    give(m.id, n);
  }
  return numbers;
}
