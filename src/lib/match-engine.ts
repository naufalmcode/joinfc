// Moves two whole teams around the ball, for every animation. Each opponent is
// a real player with a place of their own, and the ball only goes from one
// player to another. Pure functions only, no "@/" imports, so the tests can
// load this file.
import { buildPositions } from "./formations.ts";
import { layoutTeam } from "./pitch-layout.ts";
import type { Point, Step } from "./position-guide.ts";

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
/** The pitch is 1.4 times as long as it is wide. */
export const apart = (a: Point, b: Point) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.4);
const flip = ([x, y]: Point): Point => [1 - x, 1 - y];

/** How a team stands: with the ball and without it. */
export interface Shape {
  /** Width with the ball; 1 is the formation as drawn. */
  width: number;
  /** How much higher (or lower) the back line stands without the ball. */
  up: number;
  /** From the back line to the forwards without the ball. */
  length: number;
}
export const NORMAL: Shape = { width: 1.02, up: 0, length: 0.38 };

/** The one closest to the own goal, if they stand there. */
export const keeperOf = (home: Point[]) => home.reduce((low, p, i) => (p[1] < 0.15 && (low < 0 || p[1] < home[low][1]) ? i : low), -1);

const FOUR_FOUR_TWO = layoutTeam(buildPositions("football", "4-4-2", []), [], "football").spots.map((s): Point => [s.x, s.y]);
/** As many opponents as we are, seen from their own goal, with their keeper last. */
export function opponentHome(home: Point[]): Point[] {
  const places: Point[] = home.length === 11 ? FOUR_FOUR_TWO : home.length >= 5 ? home : [[0.5, 0.08], [0.3, 0.3], [0.7, 0.3], [0.5, 0.62]];
  const keeper = keeperOf(places);
  return [...places.filter((_, i) => i !== keeper), places[keeper] ?? [0.5, 0.08]];
}

/** Where a team stands for a ball at `ball`, both seen from the own goal. */
function block(home: Point[], ball: Point, has: boolean, shape: Shape): Point[] {
  const keeper = keeperOf(home);
  const field = home.filter((_, i) => i !== keeper).map((p) => p[1]);
  const [bottom, top] = [Math.min(...field), Math.max(...field)];
  // With the ball the team opens up around it; without it, it closes up between ball and goal
  const line = has ? clamp(ball[1] - 0.24, 0.17, 0.48) : clamp(ball[1] * 0.6 - 0.1 + shape.up, 0.13, 0.5);
  const high = has ? clamp(ball[1] + 0.3, line + 0.38, 0.84) : Math.min(line + shape.length, 0.88);
  const width = has ? shape.width : 0.76;
  const shift = (ball[0] - 0.5) * (has ? 0.08 : 0.3);
  return home.map(([x, y], i): Point => i === keeper
    ? [0.5 + (ball[0] - 0.5) * 0.16, has ? clamp(ball[1] * 0.2, 0.05, 0.12) : 0.05]
    : [clamp(0.5 + (x - 0.5) * width + shift, 0.06, 0.94), line + (top > bottom ? (y - bottom) / (top - bottom) : 0.5) * (high - line)]);
}

export interface Frame { mates: Point[]; foes: Point[] }

/** The distance from `p` to the way between two places; Infinity beside its ends. */
export function offLane(p: Point, [a, b]: [Point, Point]): number {
  const [vx, vy] = [b[0] - a[0], (b[1] - a[1]) * 1.4];
  const length = Math.hypot(vx, vy);
  if (length < 0.01) return Infinity;
  const [dx, dy] = [p[0] - a[0], (p[1] - a[1]) * 1.4];
  const along = (dx * vx + dy * vy) / length;
  return along < 0 || along > length ? Infinity : Math.abs(dx * vy - dy * vx) / length;
}

/** Moves people off each other and out of the way of the ball; `fixed` stay where they are. */
function separate(frame: Frame, fixed: Set<number>, lane: [Point, Point] | null, offside: boolean): Frame {
  const n = frame.mates.length;
  const people = [...frame.mates, ...frame.foes].map((p): Point => [...p]);
  const give = (i: number) => (fixed.has(i) ? 0 : 1);
  for (let round = 0; round < 260; round++) {
    let moved = false;
    for (let a = 0; a < people.length; a++) for (let b = a + 1; b < people.length; b++) {
      const gap = apart(people[a], people[b]);
      const total = give(a) + give(b);
      if (gap >= 0.095 || total === 0) continue;
      moved = true;
      // Two on the same spot step aside along the width
      // In a line behind each other they would push on for ever: then step aside too
      const aside = Math.abs(people[b][0] - people[a][0]) < 0.01 ? 0.35 : 0;
      const dx = gap < 0.005 ? 1 : (people[b][0] - people[a][0]) / gap + aside;
      const dy = gap < 0.005 ? 0.2 : ((people[b][1] - people[a][1]) * 1.4) / gap;
      const push = (0.098 - gap) / total;
      people[a] = [people[a][0] - dx * push * give(a), people[a][1] - (dy * push * give(a)) / 1.4];
      people[b] = [people[b][0] + dx * push * give(b), people[b][1] + (dy * push * give(b)) / 1.4];
    }
    if (lane && round < 200) people.forEach((p, i) => {
      const off = offLane(p, lane);
      // Our own players do not block our ball
      if (i < n || fixed.has(i) || off >= 0.065) return;
      moved = true;
      const [vx, vy] = [lane[1][0] - lane[0][0], (lane[1][1] - lane[0][1]) * 1.4];
      const length = Math.hypot(vx, vy);
      const side = (p[0] - lane[0][0]) * vy - (p[1] - lane[0][1]) * 1.4 * vx < 0 ? -1 : 1;
      const push = (0.068 - off) * side;
      people[i] = [p[0] + (vy / length) * push, p[1] - ((vx / length) * push) / 1.4];
    });
    if (offside) {
      // Level with their last defender at most
      const last = Math.max(...people.slice(n, -1).map((p) => p[1]));
      for (let i = 0; i < n; i++) if (!fixed.has(i) && people[i][1] > last) { people[i][1] = last - 0.002; moved = true; }
    }
    people.forEach((p, i) => { if (!fixed.has(i)) people[i] = [clamp(p[0], 0.05, 0.95), clamp(p[1], 0.04, i < n ? 0.88 : 0.96)]; });
    if (!moved) break;
  }
  return { mates: people.slice(0, n), foes: people.slice(n) };
}

/** The nearest free place beside `p`. */
export function beside(p: Point, taken: Point[]): Point {
  const free = (q: Point) => taken.every((o) => apart(o, q) >= 0.1);
  for (let step = 0; step <= 0.4; step += 0.03) {
    for (const [dx, dy] of [[0, 0.7], [1, 0], [-1, 0], [0.7, 0.5], [-0.7, 0.5], [0, -0.7]]) {
      const q: Point = [p[0] + dx * step, p[1] + dy * step];
      if (q[0] >= 0.05 && q[0] <= 0.95 && q[1] >= 0.04 && q[1] <= 0.95 && free(q)) return q;
    }
  }
  return p;
}

export interface Order {
  home: Point[];
  foeHome: Point[];
  shape?: Shape;
  /** Where the ball is, and whether it is ours. */
  ball: Point;
  ours: boolean;
  /** Our players with a place of their own, such as the one with the ball. */
  places?: Record<number, Point>;
  /** The opponent with the ball, or the one who matters, stands here. */
  lead?: Point;
  /** That opponent, when it has to be this one. */
  leader?: number;
  /** The opponent who has just passed, and so cannot be the one. */
  passer?: number;
  /** Ours who run with the ball still elsewhere: they stay onside. */
  runners?: number[];
  /** How many of us close in on the opponent with the ball. */
  press?: number;
  /** The way the ball has come or goes, kept free. */
  lane?: [Point, Point] | null;
  /** Some stand higher or lower than their row, because of the formation. */
  lift?: Record<number, number>;
  /** Moves everybody in the row of this player along with them. */
  row?: number;
  before?: Frame | null;
  /** The ball goes into a goal: the keeper there dives to the wrong side. */
  goal?: "ours" | "theirs";
}

/** One moment of the match. `foe` is the number of the opponent who matters. */
export function arrange(o: Order): Frame & { foe: number; pressing: number[] } {
  const places = { ...o.places };
  const keeper = keeperOf(o.home);
  const theirKeeper = o.foeHome.length - 1;
  const mates = block(o.home, o.ball, o.ours, o.shape ?? NORMAL);
  const foes = block(o.foeHome, flip(o.ball), !o.ours, NORMAL).map(flip);
  for (const [i, by] of Object.entries(o.lift ?? {})) mates[+i][1] = clamp(mates[+i][1] + by, 0.13, 0.86);

  if (o.row !== undefined && places[o.row]) {
    const by = places[o.row][1] - mates[o.row][1];
    mates.forEach((p, i) => { if (i !== keeper && Math.abs(o.home[i][1] - o.home[o.row!][1]) < 0.08) p[1] = clamp(p[1] + by, 0.13, 0.86); });
  }
  // Nobody crosses half the pitch in one movement
  const run = (to: Point, from: Point | undefined, most: number): Point => {
    const far = from ? apart(from, to) : 0;
    return from && far > most ? [from[0] + ((to[0] - from[0]) * most) / far, from[1] + ((to[1] - from[1]) * most) / far] : to;
  };
  mates.forEach((p, i) => { mates[i] = places[i] ?? run(p, o.before?.mates[i], 0.3); });
  foes.forEach((p, i) => { foes[i] = run(p, o.before?.foes[i], 0.3); });

  const lastLine = Math.max(...foes.slice(0, -1).map((p) => p[1]));
  for (const i of o.runners ?? []) places[i] = mates[i] = [mates[i][0], Math.min(mates[i][1], lastLine - 0.01)];

  const fixed = new Set(Object.keys(places).map(Number));
  if (keeper >= 0) fixed.add(keeper);
  fixed.add(mates.length + theirKeeper);
  const field = (list: Point[], not: number) => list.map((_, i) => i).filter((i) => i !== not);
  const closest = (list: number[], from: Point[], to: Point) => [...list].sort((a, b) => apart(from[a], to) - apart(from[b], to));

  let foe = -1;
  const pressing: number[] = [];
  if (o.lead) {
    const lead = beside(o.lead, Object.values(places));
    foe = o.leader ?? closest(field(foes, theirKeeper).filter((i) => i !== o.passer), o.before?.foes ?? foes, lead)[0];
    foes[foe] = lead;
    fixed.add(mates.length + foe);
  }
  if (o.ours && !o.goal) {
    // One of them goes to the ball, from the side of their goal
    const near = closest(field(foes, theirKeeper).filter((i) => i !== foe), foes, o.ball)[0];
    const spot: Point = [o.ball[0] + (0.5 - o.ball[0]) * 0.15, o.ball[1] + 0.105];
    if (foe < 0 && near !== undefined && o.ball[1] > 0.14 && o.ball[1] < 0.86) foes[near] = run(spot, o.before?.foes[near] ?? foes[near], 0.24);
  } else if (!o.ours && o.press) {
    const near = closest(field(mates, keeper).filter((i) => !fixed.has(i)), mates, o.ball).slice(0, o.press);
    // From the side of our goal first, then all around
    for (const angle of [-90, -15, -165, 70].slice(0, near.length)) {
      const turn = (angle * Math.PI) / 180;
      const spot: Point = [clamp(o.ball[0] + Math.cos(turn) * 0.115, 0.06, 0.94), o.ball[1] + (Math.sin(turn) * 0.115) / 1.4];
      const who = closest(near.filter((i) => !pressing.includes(i)), mates, spot)[0];
      mates[who] = run(spot, o.before?.mates[who], 0.32);
      pressing.push(who);
    }
  }
  if (o.goal === "ours") foes[theirKeeper] = [0.43, 0.955];
  if (o.goal === "theirs" && keeper >= 0) mates[keeper] = places[keeper] ?? [0.43, 0.045];
  return { ...separate({ mates, foes }, fixed, o.lane ?? null, o.ours), foe, pressing };
}

/** Beside the feet of whoever has the ball. */
export const atFeet = ([x, y]: Point, theirs: boolean): Point => [x + (x > 0.85 ? -0.045 : 0.045), clamp(y + (theirs ? -0.02 : 0.02), 0.02, 0.97)];
/** In the corner that the keeper does not reach. */
export const IN_GOAL: Record<"ours" | "theirs", Point> = { ours: [0.55, 0.99], theirs: [0.55, 0.01] };

/** At least this many pictures in every part of a video. */
export const LEAST_FRAMES = 9;

/** A story starts with everybody running to their place, not standing still. */
function opening(first: Step): (Step & { line: number })[] {
  const everyone = first.team ? first.mates : [...first.mates, first.me];
  const n = everyone.length;
  const has = first.holder === "me" ? n - 1 : first.holder === "foe" ? n + (first.foe ?? 0) : first.holder;
  const keepers = [keeperOf(everyone), n + first.foes.length - 1].filter((i) => i >= 0);
  return [1, 0.5].map((t) => {
    // Our side comes up, theirs drops a little; the ball is taken along
    const from = (side: number) => (p: Point, i: number): Point => [p[0] + (0.5 - p[0]) * 0.14 * t, clamp(p[1] + side * (i % 2 ? 0.07 : 0.04) * t, 0.05, 0.95)];
    const moved = [...everyone.map(from(-1)), ...first.foes.map(from(1))].map((p, i) => (keepers.includes(i) ? [...everyone, ...first.foes][i] : p));
    const frame = separate({ mates: moved.slice(0, n), foes: moved.slice(n) }, new Set([has, ...keepers]), null, false);
    return {
      ...first, line: 0, sign: undefined, mates: frame.mates.slice(0, first.mates.length), foes: frame.foes, me: first.team ? first.me : frame.mates[n - 1],
      ball: atFeet([...frame.mates, ...frame.foes][has], first.holder === "foe"),
    };
  });
}

/**
 * The movements in small pieces, so that play flows: everybody runs on, the one
 * with the ball takes it along and only then passes. `line` says which sentence
 * a picture belongs to.
 */
export function film(steps: Step[]): (Step & { line: number })[] {
  if (steps.length === 0) return [];
  const cuts = steps.filter((s, i) => i === 0 || s.replay).length;
  const between = steps.length === cuts ? 0 : Math.max(1, Math.ceil((LEAST_FRAMES - steps.length) / (steps.length - cuts)));
  const frames: (Step & { line: number })[] = [...opening(steps[0]), { ...steps[0], line: 0 }];
  for (let line = 1; line < steps.length; line++) {
    const [a, b] = [frames[frames.length - 1], steps[line]];
    if (b.replay) { frames.push({ ...b, line }); continue; }
    // The player who watches may be apart from the rest
    const everyone = (s: Step) => (s.team ? s.mates : [...s.mates, s.me]);
    const n = everyone(a).length;
    const number = (s: Step) => (s.holder === "me" ? n - 1 : s.holder === "foe" ? n + (s.foe ?? 0) : s.holder);
    const keepers = [keeperOf(everyone(a)), n + a.foes.length - 1].filter((i) => i >= 0);
    const build = (s: Step, frame: Frame) => ({ ...s, mates: frame.mates.slice(0, a.mates.length), foes: frame.foes, me: s.team ? s.me : frame.mates[n - 1] });
    const holds = number(a) === number(b) && !b.goal;
    const mix = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    for (let k = 1; k <= between; k++) {
      const t = k / (between + 1);
      const mixed = { mates: everyone(a).map((p, i) => mix(p, everyone(b)[i], t)), foes: a.foes.map((p, i) => mix(p, b.foes[i], t)) };
      const frame = separate(mixed, new Set([number(a), ...keepers]), null, false);
      const has = [...frame.mates, ...frame.foes][number(a)];
      frames.push({
        ...build(a, frame), line, goal: undefined, replay: undefined, runner: b.runner, runners: b.runners,
        sign: a.sign === b.sign ? a.sign : undefined, ball: holds ? mix(a.ball, b.ball, t) : atFeet(has, a.holder === "foe"),
      });
    }
    // The pass starts somewhere else now, so its way is cleared again
    const last = frames[frames.length - 1];
    const passes = !holds && a.holder !== "foe" && b.holder !== "foe";
    const fixed = new Set([number(b), ...keepers, ...(b.team ? [] : [n - 1]), ...(b.foe === undefined ? [] : [n + b.foe]), ...(b.runner === undefined ? [] : [b.runner]), ...(b.runners ?? [])]);
    frames.push({ ...(passes ? build(b, separate({ mates: everyone(b), foes: b.foes }, fixed, [last.ball, b.ball], false)) : b), line });
  }
  return frames;
}
