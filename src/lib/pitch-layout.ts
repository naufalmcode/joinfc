// Where the players of a team stand on the pitch. Pure functions only, no
// "@/" imports, so the tests can load this file directly.
import { futsalTurns, roleOf } from "./formations.ts";
import { goalkeeperPosition, type MatchPosition } from "./team-split.ts";

export interface Spot {
  /** 0 = left, 1 = right */
  x: number;
  /** 0 = own goal, 1 = the other goal */
  y: number;
  label: string;
  /** Empty when nobody plays here. */
  name: string;
  captain: boolean;
  number?: number;
}

interface Member {
  name: string;
  assignedPosition: string | null;
  captain?: boolean;
  number?: number;
}

/** Lines from the own goal forward; shirt numbers follow them too. */
export const LINES: Record<string, number> = {
  kiper: 0, bek: 1, bekTengah: 1, bekSayap: 1, gelandangBertahan: 2,
  tengah: 3, gelandangTengah: 3, sayap: 3, gelandangSerang: 4, striker: 5,
  cb: 1, rb: 1, lb: 1, rwb: 2, lwb: 2, cdm: 2, cm: 3, rm: 3.5, lm: 3.5, cam: 4, rw: 4.5, lw: 4.5, cf: 4.6, st: 5,
};
/** Positions with a side of their own, and those shared between both sides. */
const LEFT = ["lb", "lwb", "lm", "lw"];
const RIGHT = ["rb", "rwb", "rm", "rw"];
const WIDE = ["bekSayap", "sayap", ...LEFT, ...RIGHT];
/** Full-backs stand between the centre-backs and the CDM, wing-backs between the CDM and the CM. */
const STAND: Record<string, number> = { ...LINES, rb: 1.5, lb: 1.5, rwb: 2.5, lwb: 2.5 };
/** LM and RM stand between CM and CAM, LW and RW between CAM and ST, whichever of those there are. */
const WINGS = [STAND.rm, STAND.rw];
const BACKS = [STAND.rb, STAND.rwb];
/** These get their height from the lines around them; the CF from CAM and ST. */
const BETWEEN = [...BACKS, ...WINGS, STAND.cf];
/** The mini soccer midfielder stands back, in the lower half of the centre circle. */
const MIDFIELD_Y = 0.43;

/** The layout of a formation the admin drew, or null when the positions have none that fits. */
function drawnLayout(positions: MatchPosition[], members: Member[], gameType: string | null): { spots: Spot[]; turns: string[] } | null {
  const rotates = (p: MatchPosition) => gameType === "futsal" && roleOf(p) === "pemain";
  // Changing a number per position afterwards falls back to the automatic places
  if (positions.length === 0 || positions.some((p) => p.spots?.length !== (rotates(p) ? Math.min(p.perTeam, 4) : p.perTeam))) return null;

  let turns: string[] = [];
  const spot = (x: number, y: number, label: string, member?: Member): Spot =>
    ({ x, y, label, name: member?.name ?? "", captain: member?.captain ?? false, number: member?.number });
  const spots = positions.flatMap((p) => {
    let here = members.filter((m) => m.assignedPosition === p.id);
    if (rotates(p)) {
      const { starters, turns: rest } = futsalTurns(here);
      here = starters;
      turns = rest.map(turnName);
    }
    const places = p.spots ?? [];
    // More players than places, after the positions were changed: stand them nearby
    return Array.from({ length: Math.max(places.length, here.length) }, (_, i) => {
      const [x, y] = places[i] ?? places[places.length - 1] ?? [0.5, 0.5];
      return spot(x, i < places.length ? y : Math.max(0.04, y - 0.09 * (i - places.length + 1)), p.name, here[i]);
    });
  });
  for (const m of members) if (!positions.some((p) => p.id === m.assignedPosition)) spots.push(spot(0.08, 0.5, "?", m));
  return { spots, turns };
}

const turnName = (m: Member) => (m.number ? `#${m.number} ` : "") + (m.captain ? `${m.name} (C)` : m.name);

/** `members` must be sorted by payment order, which decides the futsal turns. */
export function layoutTeam(positions: MatchPosition[], members: Member[], gameType: string | null): { spots: Spot[]; turns: string[] } {
  const drawn = drawnLayout(positions, members, gameType);
  if (drawn) return drawn;

  const goalkeeperId = goalkeeperPosition(positions)?.id;
  type Entry = { wide: boolean; label: string; member?: Member; side?: "left" | "right" };
  const lines = new Map<number, Entry[]>();
  const add = (line: number, wide: boolean, label: string, member?: Member, side?: Entry["side"]) =>
    lines.set(line, [...(lines.get(line) ?? []), { wide, label, member, side }]);

  const perTeam = (role: string) => positions.find((p) => roleOf(p) === role)?.perTeam ?? 0;
  function lineOf(role: string | undefined): number {
    if (role === "sayap" && gameType === "football") {
      // Wingers join the attacking midfield, the midfield (two strikers) or the attack
      if (perTeam("gelandangSerang") > 0) return LINES.gelandangSerang;
      return perTeam("striker") > 1 ? LINES.gelandangTengah : LINES.striker;
    }
    return STAND[role ?? ""] ?? 3.4;
  }

  let turns: string[] = [];
  for (const p of positions) {
    const here = members.filter((m) => m.assignedPosition === p.id);
    if (p.id === goalkeeperId) {
      for (let i = 0; i < Math.max(p.perTeam, here.length); i++) add(LINES.kiper, false, p.name, here[i]);
    } else if (gameType === "futsal" && roleOf(p) === "pemain") {
      const { starters, turns: rest } = futsalTurns(here);
      turns = rest.map(turnName);
      // Diamond: one behind, two wide, one in front
      [[1, false], [3, true], [3, true], [5, false]].forEach(([line, wide], i) => add(line as number, wide as boolean, p.name, starters[i]));
    } else {
      const role = roleOf(p);
      for (let i = 0; i < Math.max(p.perTeam, here.length); i++) {
        const side = LEFT.includes(role ?? "") ? "left" : RIGHT.includes(role ?? "") ? "right" : undefined;
        add(lineOf(role), WIDE.includes(role ?? ""), p.name, here[i], side);
      }
    }
  }
  // Positions that were removed after the teams were made
  for (const m of members) if (!positions.some((p) => p.id === m.assignedPosition)) add(3.4, false, "?", m);

  // With a CDM behind them the midfielders move up, or there is no room for both
  const midfield = new Set(gameType === "football" || lines.has(STAND.cdm) ? [] : positions.filter((p) => ["tengah", "cm"].includes(roleOf(p) ?? "")).map((p) => p.name));
  // Full-backs and a CF keep the line of the CB and the ST free, even when nobody plays there
  const has = (...some: number[]) => some.some((l) => lines.has(l));
  const outfield = [...new Set([...[...lines.keys()].filter((l) => l > 0 && !BETWEEN.includes(l)), ...(has(...BACKS) ? [STAND.cb] : []), ...(has(STAND.cf) ? [STAND.st] : [])])].sort((a, b) => a - b);
  // Evenly spread, except for the mini soccer midfield
  const heights = outfield.map((line, i) => ({
    line, y: lines.get(line)?.some((p) => midfield.has(p.label)) ? MIDFIELD_Y : outfield.length === 1 ? 0.5 : 0.28 + (i / (outfield.length - 1)) * 0.6,
  }));
  function heightOf(line: number): number {
    if (line === 0) return 0.08;
    const exact = heights.find((h) => h.line === line);
    if (exact) return exact.y;
    const below = heights.findLast((h) => h.line < line) ?? { line: 1, y: 0.28 };
    const above = heights.find((h) => h.line > line) ?? { line: 5, y: 0.88 };
    return below.y + ((line - below.line) / (above.line - below.line)) * (above.y - below.y);
  }
  const spots = [...lines].flatMap(([line, players]) => {
    const y = heightOf(line);
    // Wide players on the outside, the others between them
    const wide = players.filter((p) => p.wide);
    const either = wide.filter((p) => !p.side);
    const half = either.slice(0, Math.ceil(either.length / 2));
    const row = [
      ...wide.filter((p) => p.side === "left"), ...half,
      ...players.filter((p) => !p.wide),
      ...either.slice(half.length), ...wide.filter((p) => p.side === "right"),
    ];
    const margin = row.length === 2 ? (wide.length === 2 ? 0.12 : 0.32) : row.length === 3 ? (wide.length === 0 && (has(...WINGS) || BACKS.some((l) => lines.has(l) && Math.abs(l - line) < 1)) ? 0.3 : 0.2) : 0.13;
    return row.map((p, i) => ({
      x: row.length === 1 ? (p.side === "left" ? 0.12 : p.side === "right" ? 0.88 : 0.5) : margin + (i / (row.length - 1)) * (1 - 2 * margin),
      y: midfield.has(p.label) ? MIDFIELD_Y : y,
      label: p.label,
      name: p.member?.name ?? "",
      captain: p.member?.captain ?? false,
      number: p.member?.number,
    }));
  });
  return { spots, turns };
}
