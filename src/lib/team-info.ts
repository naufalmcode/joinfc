// Names, colours and captains of the teams of an event. Pure functions
// only, no "@/" imports, so the tests can load this file directly.
import { isShirtNumber } from "./shirt-numbers.ts";

export interface TeamInfo {
  /** Empty until the admin names the team. */
  name: string;
  /** #rrggbb */
  color: string;
  /** Registration id; may point to someone who has left the team since. */
  captain: string | null;
  /** Shirt numbers the admin chose, by registration id. */
  numbers?: Record<string, number>;
}

export const TEAM_NAME_MAX = 24;

const COLORS = ["#dc2626", "#2563eb", "#facc15", "#ffffff", "#111827", "#f97316", "#9333ea", "#16a34a", "#ec4899", "#06b6d4"];

function toNumbers(value: unknown): Record<string, number> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const used = new Set<number>();
  const kept = Object.entries(value).slice(0, 60).filter((entry): entry is [string, number] => {
    const [id, n] = entry;
    if (id.length > 50 || !isShirtNumber(n) || used.has(n)) return false;
    used.add(n);
    return true;
  });
  return kept.length > 0 ? Object.fromEntries(kept) : undefined;
}

function toTeamInfo(value: unknown, index: number): TeamInfo {
  const { name, color, captain, numbers } = (value ?? {}) as { name?: unknown; color?: unknown; captain?: unknown; numbers?: unknown };
  const own = toNumbers(numbers);
  return {
    name: typeof name === "string" ? name.trim().slice(0, TEAM_NAME_MAX) : "",
    color: typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : COLORS[index % COLORS.length],
    captain: typeof captain === "string" && captain !== "" && captain.length <= 50 ? captain : null,
    ...(own && { numbers: own }),
  };
}

/** One entry per team, with defaults for whatever is not set. */
export function parseTeamInfo(raw: string | null | undefined, teamCount: number): TeamInfo[] {
  let saved: unknown = null;
  try {
    saved = JSON.parse(raw || "[]");
  } catch { /* use the defaults */ }
  const list = Array.isArray(saved) ? saved : [];
  return Array.from({ length: teamCount }, (_, i) => toTeamInfo(list[i], i));
}

/** The cleaned JSON for the database, or null when it is not a list. */
export function serializeTeamInfo(value: unknown): string | null {
  return Array.isArray(value) ? JSON.stringify(value.slice(0, 100).map(toTeamInfo)) : null;
}

/** The team info with a random captain for every team, with the ones given, or with none. */
export function drawCaptains(
  raw: string | null,
  teamCount: number,
  members: { id: string; teamNumber: number }[],
  random: () => number = Math.random,
  wanted: boolean | string[] = true
): string {
  return JSON.stringify(
    parseTeamInfo(raw, teamCount).map((team, i) => {
      const own = members.filter((m) => m.teamNumber === i + 1);
      if (Array.isArray(wanted)) return { ...team, captain: wanted[i] || null };
      return { ...team, captain: wanted ? own[Math.floor(random() * own.length)]?.id ?? null : null };
    })
  );
}

/** Dark or white, whichever is readable on the colour. */
export function textOn(color: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? "#111827" : "#ffffff";
}
