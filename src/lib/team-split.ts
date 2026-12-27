// Match-mode helpers: position config parsing and the team split algorithm.
// Pure functions only, so this can run on the server and be tested in isolation.

export interface MatchPosition {
  id: string;
  name: string;
  perTeam: number;
  /** Set by the admin; when missing, the goalkeeper is recognised by name. */
  isGoalkeeper?: boolean;
}

const GOALKEEPER_NAME = /kiper|keeper|penjaga gawang|\bgk\b/i;

/** The position goalkeepers register for, or undefined when the event has none. */
export function goalkeeperPosition(positions: MatchPosition[]): MatchPosition | undefined {
  return (
    positions.find((p) => p.isGoalkeeper) ??
    positions.find((p) => p.isGoalkeeper === undefined && GOALKEEPER_NAME.test(p.name))
  );
}

export type ChoiceMode = "single" | "rankSome" | "rankAll";

export const CHOICE_MODES: ChoiceMode[] = ["single", "rankSome", "rankAll"];

export function parseMatchPositions(raw: string | null | undefined): MatchPosition[] {
  try {
    const parsed = JSON.parse(raw || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p) => p && typeof p.id === "string" && typeof p.name === "string")
      .map((p) => ({
        id: p.id,
        name: p.name,
        perTeam: Math.max(0, Math.floor(Number(p.perTeam) || 0)),
        ...(typeof p.isGoalkeeper === "boolean" ? { isGoalkeeper: p.isGoalkeeper } : {}),
      }));
  } catch {
    return [];
  }
}

export function parsePrefs(raw: string | null | undefined): string[] {
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function totalSlots(positions: MatchPosition[], teamCount: number): number {
  return positions.reduce((sum, p) => sum + p.perTeam, 0) * teamCount;
}

/**
 * Checks a player's ranked positions against the admin's choice mode.
 * Goalkeepers choose only the goalkeeper position; everyone else ranks the
 * remaining positions.
 * Returns an error message, or null when valid.
 */
export function validatePrefs(prefs: string[], positions: MatchPosition[], mode: ChoiceMode): string | null {
  const ids = new Set(positions.map((p) => p.id));
  if (prefs.some((id) => !ids.has(id))) return "Unknown position";
  if (new Set(prefs).size !== prefs.length) return "Duplicate position";
  if (prefs.length === 0) return "Choose at least one position";
  const goalkeeper = goalkeeperPosition(positions);
  if (goalkeeper && prefs.includes(goalkeeper.id)) {
    return prefs.length === 1 ? null : "Goalkeeper cannot be combined with other positions";
  }
  const outfieldCount = positions.length - (goalkeeper ? 1 : 0);
  if (mode === "single" && prefs.length !== 1) return "Choose exactly one position";
  if (mode === "rankAll" && prefs.length !== outfieldCount) return "Rank all positions";
  return null;
}

export interface SplitPlayer {
  id: string;
  prefs: string[];
}

export interface SplitResult {
  /** player id → assigned position id and team number (1-based) */
  assignments: Map<string, { positionId: string; teamNumber: number; byPreference: boolean }>;
  /** players who did not get a slot, in priority order */
  bench: string[];
  /** slots that stayed empty because there were not enough players */
  emptySlots: number;
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Splits players into teams.
 *
 * `players` must already be sorted by priority (earliest paid first).
 *
 * 1. Positions: at every position the higher-priority player wins, whatever
 *    rank that position has in their list. With one shared priority order this
 *    equals deferred acceptance, and is computed as: in priority order, each
 *    player takes their highest-ranked position that still has a slot.
 * 2. Every slot must be filled: players left without any of their choices take
 *    the remaining open slots, still in priority order. The goalkeeper position
 *    is only used once no other slot is open. Anyone beyond the total capacity
 *    goes to the bench.
 * 3. Teams: for each position, players are shuffled and dealt to the teams that
 *    still need that position, preferring the team with the fewest members.
 */
export function splitTeams(
  players: SplitPlayer[],
  positions: MatchPosition[],
  teamCount: number,
  random: () => number = Math.random
): SplitResult {
  const capacity = new Map(positions.map((p) => [p.id, p.perTeam * teamCount]));
  const byPosition = new Map<string, string[]>(positions.map((p) => [p.id, []]));
  const byPreference = new Set<string>();
  const unplaced: string[] = [];

  // Step 1: highest available choice, in priority order
  for (const player of players) {
    const pick = player.prefs.find((id) => (capacity.get(id) ?? 0) > 0);
    if (pick) {
      capacity.set(pick, capacity.get(pick)! - 1);
      byPosition.get(pick)!.push(player.id);
      byPreference.add(player.id);
    } else {
      unplaced.push(player.id);
    }
  }

  // Step 2: fill the remaining open slots, most open slots first, goalkeeper last
  const goalkeeperId = goalkeeperPosition(positions)?.id;
  const bench: string[] = [];
  for (const playerId of unplaced) {
    let best: string | null = null;
    for (const p of positions) {
      if (p.id === goalkeeperId) continue;
      const left = capacity.get(p.id) ?? 0;
      if (left > 0 && (best === null || left > capacity.get(best)!)) best = p.id;
    }
    if (best === null && goalkeeperId && capacity.get(goalkeeperId)! > 0) best = goalkeeperId;
    if (best) {
      capacity.set(best, capacity.get(best)! - 1);
      byPosition.get(best)!.push(playerId);
    } else {
      bench.push(playerId);
    }
  }

  // Step 3: deal each position's players into teams
  const teamSize = Array(teamCount).fill(0);
  const assignments: SplitResult["assignments"] = new Map();
  // Scarce positions (fewest players per team) first, so balancing has the most room later
  const order = [...positions].sort((a, b) => a.perTeam - b.perTeam);
  for (const pos of order) {
    const slotsLeft = Array(teamCount).fill(pos.perTeam);
    for (const playerId of shuffle(byPosition.get(pos.id)!, random)) {
      const open = shuffle(
        teamSize.map((_, i) => i).filter((i) => slotsLeft[i] > 0),
        random
      );
      const team = open.reduce((min, i) => (teamSize[i] < teamSize[min] ? i : min), open[0]);
      slotsLeft[team]--;
      teamSize[team]++;
      assignments.set(playerId, { positionId: pos.id, teamNumber: team + 1, byPreference: byPreference.has(playerId) });
    }
  }

  const emptySlots = [...capacity.values()].reduce((sum, n) => sum + n, 0);
  return { assignments, bench, emptySlots };
}
