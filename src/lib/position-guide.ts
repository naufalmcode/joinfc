// Areas and movements for the animated position guide. Pure functions only, no
// "@/" imports, so the tests can load this file directly.
import { roleOf } from "./formations.ts";
import { layoutTeam } from "./pitch-layout.ts";
import { hasRoleText, SCENES, type SceneKey } from "./position-guide-text.ts";
import { goalkeeperPosition, type MatchPosition } from "./team-split.ts";

export { guideText, SCENES, type SceneKey } from "./position-guide-text.ts";

/** x: 0 = left, 1 = right. y: 0 = own goal, 1 = the other goal. */
export type Point = [number, number];
export interface Zone { left: number; right: number; from: number; to: number }
export interface Scene {
  key: SceneKey;
  zone: "normal" | "danger" | "safe";
  me: Point;
  mates: Point[];
  foes: Point[];
  ball: Point;
}
export interface Guide {
  role: string;
  /** The own area first, then those of others in the same position. */
  zones: Zone[];
  scenes: Scene[];
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const inside = ([x, y]: Point, z: Zone) => x >= z.left && x <= z.right && y >= z.from && y <= z.to;
const keepIn = ([x, y]: Point, z: Zone): Point => [clamp(x, z.left + 0.03, z.right - 0.03), clamp(y, z.from + 0.03, z.to - 0.03)];

/** How far each role may go up and down the pitch. */
const REACH: Record<string, [number, number]> = {
  kiper: [0, 0.17], bek: [0.12, 0.5], bekTengah: [0.12, 0.5], bekSayap: [0.12, 0.5],
  gelandangBertahan: [0.25, 0.6], tengah: [0.3, 0.75], gelandangTengah: [0.3, 0.75],
  gelandangSerang: [0.45, 0.88], sayap: [0.3, 0.95], striker: [0.55, 1],
};

/** The position codes, by the kind of role whose explanation fits them. */
const KIND: Record<string, string> = {
  cb: "bekTengah", rb: "bekSayap", lb: "bekSayap", rwb: "bekSayap", lwb: "bekSayap",
  cdm: "gelandangBertahan", cm: "gelandangTengah", cam: "gelandangSerang",
  rm: "sayap", lm: "sayap", rw: "sayap", lw: "sayap", cf: "striker", st: "striker",
};
/** Wing-backs go much further than other full backs. */
const OWN_REACH: Record<string, [number, number]> = { rwb: [0.18, 0.8], lwb: [0.18, 0.8] };

/** Where someone who is out of position goes, and where the opponent then turns up. */
const MISTAKE: Record<string, (home: Point) => { stray: Point; foe: Point }> = {
  kiper: () => ({ stray: [0.4, 0.5], foe: [0.62, 0.62] }),
  bek: ([x]) => ({ stray: [x, 0.8], foe: [x, 0.2] }),
  bekTengah: ([x]) => ({ stray: [x, 0.8], foe: [x, 0.2] }),
  bekSayap: ([x]) => ({ stray: [x, 0.9], foe: [x, 0.24] }),
  gelandangBertahan: ([x]) => ({ stray: [x, 0.8], foe: [x, 0.38] }),
  tengah: ([x]) => ({ stray: [x < 0.5 ? 0.08 : 0.92, 0.88], foe: [x, 0.45] }),
  gelandangTengah: ([x]) => ({ stray: [x < 0.5 ? 0.08 : 0.92, 0.88], foe: [x, 0.45] }),
  gelandangSerang: ([x]) => ({ stray: [x, 0.2], foe: [x, 0.62] }),
  sayap: ([x]) => ({ stray: [0.5, 0.74], foe: [x, 0.38] }),
  striker: ([x]) => ({ stray: [x, 0.36], foe: [x, 0.78] }),
  pemain: ([x, y]) => ({ stray: [x + 0.12, 0.76], foe: [x, y] }),
};

/** Moves opponents a little when they would cover one of our players. */
function apart(foes: Point[], ours: Point[]): Point[] {
  return foes.map(([x, y]) => {
    const step = x > 0.5 ? -0.09 : 0.09;
    let free = x;
    for (let i = 0; i < 4 && ours.some(([a, b]) => Math.hypot(a - free, (b - y) * 1.4) < 0.09); i++) free += step;
    return [clamp(free, 0.04, 0.96), y];
  });
}

/** Null when the position does not exist (any more). */
export function buildGuide(positions: MatchPosition[], positionId: string, gameType: string | null): Guide | null {
  const position = positions.find((p) => p.id === positionId);
  if (!position) return null;
  const isKeeper = goalkeeperPosition(positions)?.id === positionId;
  const code = isKeeper ? "kiper" : roleOf(position);
  const known = KIND[code ?? ""] ?? code;
  const role = hasRoleText(known) ? known : "lainnya";

  // Fill every place with its position, to find ours among the spots
  const members = positions.flatMap((p) => Array.from({ length: p.perTeam }, () => ({ name: p.id, assignedPosition: p.id })));
  const { spots } = layoutTeam(positions, members, gameType);
  const own = spots.filter((s) => s.name === positionId);
  if (own.length === 0) return null;
  const home: Point = [own[0].x, own[0].y];
  const mates = spots.filter((s) => s !== own[0]).map((s): Point => [s.x, s.y]);

  const zoneOf = (spot: { x: number; y: number }): Zone => {
    if (isKeeper) return { left: 0.24, right: 0.76, from: 0, to: 0.17 };
    const row = spots.filter((s) => Math.abs(s.y - spot.y) < 0.08).map((s) => s.x).sort((a, b) => a - b);
    const i = row.indexOf(spot.x);
    const [from, to] = (OWN_REACH[code ?? ""] ?? REACH[role] ?? [spot.y - 0.2, spot.y + 0.2]);
    return {
      left: row.length === 1 ? 0.18 : i === 0 ? 0 : (row[i - 1] + spot.x) / 2,
      right: row.length === 1 ? 0.82 : i === row.length - 1 ? 1 : (row[i + 1] + spot.x) / 2,
      // In a changed formation the line may lie elsewhere
      from: clamp(Math.min(from, spot.y - 0.08), 0, 1),
      to: clamp(Math.max(to, spot.y + 0.08), 0, 1),
    };
  };
  const rotates = role === "pemain" && gameType === "futsal";
  const zones = (rotates ? own.slice(0, 1) : own).map(zoneOf);
  const zone = zones[0];

  const plan = MISTAKE[role]?.(home) ?? { stray: [home[0], home[1] > 0.5 ? home[1] - 0.4 : home[1] + 0.4] as Point, foe: home };
  // With other numbers per position the usual place can still be our own area
  const stray = [plan.stray, [home[0], zone.to + 0.12], [home[0], zone.from - 0.12]]
    .find((p): p is Point => p[1] >= 0 && p[1] <= 1 && zones.every((z) => !inside(p as Point, z))) ?? plan.stray;
  const intruder = role === "kiper" ? plan.foe : keepIn(plan.foe, zone);
  const loose: Point = role === "kiper" ? [0.5, 0.01] : keepIn([intruder[0] + 0.05, intruder[1] - 0.03], zone);

  const drop = ([x, y]: Point): Point => [clamp(x - 0.03, 0.04, 0.96), y * 0.75];
  const push = ([x, y]: Point): Point => [x, clamp(y + (y < 0.15 ? 0.03 : 0.09), 0, 0.95)];

  let attackMe = keepIn(push(home), zone);
  let attackMates = mates.map(push);
  if (rotates) {
    // behind → left → front → right → behind
    const outfield = spots.filter((s) => s.name === positionId).sort((a, b) => a.y - b.y || a.x - b.x);
    const [behind, left, right, front] = outfield;
    const next = new Map([[behind, left], [left, front], [front, right], [right, behind]]);
    const move = (s: (typeof spots)[number]): Point => { const to = next.get(s) ?? s; return [to.x, to.y]; };
    attackMe = move(own[0]);
    attackMates = spots.filter((s) => s !== own[0]).map(move);
  }

  const resting: Point[] = [[0.5, 0.74], [0.28, 0.68], [0.74, 0.68]];
  const scene = (key: SceneKey, state: Scene["zone"], me: Point, team: Point[], foes: Point[], ball: Point): Scene =>
    ({ key, zone: state, me, mates: team, foes: apart(foes, [me, ...team]), ball });

  const defendMe = keepIn(drop(home), zone);
  const defendMates = mates.map(drop);
  const defend = scene("defend", "normal", defendMe, defendMates, [[0.4, 0.42], [0.66, 0.36], [0.82, 0.5]], [0, 0]);
  defend.ball = [defend.foes[0][0] + 0.05, defend.foes[0][1] - 0.02];
  const hole = [intruder, [0.3, 0.66], [0.76, 0.6]] as Point[];
  const punished = scene("punished", "danger", stray, mates, hole, loose);
  // The opponent in the empty area must stay there, even next to a teammate
  punished.foes[0] = intruder;

  const scenes = [
    scene("area", "normal", home, mates, resting, [0.5, 0.5]),
    defend,
    scene("attack", "normal", attackMe, attackMates, [[0.5, 0.86], [0.3, 0.78], [0.72, 0.8]], [clamp(attackMe[0] + 0.06, 0, 1), clamp(attackMe[1] + 0.02, 0, 1)]),
    scene("stray", "danger", stray, mates, resting, [clamp(stray[0] + 0.06, 0, 1), stray[1]]),
    punished,
    scene("back", "danger", home, mates, hole.map(([x, y]): Point => [x, clamp(y + 0.14, 0, 0.95)]), [0.5, 0.56]),
    scene("safe", "safe", home, mates, resting, [0.5, 0.56]),
  ];
  return { role, zones, scenes: SCENES.map((key) => scenes.find((s) => s.key === key)!) };
}
