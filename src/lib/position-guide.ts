// Areas and movements for the animated position guide. Pure functions only, no
// "@/" imports, so the tests can load this file directly.
import { roleOf } from "./formations.ts";
import { apart, arrange, atFeet, beside, clamp, IN_GOAL, loosen, opponentHome, type Frame } from "./match-engine.ts";
import { layoutTeam } from "./pitch-layout.ts";
import { concedes, cutsOut, hasRoleText, sceneLines, type SceneKey } from "./position-guide-text.ts";
import { LOFTED, passKind, type PassKind } from "./passes.ts";
import { strategyShape, type Strategy } from "./team-strategy.ts";
import { goalkeeperPosition, type MatchPosition } from "./team-split.ts";

export { type SceneKey } from "./position-guide-text.ts";

/** x: 0 = left, 1 = right. y: 0 = own goal, 1 = the other goal. */
export type Point = [number, number];
export interface Zone { left: number; right: number; from: number; to: number }
/** One movement on the board; everybody glides here from the step before. */
export interface Step {
  zone: "normal" | "danger" | "safe";
  me: Point;
  mates: Point[];
  /** The first is the one who matters, the last their goalkeeper. */
  foes: Point[];
  ball: Point;
  /** Who has the ball: me, an opponent, or the number of a teammate. */
  holder: "me" | "foe" | number;
  /** How the ball gets to the one who has it now. */
  pass?: PassKind;
  goal?: "ours" | "theirs";
  /** The number of the opponent who matters; the first when left out. */
  foe?: number;
  /** Passed on at once, within the sentence of the step before. */
  quick?: boolean;
  /** Where everybody stands before the story starts: mates, me, opponents. */
  start?: Point[];
  /** The story starts again from here, the right way this time. */
  replay?: boolean;
  /** The teammate who covers for me. */
  runner?: number;
  /** A whole team is shown, so nobody is "you". */
  team?: boolean;
  /** Which of the team is the player who watches. */
  mine?: number;
  /** Teammates whose run gets an arrow. */
  runners?: number[];
  /** Places I look at. */
  look?: Point[];
  /** Height of the offside line. */
  offside?: number;
  /** A word across the pitch. */
  sign?: string;
}
export interface Scene { key: SceneKey; steps: Step[] }
export interface Guide {
  role: string;
  /** The own area first, then those of others in the same position. */
  zones: Zone[];
  /** Position names of the teammates, in the order of `mates`. */
  labels: string[];
  /** Teammates named in the sentences, per scene. */
  names: Partial<Record<SceneKey, Record<string, string>>>;
  scenes: Scene[];
}

const inside = ([x, y]: Point, z: Zone) => x >= z.left && x <= z.right && y >= z.from && y <= z.to;
const keepIn = ([x, y]: Point, z: Zone): Point => [clamp(x, z.left + 0.03, z.right - 0.03), clamp(y, z.from + 0.03, z.to - 0.03)];

/** How far each role may go up and down the pitch. */
const REACH: Record<string, [number, number]> = {
  kiper: [0, 0.17], bek: [0.12, 0.5], bekTengah: [0.12, 0.5], bekSayap: [0.12, 0.5],
  gelandangBertahan: [0.25, 0.6], tengah: [0.3, 0.75], gelandangTengah: [0.3, 0.75],
  gelandangSerang: [0.45, 0.88], sayap: [0.35, 0.95], gelandangSayap: [0.25, 0.9],
  // Wing-backs go much further than other full backs
  wingBack: [0.18, 0.82], striker: [0.55, 1], penyerangTengah: [0.5, 1],
};

/** The position codes, by the kind of role whose explanation fits them. */
const KIND: Record<string, string> = {
  cb: "bekTengah", rb: "bekSayap", lb: "bekSayap", rwb: "wingBack", lwb: "wingBack",
  cdm: "gelandangBertahan", cm: "gelandangTengah", cam: "gelandangSerang",
  rm: "gelandangSayap", lm: "gelandangSayap", rw: "sayap", lw: "sayap", cf: "penyerangTengah", st: "striker",
};
/** How far each role drops back to win the ball. */
const DROP: Record<string, number> = { bekSayap: 0.03, wingBack: 0.2, tengah: 0.1, gelandangTengah: 0.1, gelandangSerang: 0.05, sayap: 0.2, gelandangSayap: 0.2 };

/** Where someone who is out of position goes, and where the opponent then turns up. */
const MISTAKE: Record<string, (home: Point) => { stray: Point; foe: Point }> = {
  kiper: () => ({ stray: [0.4, 0.5], foe: [0.62, 0.62] }),
  bek: ([x]) => ({ stray: [x, 0.8], foe: [x, 0.2] }),
  bekTengah: ([x]) => ({ stray: [x, 0.8], foe: [x, 0.2] }),
  bekSayap: ([x]) => ({ stray: [x, 0.9], foe: [x, 0.24] }),
  wingBack: ([x]) => ({ stray: [x, 0.93], foe: [x, 0.3] }),
  gelandangBertahan: ([x]) => ({ stray: [x, 0.8], foe: [x, 0.38] }),
  tengah: ([x]) => ({ stray: [x < 0.5 ? 0.08 : 0.92, 0.88], foe: [x, 0.45] }),
  gelandangTengah: ([x]) => ({ stray: [x < 0.5 ? 0.08 : 0.92, 0.88], foe: [x, 0.45] }),
  gelandangSerang: ([x]) => ({ stray: [x, 0.2], foe: [x, 0.62] }),
  sayap: ([x]) => ({ stray: [0.5, 0.74], foe: [x, 0.38] }),
  gelandangSayap: ([x]) => ({ stray: [0.5, 0.74], foe: [x, 0.38] }),
  penyerangTengah: ([x]) => ({ stray: [x, 0.34], foe: [x, 0.78] }),
  striker: ([x]) => ({ stray: [x, 0.36], foe: [x, 0.78] }),
};

const distance = apart;
const BOX: Point = [0.5, 0.87];

/** The last pass of a wide player, where the strategy asks for one kind. */
const FINISH: Partial<Record<Strategy, PassKind>> = { wing: "highCross", route: "highCross", park: "highCross", gegenpress: "lowCross", tiki: "lowCross", fluid: "lowCross" };
/** How many close in on the ball. */
const PRESS: Partial<Record<Strategy, number>> = { gegenpress: 3, tiki: 3, vertical: 2, control: 2 };

/** Null when the position does not exist (any more). `place` is where in the formation this player stands. */
export function buildGuide(positions: MatchPosition[], positionId: string, gameType: string | null, place = -1, strategy: Strategy | null = null): Guide | null {
  const shape = strategyShape(strategy);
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
  const mine = own.indexOf(spots[place]);
  if (mine > 0) own.unshift(...own.splice(mine, 1));
  const home: Point = [own[0].x, own[0].y];
  const others = spots.filter((s) => s !== own[0]);
  const mates = others.map((s): Point => [s.x, s.y]);

  const isBack = (s: { label?: string }) => ["CB", "RB", "LB"].includes(s.label ?? "");
  const zoneOf = (spot: { x: number; y: number; label?: string }): Zone => {
    if (isKeeper) return { left: 0.24, right: 0.76, from: 0, to: 0.17 };
    // Full-backs stand a little higher than the centre-backs, and still share the width with them
    const row = spots.filter((s) => Math.abs(s.y - spot.y) < 0.08 || (isBack(s) && isBack(spot))).map((s) => s.x).sort((a, b) => a - b);
    const i = row.indexOf(spot.x);
    const [from, to] = (REACH[role] ?? [spot.y - 0.2, spot.y + 0.2]);
    return {
      left: row.length === 1 ? 0.18 : i === 0 ? 0 : (row[i - 1] + spot.x) / 2,
      right: row.length === 1 ? 0.82 : i === row.length - 1 ? 1 : (row[i + 1] + spot.x) / 2,
      // In a changed formation the line may lie elsewhere
      from: clamp(Math.min(from, spot.y - 0.08), 0, 1),
      to: clamp(Math.max(to, spot.y + 0.08), 0, 1),
    };
  };
  const zones = own.map(zoneOf);
  const zone = zones[0];

  const plan = MISTAKE[role]?.(home) ?? { stray: [home[0], home[1] > 0.5 ? home[1] - 0.4 : home[1] + 0.4] as Point, foe: home };
  // With other numbers per position the usual place can still be our own area
  const stray = [plan.stray, [home[0], zone.to + 0.12], [home[0], zone.from - 0.12]]
    .find((p): p is Point => p[1] >= 0 && p[1] <= 1 && zones.every((z) => !inside(p as Point, z))) ?? plan.stray;
  const intruder = role === "kiper" ? plan.foe : keepIn(plan.foe, zone);
  const keeper = isKeeper ? -1 : mates.reduce((low, p, i) => (p[1] < 0.15 && (low < 0 || p[1] < mates[low][1]) ? i : low), -1);

  /** The teammate who fits best, or one of the rest; -1 when alone. */
  function pick(fits: (p: Point) => boolean, cost: (p: Point) => number): number {
    const from = mates.map((_, i) => i);
    const outfield = from.filter((i) => i !== keeper);
    const list = [outfield.filter((i) => fits(mates[i])), outfield, from].find((l) => l.length > 0) ?? [];
    return list.reduce((best, i) => (best < 0 || cost(mates[i]) < cost(mates[best]) ? i : best), -1);
  }
  const near = (p: Point) => distance(p, home);
  const higher = (p: Point) => p[1] > home[1] + 0.04;
  const lower = (p: Point) => p[1] < home[1] - 0.04;

  const places = spots.map((s): Point => [s.x, s.y]);
  const my = spots.indexOf(own[0]);
  const foeHome = opponentHome(places);
  /** The number in the whole team of a teammate. */
  const whole = (i: number) => (i >= my ? i + 1 : i);
  /** The movement before, and who of them mattered then. */
  let before: (Frame & { ball: Point; holder: Step["holder"]; foe: number }) | null = null;

  interface Plan {
    me: Point;
    /** Left out: me. */
    holder?: Step["holder"];
    /** How far a teammate with the ball has moved up (or back). */
    up?: number;
    moves?: Record<number, Point>;
    /** The opponent who matters stands here. */
    lead?: Point;
    zone?: Step["zone"];
    goal?: Step["goal"];
    runner?: number;
    /** The kind of pass, when the strategy asks for one. */
    by?: PassKind;
    /** Away from my place, so my row does not come along. */
    away?: boolean;
    /** How many close in on the opponent with the ball. */
    press?: number;
    replay?: boolean;
  }
  function step({ me, holder = "me", up = 0, moves = {}, lead, zone: state = "normal", goal, runner, away, press = strategy ? PRESS[strategy] : undefined, replay, by }: Plan): Step {
    // Alone on the pitch, there is nobody else to have the ball
    const has = holder === -1 ? "me" : holder;
    if (replay) before = null;
    const at: Record<number, Point> = { [my]: me };
    for (const [i, p] of Object.entries(moves)) at[whole(+i)] = beside(p, Object.values(at));
    if (typeof has === "number" && !(has in moves)) {
      const [x, y] = mates[has];
      at[whole(has)] = beside([x, has === keeper ? y : clamp(y + up, 0.15, 0.88)], Object.values(at));
    }
    const ours = has !== "foe";
    const from = ours ? (has === "me" ? me : at[whole(has)]) : lead ?? [0.5, 0.6];
    const passed = before && ours && before.holder !== "foe" && before.holder !== has && !goal;
    const same = before && lead && before.foe >= 0 && apart(before.foes[before.foe], lead) < 0.25;
    const pass = passed ? by ?? passKind(before!.ball, from) : undefined;
    const frame: ReturnType<typeof arrange> = arrange({
      home: places, foeHome, shape, ball: from, ours, places: at, before, goal, press,
      lead: lead ?? (ours ? undefined : from), leader: same ? before!.foe : undefined,
      passer: before?.holder === "foe" && !same ? before.foe : undefined,
      row: away || isKeeper ? undefined : my,
      lane: goal ? [before?.ball ?? from, IN_GOAL[goal]] : passed && !LOFTED.includes(pass!) ? [before!.ball, atFeet(from, false)] : null,
    });
    // Their goalkeeper makes room for a forward right in front of the goal
    const last = frame.foes.length - 1;
    if (!goal && frame.mates.some((p) => apart(p, frame.foes[last]) < 0.1)) frame.foes[last] = [frame.foes[last][0], 0.97];
    const ball = goal ? IN_GOAL[goal] : atFeet(ours ? from : frame.foes[frame.foe], !ours);
    before = { mates: frame.mates, foes: frame.foes, ball, holder: has, foe: frame.foe };
    return {
      zone: state, me, mates: frame.mates.filter((_, i) => i !== my), foes: frame.foes, ball, holder: has, goal, runner, ...(pass ? { pass } : {}),
      ...(frame.foe >= 0 ? { foe: frame.foe } : {}), ...(replay ? { replay } : {}),
    };
  }

  const names: Guide["names"] = {};
  const nameOf = (i: number) => others[i]?.label ?? "";
  const wing = home[0] < 0.4 ? 0.1 : home[0] > 0.6 ? 0.9 : home[0];
  const striker = pick(() => true, ([x, y]) => Math.abs(x - 0.5) * 0.3 - y);

  function area(): Step[] {
    const start = step({ me: home, holder: pick(() => true, ([x, y]) => distance([x, y], [0.5, 0.5])) });
    const x = clamp(home[0], zone.left + 0.06, zone.right - 0.06);
    const ahead = pick((p) => p[1] > 0.5, ([x, y]) => Math.abs(y - 0.64) + Math.abs(x - 0.5) * 0.3);
    const low = pick((p) => p[1] < 0.5, ([, y]) => y);
    return [start, step({ me: [x, Math.min(zone.to - 0.05, 0.84)], holder: ahead }), step({ me: [x, zone.from + 0.05], holder: low })];
  }

  function defend(): Step[] {
    const foe = { holder: "foe" as const, up: -0.05 };
    if (isKeeper) return [
      step({ ...foe, me: [0.44, 0.07], lead: [0.28, 0.34] }),
      step({ ...foe, me: [0.57, 0.08], lead: [0.7, 0.32] }),
      step({ me: [0.55, 0.09], up: -0.05, lead: [0.68, 0.28] }),
    ];
    const ready = keepIn([home[0], Math.min(home[1], 0.68)], zone);
    const [x, y] = keepIn([home[0], ready[1] - (DROP[role] ?? 0)], zone);
    // Between the opponent and the goal
    const block = keepIn([x + (0.5 - x) * 0.12, y], zone);
    return [
      step({ ...foe, me: ready, lead: [clamp(x + (x < 0.5 ? -0.05 : 0.05), 0.06, 0.94), Math.min(0.83, Math.max(y, ready[1]) + 0.2)] }),
      step({ ...foe, me: block, lead: [x, y + 0.11] }),
      step({ me: keepIn([block[0], block[1] + 0.02], zone), up: -0.03, lead: [x, y + 0.15] }),
    ];
  }

  function attack(): Step[] {
    if (isKeeper) {
      const to = pick(() => true, near);
      const next = pick((p) => to >= 0 && p[1] > mates[to][1] + 0.04, (p) => distance(p, mates[to]));
      names.attack = { to: nameOf(to) };
      return [step({ me: home }), step({ me: home, holder: to }), step({ me: [0.5, 0.13], holder: next, up: 0.07 })];
    }
    if (role === "sayap" || role === "gelandangSayap" || role === "wingBack") {
      const from = pick((p) => lower(p) || Math.abs(p[1] - home[1]) < 0.04, near);
      const to = striker;
      names.attack = { from: nameOf(from), to: nameOf(to) };
      const start = keepIn([wing, Math.min(home[1], zone.to - 0.25)], zone);
      const end = keepIn([wing, zone.to - 0.05], zone);
      return [
        step({ me: start, up: 0.02 }),
        step({ me: end, up: 0.07 }),
        step({ me: end, holder: to, up: 0.09, moves: { [to]: BOX }, by: strategy ? FINISH[strategy] : undefined }),
        step({ me: end, holder: to, up: 0.09, moves: { [to]: BOX }, goal: "ours" }),
      ];
    }
    if (role === "gelandangSerang") {
      const from = pick(lower, near);
      const to = striker;
      names.attack = { from: nameOf(from), to: nameOf(to) };
      const spot = keepIn([home[0], Math.min(home[1], 0.7)], zone);
      const follow = keepIn([home[0], spot[1] + 0.07], zone);
      return [
        step({ me: spot, holder: from }),
        step({ me: spot, up: 0.03 }),
        step({ me: spot, holder: to, up: 0.05, moves: { [to]: BOX } }),
        step({ me: follow, holder: to, up: 0.05, moves: { [to]: BOX }, goal: "ours" }),
      ];
    }
    if (role === "striker") {
      const from = pick(lower, near);
      names.attack = { from: nameOf(from) };
      const side = home[0] > 0.5 ? -1 : 1;
      const mark = keepIn([home[0] - side * 0.05, 0.8], zone);
      const space = keepIn([home[0] + side * 0.14, 0.87], zone);
      const lead: Point = [clamp(mark[0] - side * 0.1, 0.05, 0.95), 0.86];
      return [
        step({ me: mark, holder: from, lead }),
        step({ me: space, holder: from, lead }),
        step({ me: space, lead }),
        step({ me: space, lead, goal: "ours" }),
      ];
    }
    if (role === "penyerangTengah") {
      const from = pick(lower, near);
      const to = pick((p) => p !== mates[from] && p[1] > 0.4, near);
      names.attack = { from: nameOf(from), to: nameOf(to) };
      const low = keepIn([home[0], 0.66], zone);
      const box = keepIn(BOX, zone);
      const arriving: Record<number, Point> = { [to]: [home[0] < 0.5 ? 0.68 : 0.32, 0.68] };
      return [
        step({ me: low }),
        step({ me: low, holder: to, moves: arriving }),
        step({ me: box, holder: to, moves: arriving }),
        step({ me: box, moves: arriving, goal: "ours" }),
      ];
    }
    // Everybody else: ask, receive, pass on and support
    const full = role === "bekSayap";
    const from = full ? pick((p) => Math.abs(p[1] - home[1]) < 0.12, near) : home[1] < 0.4 && keeper >= 0 ? keeper : pick(lower, near);
    const wide = role === "gelandangBertahan" || role === "tengah" || role === "gelandangTengah";
    const to = pick((p) => higher(p) && p !== mates[from], ([x, y]) => (wide ? y - home[1] - Math.abs(x - 0.5) : Math.abs(x - home[0]) * 1.5 + y - home[1]));
    names.attack = { from: nameOf(from), to: nameOf(to) };
    const open = keepIn([full ? wing : home[0], home[1] + 0.04], zone);
    const after = keepIn([open[0], full ? zone.to - 0.05 : home[1] + (role === "tengah" || role === "gelandangTengah" ? 0.17 : 0.08)], zone);
    return [
      step({ me: home, holder: from }),
      step({ me: open, up: 0.03 }),
      step({ me: open, holder: to, up: 0.05 }),
      step({ me: after, holder: to, up: 0.11 }),
    ];
  }

  /** Leaving the area the right way: somebody stands in for me. */
  function cover(): Step[] {
    const back = home[1] < 0.4 || role === "wingBack";
    const fill = pick((p) => (role === "gelandangBertahan" ? near(p) < 0.6 : back ? higher(p) && near(p) < 0.6 : lower(p)), near);
    if (fill < 0 || fill === keeper) return [];
    names.cover = { fill: nameOf(fill) };
    const free = pick((p) => p !== mates[fill] && p[1] > 0.4, near);
    const holder = free === fill ? "me" : free;
    return [
      step({ me: home, holder }),
      step({ me: stray, away: true, holder, moves: { [fill]: home }, runner: fill, zone: "safe" }),
      step({ me: home, holder: "foe", moves: { [fill]: mates[fill] }, runner: fill, lead: cutOut() }),
    ];
  }

  /** Right beside the ball, where a pass is cut out. */
  function cutOut(): Point {
    const [x, y] = before?.ball ?? [0.5, 0.6];
    return [clamp(x + (0.5 - x) * 0.3, 0.08, 0.92), clamp(y + 0.1, 0.1, 0.8)];
  }

  function mistake(): Step[] {
    const danger = { me: stray, zone: "danger" as const, away: true };
    const lead = intruder;
    const retreat = beside([lead[0], Math.min(0.92, Math.max(lead[1], home[1]) + 0.16)], [home]);
    const first = step({ ...danger, holder: pick((p) => distance(p, stray) > 0.15, (p) => distance(p, stray)) });
    const lost = cutsOut(role) ? lead : cutOut();
    return [
      first,
      ...(cutsOut(role) ? [] : [step({ ...danger, holder: "foe", lead: lost })]),
      step({ ...danger, holder: "foe", lead }),
      ...(concedes(role) ? [step({ ...danger, holder: "foe", lead, goal: "theirs" })] : []),
      // Once more from the moment the ball is lost, now the right way
      step({ ...danger, holder: "foe", lead: lost, replay: true }),
      step({ me: home, holder: "foe", lead: retreat }),
      step({ me: home, lead: retreat, zone: "safe" }),
    ];
  }

  const scene = (key: SceneKey, steps: () => Step[]): Scene => {
    before = null;
    const list = steps();
    if (list.length === 0) return { key, steps: list };
    // From the formation as it is drawn, with the opponents around it
    const all = [...mates, home];
    const { foes } = loosen({ mates: all, foes: list[0].foes }, new Set([...all.keys(), all.length + list[0].foes.length - 1]));
    return { key, steps: [{ ...list[0], start: [...all, ...foes] }, ...list.slice(1)] };
  };
  const scenes: Scene[] = [
    scene("area", area),
    scene("defend", defend),
    scene("attack", attack),
    scene("cover", role === "kiper" || role === "lainnya" ? () => [] : cover),
    scene("mistake", mistake),
  ];
  return { role, zones, labels: others.map((s) => s.label), names, scenes: scenes.filter((s) => s.steps.length > 0) };
}

/** The sentence that goes with a step; empty when there is none. */
export function stepText(guide: Guide, scene: SceneKey, step: number, lang: "id" | "en"): string {
  const line = sceneLines(guide.role, scene, lang)[step] ?? "";
  const text = line.replace(/\{(\w+)\}/g, (_, key) => guide.names[scene]?.[key] || (lang === "id" ? "teman" : "a teammate"));
  return text.charAt(0).toUpperCase() + text.slice(1);
}
