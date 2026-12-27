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
}

interface Member {
  name: string;
  assignedPosition: string | null;
}

/** Lines from the own goal forward; only their order matters. */
const LINES: Record<string, number> = {
  kiper: 0, bek: 1, bekTengah: 1, bekSayap: 1, gelandangBertahan: 2,
  tengah: 3, gelandangTengah: 3, gelandangSerang: 4, sayap: 4, striker: 5,
};
const WIDE = ["bekSayap", "sayap"];

/** `members` must be sorted by payment order, which decides the futsal turns. */
export function layoutTeam(positions: MatchPosition[], members: Member[], gameType: string | null): { spots: Spot[]; turns: string[] } {
  const goalkeeperId = goalkeeperPosition(positions)?.id;
  const lines = new Map<number, { wide: boolean; label: string; name: string }[]>();
  const add = (line: number, wide: boolean, label: string, name: string) =>
    lines.set(line, [...(lines.get(line) ?? []), { wide, label, name }]);

  const perTeam = (role: string) => positions.find((p) => roleOf(p) === role)?.perTeam ?? 0;
  function lineOf(role: string | undefined): number {
    if (role === "sayap" && gameType === "football") {
      // Wingers join the attacking midfield, the midfield (two strikers) or the attack
      if (perTeam("gelandangSerang") > 0) return LINES.gelandangSerang;
      return perTeam("striker") > 1 ? LINES.gelandangTengah : LINES.striker;
    }
    return LINES[role ?? ""] ?? 3.5;
  }

  let turns: string[] = [];
  for (const p of positions) {
    const names = members.filter((m) => m.assignedPosition === p.id).map((m) => m.name);
    if (p.id === goalkeeperId) {
      for (let i = 0; i < Math.max(p.perTeam, names.length); i++) add(LINES.kiper, false, p.name, names[i] ?? "");
    } else if (gameType === "futsal" && roleOf(p) === "pemain") {
      const { starters, turns: rest } = futsalTurns(names);
      turns = rest;
      // Diamond: one behind, two wide, one in front
      [[1, false], [3, true], [3, true], [5, false]].forEach(([line, wide], i) => add(line as number, wide as boolean, p.name, starters[i] ?? ""));
    } else {
      const role = roleOf(p);
      for (let i = 0; i < Math.max(p.perTeam, names.length); i++) add(lineOf(role), WIDE.includes(role ?? ""), p.name, names[i] ?? "");
    }
  }
  // Positions that were removed after the teams were made
  for (const m of members) if (!positions.some((p) => p.id === m.assignedPosition)) add(3.5, false, "?", m.name);

  const outfield = [...lines.keys()].filter((l) => l > 0).sort((a, b) => a - b);
  const spots = [...lines].flatMap(([line, players]) => {
    const index = outfield.indexOf(line);
    const y = line === 0 ? 0.08 : outfield.length === 1 ? 0.5 : 0.28 + (index / (outfield.length - 1)) * 0.6;
    // Wide players on the outside, the others between them
    const wide = players.filter((p) => p.wide);
    const left = wide.slice(0, Math.ceil(wide.length / 2));
    const row = [...left, ...players.filter((p) => !p.wide), ...wide.slice(left.length)];
    const margin = row.length === 2 ? (wide.length === 2 ? 0.17 : 0.32) : row.length === 3 ? 0.2 : 0.13;
    return row.map((p, i) => ({
      x: row.length === 1 ? 0.5 : margin + (i / (row.length - 1)) * (1 - 2 * margin),
      y,
      label: p.label,
      name: p.name,
    }));
  });
  return { spots, turns };
}
