// Game types, their positions and formations. Pure functions only, no "@/"
// imports, so the tests can load this file directly.
import { goalkeeperPosition, type MatchPosition } from "./team-split.ts";

export type GameType = "futsal" | "miniSoccer" | "football";
export const GAME_TYPES: GameType[] = ["futsal", "miniSoccer", "football"];

export function isGameType(value: unknown): value is GameType {
  return GAME_TYPES.includes(value as GameType);
}

export const ROLES: Record<GameType, { role: string; name: string }[]> = {
  futsal: [
    { role: "kiper", name: "Kiper" },
    { role: "pemain", name: "Pemain" },
  ],
  miniSoccer: [
    { role: "kiper", name: "Kiper" },
    { role: "bek", name: "Bek" },
    { role: "tengah", name: "Tengah" },
    { role: "sayap", name: "Sayap" },
    { role: "striker", name: "Striker" },
  ],
  football: [
    { role: "kiper", name: "Kiper" },
    { role: "bekTengah", name: "Bek Tengah" },
    { role: "bekSayap", name: "Bek Sayap" },
    { role: "gelandangBertahan", name: "Gelandang Bertahan" },
    { role: "gelandangTengah", name: "Gelandang Tengah" },
    { role: "gelandangSerang", name: "Gelandang Serang" },
    { role: "sayap", name: "Sayap" },
    { role: "striker", name: "Striker" },
  ],
};

/** Players per team by role. */
export const FORMATIONS: Record<"miniSoccer" | "football", { id: string; counts: Record<string, number> }[]> = {
  miniSoccer: [
    { id: "7", counts: { kiper: 1, bek: 2, tengah: 1, sayap: 2, striker: 1 } },
    { id: "8", counts: { kiper: 1, bek: 3, tengah: 1, sayap: 2, striker: 1 } },
    { id: "9", counts: { kiper: 1, bek: 3, tengah: 2, sayap: 2, striker: 1 } },
  ],
  football: [
    { id: "4-4-2", counts: { kiper: 1, bekTengah: 2, bekSayap: 2, gelandangTengah: 2, sayap: 2, striker: 2 } },
    { id: "4-3-3", counts: { kiper: 1, bekTengah: 2, bekSayap: 2, gelandangTengah: 3, sayap: 2, striker: 1 } },
    { id: "4-2-3-1", counts: { kiper: 1, bekTengah: 2, bekSayap: 2, gelandangBertahan: 2, gelandangSerang: 1, sayap: 2, striker: 1 } },
    { id: "3-5-2", counts: { kiper: 1, bekTengah: 3, gelandangBertahan: 1, gelandangTengah: 2, sayap: 2, striker: 2 } },
  ],
};

export const FUTSAL_ON_FIELD = 5;

const ROLE_BY_NAME = new Map(
  Object.values(ROLES).flat().map(({ role, name }) => [name.toLowerCase(), role])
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

/** The positions of a formation. For futsal `formation` is the team size. */
export function buildPositions(type: GameType, formation: string, current: MatchPosition[], original: MatchPosition[] = []): MatchPosition[] {
  const counts = type === "futsal"
    ? { kiper: 1, pemain: Math.max(FUTSAL_ON_FIELD, Math.floor(Number(formation) || 0)) - 1 }
    : (FORMATIONS[type].find((f) => f.id === formation) ?? FORMATIONS[type][0]).counts;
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
