// Game types, their positions and formations. Pure functions only, no "@/"
// imports, so the tests can load this file directly.
import { goalkeeperPosition, type MatchPosition } from "./team-split.ts";

export type GameType = "futsal" | "miniSoccer" | "football";
export const GAME_TYPES: GameType[] = ["futsal", "miniSoccer", "football"];

export function isGameType(value: unknown): value is GameType {
  return GAME_TYPES.includes(value as GameType);
}

const GOALKEEPER = { role: "kiper", name: "GK" };
const OUTFIELD = ["CB", "RB", "LB", "RWB", "LWB", "CDM", "CM", "CAM", "RM", "LM", "RW", "LW", "CF", "ST"]
  .map((name) => ({ role: name.toLowerCase(), name }));

export const ROLES: Record<GameType, { role: string; name: string }[]> = {
  futsal: [GOALKEEPER, { role: "pemain", name: "Pemain" }],
  miniSoccer: [GOALKEEPER, ...OUTFIELD],
  football: [GOALKEEPER, ...OUTFIELD],
};

/** Names used before the position codes; events made then still have them. */
export const LEGACY_ROLES: { role: string; name: string }[] = [
  { role: "kiper", name: "Kiper" },
  { role: "bek", name: "Bek" },
  { role: "tengah", name: "Tengah" },
  { role: "sayap", name: "Sayap" },
  { role: "striker", name: "Striker" },
  { role: "bekTengah", name: "Bek Tengah" },
  { role: "bekSayap", name: "Bek Sayap" },
  { role: "gelandangBertahan", name: "Gelandang Bertahan" },
  { role: "gelandangTengah", name: "Gelandang Tengah" },
  { role: "gelandangSerang", name: "Gelandang Serang" },
];

/** Players per team by role. */
export const FORMATIONS: Record<"miniSoccer" | "football", { id: string; counts: Record<string, number> }[]> = {
  miniSoccer: [
    // Seven players, the goalkeeper included; the first of each size is its default
    { id: "2-3-1", counts: { kiper: 1, cb: 2, cm: 1, rm: 1, lm: 1, st: 1 } },
    { id: "3-2-1", counts: { kiper: 1, cb: 1, rb: 1, lb: 1, cm: 2, st: 1 } },
    { id: "2-1-2-1", counts: { kiper: 1, cb: 2, cdm: 1, rm: 1, lm: 1, st: 1 } },
    { id: "3-1-2", counts: { kiper: 1, cb: 1, rb: 1, lb: 1, cm: 1, st: 2 } },
    { id: "2-2-2", counts: { kiper: 1, cb: 2, cm: 2, st: 2 } },
    // Eight
    { id: "3-3-1", counts: { kiper: 1, cb: 1, rb: 1, lb: 1, cm: 1, rm: 1, lm: 1, st: 1 } },
    { id: "2-4-1", counts: { kiper: 1, cb: 2, cm: 2, rm: 1, lm: 1, st: 1 } },
    { id: "3-2-2", counts: { kiper: 1, cb: 1, rb: 1, lb: 1, cm: 2, st: 2 } },
    { id: "2-3-2", counts: { kiper: 1, cb: 2, cm: 1, rm: 1, lm: 1, st: 2 } },
    { id: "3-1-2-1", counts: { kiper: 1, cb: 1, rb: 1, lb: 1, cdm: 1, rm: 1, lm: 1, st: 1 } },
    // Nine
    { id: "3-4-1", counts: { kiper: 1, cb: 1, rb: 1, lb: 1, cm: 2, rm: 1, lm: 1, st: 1 } },
    { id: "3-3-2", counts: { kiper: 1, cb: 1, rb: 1, lb: 1, cm: 1, rm: 1, lm: 1, st: 2 } },
    { id: "3-2-3", counts: { kiper: 1, cb: 1, rb: 1, lb: 1, cm: 2, rw: 1, lw: 1, st: 1 } },
    { id: "4-3-1", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cm: 1, rm: 1, lm: 1, st: 1 } },
    { id: "3-1-3-1", counts: { kiper: 1, cb: 1, rb: 1, lb: 1, cdm: 1, cam: 1, rm: 1, lm: 1, st: 1 } },
  ],
  // The 29 formations of EA Sports FC 27
  football: [
    { id: "4-4-2", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cm: 2, rm: 1, lm: 1, st: 2 } },
    { id: "4-4-2 (Holding)", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cdm: 2, rm: 1, lm: 1, st: 2 } },
    { id: "4-4-1-1", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cm: 2, cam: 1, rm: 1, lm: 1, st: 1 } },
    { id: "4-3-3", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cm: 3, rw: 1, lw: 1, st: 1 } },
    { id: "4-3-3 (Holding)", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cdm: 1, cm: 2, rw: 1, lw: 1, st: 1 } },
    { id: "4-3-3 (Defend)", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cdm: 2, cm: 1, rw: 1, lw: 1, st: 1 } },
    { id: "4-3-3 (Attack)", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cm: 2, cam: 1, rw: 1, lw: 1, st: 1 } },
    { id: "4-2-3-1 (Wide)", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cdm: 2, cam: 1, rm: 1, lm: 1, st: 1 } },
    { id: "4-2-3-1 (Narrow)", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cdm: 2, cam: 3, st: 1 } },
    { id: "4-2-1-3", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cdm: 2, cam: 1, rw: 1, lw: 1, st: 1 } },
    { id: "4-2-2-2", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cdm: 2, cam: 2, st: 2 } },
    { id: "4-2-4", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cm: 2, rw: 1, lw: 1, st: 2 } },
    { id: "4-1-2-1-2 (Wide)", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cdm: 1, cam: 1, rm: 1, lm: 1, st: 2 } },
    { id: "4-1-2-1-2 (Narrow)", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cdm: 1, cm: 2, cam: 1, st: 2 } },
    { id: "4-1-3-2", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cdm: 1, cm: 1, rm: 1, lm: 1, st: 2 } },
    { id: "4-1-4-1", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cdm: 1, cm: 2, rm: 1, lm: 1, st: 1 } },
    { id: "4-3-1-2", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cm: 3, cam: 1, st: 2 } },
    { id: "4-3-2-1", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cm: 3, cam: 2, st: 1 } },
    { id: "4-5-1", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cm: 3, rm: 1, lm: 1, st: 1 } },
    { id: "4-5-1 (Attack)", counts: { kiper: 1, cb: 2, rb: 1, lb: 1, cm: 1, cam: 2, rm: 1, lm: 1, st: 1 } },
    { id: "3-1-4-2", counts: { kiper: 1, cb: 3, cdm: 1, cm: 2, rm: 1, lm: 1, st: 2 } },
    { id: "3-4-1-2", counts: { kiper: 1, cb: 3, cm: 2, cam: 1, rm: 1, lm: 1, st: 2 } },
    { id: "3-4-2-1", counts: { kiper: 1, cb: 3, cm: 2, cam: 2, rm: 1, lm: 1, st: 1 } },
    { id: "3-4-3", counts: { kiper: 1, cb: 3, cm: 2, rm: 1, lm: 1, rw: 1, lw: 1, st: 1 } },
    { id: "3-5-2", counts: { kiper: 1, cb: 3, cdm: 2, cam: 1, rm: 1, lm: 1, st: 2 } },
    { id: "5-2-1-2", counts: { kiper: 1, cb: 3, rb: 1, lb: 1, cm: 2, cam: 1, st: 2 } },
    { id: "5-2-3", counts: { kiper: 1, cb: 3, rb: 1, lb: 1, cm: 2, rw: 1, lw: 1, st: 1 } },
    { id: "5-3-2", counts: { kiper: 1, cb: 3, rb: 1, lb: 1, cdm: 1, cm: 2, st: 2 } },
    { id: "5-4-1", counts: { kiper: 1, cb: 3, rb: 1, lb: 1, cm: 2, rm: 1, lm: 1, st: 1 } },
    // Ours: a back three with wing-backs
    { id: "3-5-2 (Wing Back)", counts: { kiper: 1, cb: 3, rwb: 1, lwb: 1, cdm: 1, cm: 2, st: 2 } },
  ],
};

export const FUTSAL_ON_FIELD = 5;
/** Players per team on the pitch, goalkeeper included; the first is the default. */
export const TEAM_SIZES: Record<GameType, number[]> = { futsal: [FUTSAL_ON_FIELD], miniSoccer: [7, 8, 9], football: [11] };
export const sizeOf = (counts: Record<string, number>) => Object.values(counts).reduce((a, b) => a + b, 0);

const ROLE_BY_NAME = new Map(
  [...LEGACY_ROLES, ...Object.values(ROLES).flat()].map(({ role, name }) => [name.toLowerCase(), role])
);

/** The known role of a position. Events from before game types are matched by name. */
export function roleOf(position: MatchPosition): string | undefined {
  return position.role ?? ROLE_BY_NAME.get(position.name.trim().toLowerCase());
}

/** A position id that is still free: the role itself, or a random one. */
export function newPositionId(role: string | undefined, used: string[]): string {
  if (role && !used.includes(role)) return role;
  return "p" + Math.random().toString(36).slice(2, 9);
}

/** The id that a role has in these positions, if it has one. */
function idOfRole(role: string, positions: MatchPosition[]): string | undefined {
  const goalkeeper = goalkeeperPosition(positions);
  if (role === "kiper") return goalkeeper?.id;
  return positions.find((p) => p.id !== goalkeeper?.id && roleOf(p) === role)?.id;
}

/**
 * The id for a role. Registrations refer to these ids, so the id from the
 * saved event (`original`) comes first, then the one in the form (`current`).
 */
export function positionIdFor(role: string, current: MatchPosition[], original: MatchPosition[] = []): string {
  return (
    idOfRole(role, original) ??
    idOfRole(role, current) ??
    newPositionId(role, [...original, ...current].map((p) => p.id))
  );
}

/** The positions of a formation. For futsal `formation` is the team size; for mini soccer a size gives its default. */
export function buildPositions(type: GameType, formation: string, current: MatchPosition[], original: MatchPosition[] = []): MatchPosition[] {
  const counts = type === "futsal"
    ? { kiper: 1, pemain: Math.max(FUTSAL_ON_FIELD, Math.floor(Number(formation) || 0)) - 1 }
    : (FORMATIONS[type].find((f) => f.id === formation) ?? FORMATIONS[type].find((f) => String(sizeOf(f.counts)) === formation) ?? FORMATIONS[type][0]).counts;
  return ROLES[type]
    .filter(({ role }) => role in counts)
    .map(({ role, name }) => ({
      id: positionIdFor(role, current, original),
      role,
      name,
      perTeam: (counts as Record<string, number>)[role],
      isGoalkeeper: role === "kiper",
    }));
}

/** The formation these positions are, or undefined when the admin changed them. */
export function matchFormation(type: GameType, positions: MatchPosition[]): string | undefined {
  const size = String(positions.reduce((sum, p) => sum + p.perTeam, 0));
  const ids = type === "futsal" ? [size] : FORMATIONS[type].map((f) => f.id);
  return ids.find((id) => {
    const wanted = buildPositions(type, id, []);
    return wanted.length === positions.length && wanted.every((w) => positions.some((p) => p.role === w.role && p.perTeam === w.perTeam));
  });
}

/** Team-split priority: paid first by paid time, then unpaid by registration time. */
export function paidOrder<T extends { id: string; paymentStatus: string; paidAt: Date | string | null; createdAt: Date | string }>(regs: T[]): T[] {
  const time = (d: Date | string | null) => (d ? new Date(d).getTime() : Infinity);
  return [...regs].sort((a, b) => {
    const aPaid = a.paymentStatus === "paid" ? 0 : 1;
    const bPaid = b.paymentStatus === "paid" ? 0 : 1;
    if (aPaid !== bPaid) return aPaid - bPaid;
    if (aPaid === 0 && time(a.paidAt) !== time(b.paidAt)) return time(a.paidAt) - time(b.paidAt);
    if (time(a.createdAt) !== time(b.createdAt)) return time(a.createdAt) - time(b.createdAt);
    return a.id.localeCompare(b.id);
  });
}

/** Futsal: the first four outfield players start, the others come on one by one. */
export function futsalTurns<T>(outfieldInPaidOrder: T[]): { starters: T[]; turns: T[] } {
  const starters = FUTSAL_ON_FIELD - 1;
  return { starters: outfieldInPaidOrder.slice(0, starters), turns: outfieldInPaidOrder.slice(starters) };
}
