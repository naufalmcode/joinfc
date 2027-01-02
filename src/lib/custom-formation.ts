// Formations the admin draws on the pitch. Pure functions only, no "@/"
// imports, so the tests can load this file directly.
import { isGameType, newPositionId, positionIdFor, roleOf, ROLES, type GameType } from "./formations.ts";
import { layoutTeam } from "./pitch-layout.ts";
import type { MatchPosition } from "./team-split.ts";

/** One player of a formation. x: 0 = left, 1 = right. y: 0 = own goal, 1 = the other goal. */
export interface Slot {
  x: number;
  y: number;
  /** Missing for a position the admin made up. */
  role?: string;
  name: string;
}

export const FORMATION_NAME_MAX = 30;
export const POSITION_NAME_MAX = 20;
/** Players per team, goalkeeper included. */
export const PLAYER_RANGE: Record<GameType, [number, number]> = { futsal: [5, 5], miniSoccer: [7, 9], football: [11, 11] };
/** Where the four outfield players of a futsal team stand, the default first. */
export const FUTSAL_FORMATIONS: { id: string; slots: Slot[] }[] = ([
  ["1-2-1", [[0.5, 0.28], [0.12, 0.58], [0.88, 0.58], [0.5, 0.88]]],
  ["2-2", [[0.3, 0.32], [0.7, 0.32], [0.3, 0.74], [0.7, 0.74]]],
  ["3-1", [[0.5, 0.28], [0.18, 0.36], [0.82, 0.36], [0.5, 0.82]]],
  ["4-0", [[0.38, 0.36], [0.62, 0.36], [0.14, 0.48], [0.86, 0.48]]],
] as [string, [number, number][]][]).map(([id, places]) => ({
  id,
  slots: [{ role: "kiper", name: "GK", x: 0.5, y: 0.08 }, ...places.map(([x, y]) => ({ role: "pemain", name: "Pemain", x, y }))],
}));
export const KEEPER_BOX = { left: 0.24, right: 0.76, from: 0.03, to: 0.17 };
export const FIELD_BOX = { left: 0.05, right: 0.95, from: 0.04, to: 0.96 };

export function parseSlots(raw: unknown): Slot[] {
  let list = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list.slice(0, 20).flatMap((s): Slot[] => {
    if (!s || typeof s.x !== "number" || typeof s.y !== "number" || typeof s.name !== "string") return [];
    return [{ x: s.x, y: s.y, ...(typeof s.role === "string" && s.role ? { role: s.role } : {}), name: s.name.trim() }];
  });
}

/** Too close to be told apart on the pictures. */
export const tooClose = (a: Slot, b: Slot) => Math.abs(a.x - b.x) < 0.13 && Math.abs(a.y - b.y) < 0.09;

const within = (s: Slot, box: typeof FIELD_BOX) => s.x >= box.left && s.x <= box.right && s.y >= box.from && s.y <= box.to;

export type FormationError = "formationName" | "formationSize" | "formationKeeper" | "formationOutside" | "formationRole" | "formationOverlap";

/** Null when the formation may be saved; `at` names the players that are too close. */
export function checkFormation(name: string, gameType: string, slots: Slot[]): { error: FormationError; at?: [number, number] } | null {
  const title = name.trim();
  if (!title || title.length > FORMATION_NAME_MAX) return { error: "formationName" };
  if (!isGameType(gameType)) return { error: "formationRole" };
  const [min, max] = PLAYER_RANGE[gameType];
  if (slots.length < min || slots.length > max) return { error: "formationSize" };
  const keepers = slots.filter((s) => s.role === "kiper");
  if (keepers.length !== 1 || !within(keepers[0], KEEPER_BOX)) return { error: "formationKeeper" };
  if (slots.some((s) => !within(s, FIELD_BOX))) return { error: "formationOutside" };
  const roles = ROLES[gameType].map((r) => r.role);
  // Futsal rotates, so it has no positions of its own
  const named = (s: Slot) => gameType !== "futsal" && s.name.length > 0 && s.name.length <= POSITION_NAME_MAX;
  if (slots.some((s) => (s.role ? !roles.includes(s.role) : !named(s)))) return { error: "formationRole" };
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) if (tooClose(slots[i], slots[j])) return { error: "formationOverlap", at: [i, j] };
  }
  return null;
}

/** The slots of a position share a key. */
const keyOf = (role: string | undefined, name: string) => role ?? `:${name.trim().toLowerCase()}`;

/** Places one position takes; in futsal only four of the outfield players are on the court. */
const placesOf = (gameType: string | null, p: MatchPosition) => (gameType === "futsal" && roleOf(p) === "pemain" ? Math.min(p.perTeam, 4) : p.perTeam);

/**
 * Positions for an event, with a copy of the places. Ids already in use are
 * kept, because registrations refer to them.
 */
export function positionsFromSlots(gameType: GameType, slots: Slot[], current: MatchPosition[], original: MatchPosition[] = []): MatchPosition[] {
  const known = ROLES[gameType].map((r) => r.role);
  const groups = new Map<string, Slot[]>();
  for (const s of slots) groups.set(keyOf(s.role, s.name), [...(groups.get(keyOf(s.role, s.name)) ?? []), s]);
  const order = (s: Slot) => (s.role ? known.indexOf(s.role) : known.length);
  const used = [...original, ...current].map((p) => p.id);

  return [...groups.values()].sort((a, b) => order(a[0]) - order(b[0])).map((group): MatchPosition => {
    const { role, name } = group[0];
    const spots = group.map((s): [number, number] => [s.x, s.y]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    const same = (p: MatchPosition) => !p.role && keyOf(undefined, p.name) === keyOf(undefined, name);
    const id = role ? positionIdFor(role, current, original) : (original.find(same) ?? current.find(same))?.id ?? newPositionId(undefined, used);
    // A futsal team has reserves who rotate in, so its size stays
    const squad = gameType === "futsal" && role === "pemain" ? current.find((p) => roleOf(p) === "pemain")?.perTeam ?? 0 : 0;
    return {
      id,
      ...(role ? { role } : {}),
      name: ROLES[gameType].find((r) => r.role === role)?.name ?? name,
      perTeam: Math.max(group.length, squad),
      isGoalkeeper: role === "kiper",
      spots,
    };
  });
}

const signature = (items: { key: string; x: number; y: number }[]) => items.map((i) => `${i.key}@${i.x},${i.y}`).sort().join("|");

/** Whether an event's positions are this formation. */
export function sameFormation(gameType: GameType, positions: MatchPosition[], slots: Slot[]): boolean {
  if (positions.some((p) => p.spots?.length !== placesOf(gameType, p))) return false;
  return (
    signature(positions.flatMap((p) => (p.spots ?? []).map(([x, y]) => ({ key: keyOf(p.role, p.name), x, y })))) ===
    signature(slots.map((s) => ({ key: keyOf(s.role, s.name), x: s.x, y: s.y })))
  );
}

/** The places as the pitch shows them now, to copy a formation from. */
export function slotsFromPositions(positions: MatchPosition[], gameType: GameType): Slot[] {
  // A player per place, named after its position, to find it among the spots
  const members = positions.flatMap((p) => Array.from({ length: placesOf(gameType, p) }, () => ({ name: p.id, assignedPosition: p.id })));
  const round = (n: number) => Math.round(n * 100) / 100;
  return layoutTeam(positions, members, gameType).spots.filter((s) => s.name).map((s) => {
    const p = positions.find((q) => q.id === s.name)!;
    const role = roleOf(p);
    return { x: round(s.x), y: round(s.y), ...(role ? { role } : {}), name: p.name };
  });
}

