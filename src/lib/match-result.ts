// Opponent, score and scorers of an event, all optional. Pure functions only,
// no "@/" imports, so the tests can load this file directly.

export interface Scorer { name: string; goals: number | null }
export interface MatchResult { home: number | null; away: number | null; scorers: Scorer[] }

/** Trimmed text of at most 60 characters, or null when there is none. */
export function cleanShortText(value: unknown): string | null {
  return (typeof value === "string" && value.trim().slice(0, 60)) || null;
}

const count = (value: unknown) => (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 99 ? value : null);

function toResult(value: unknown): MatchResult | null {
  const { home, away, scorers } = (value ?? {}) as { home?: unknown; away?: unknown; scorers?: unknown };
  const list = (Array.isArray(scorers) ? scorers : []).slice(0, 40).flatMap((s): Scorer[] => {
    const name = cleanShortText(s?.name);
    return name ? [{ name, goals: count(s.goals) }] : [];
  });
  const result = { home: count(home), away: count(away), scorers: list };
  return result.home === null && result.away === null && list.length === 0 ? null : result;
}

/** The cleaned JSON for the database, or null when nothing was filled in. */
export function serializeResult(value: unknown): string | null {
  const result = toResult(value);
  return result && JSON.stringify(result);
}

export function parseResult(raw: string | null | undefined): MatchResult | null {
  try {
    return toResult(JSON.parse(raw || "null"));
  } catch {
    return null;
  }
}

/**
 * Whose score is whose: us against the opponent, or the first two teams of an
 * internal match. Against an opponent every team of ours is Join FC; `bring`
 * says how many there are, where that should be shown.
 */
export function sideNames(opponent: string | null, teams: { name: string }[], teamLabel: string, bring = 1): [string, string] {
  if (opponent) return [bring > 1 ? `Join FC (${bring} ${teamLabel})` : "Join FC", opponent];
  return [teams[0]?.name || `${teamLabel} 1`, teams[1]?.name || `${teamLabel} 2`];
}
