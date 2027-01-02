// Turns the steps of a story into a film: people who run with a limit to their
// speed, and a ball that is passed, lifted over somebody, crossed or shot. Pure
// functions only, no "@/" imports, so the tests can load this file.
import { atFeet, clamp, keeperOf } from "./match-engine.ts";
import { LOFTED, type PassKind } from "./passes.ts";
import type { Point, Step } from "./position-guide.ts";

export { LOFTED } from "./passes.ts";

/** Pictures per second; the player draws everything in between. */
export const FPS = 20;
const DT = 1 / FPS;
/** How long everybody stands in the formation before it starts, in seconds. */
const STAND = 1.2;

export type MoveKind = PassKind | "dribble" | "steal" | "lost";
/** One thing that happens with the ball. */
export interface Move {
  line: number;
  kind: MoveKind;
  /** In seconds from the start of the film. */
  release: number;
  /** Missing for a dribble, where the ball is never on its own. */
  land?: number;
  from: Point;
  to: Point;
  /** How far the way bends to the side. */
  bend: number;
  /** Between two opponents. */
  theirs?: boolean;
}
export interface Line { start: number; /** When it has happened. */ acted: number; end: number; /** The ball has been in the net for a moment. */ cheer?: number }
export interface Film {
  /** Everybody in every picture: ours (the player who watches last), then theirs. */
  people: Point[][];
  /** x, y and the height above the ground, where 0.3 is over a head. */
  ball: [number, number, number][];
  mates: number;
  lines: Line[];
  moves: Move[];
}

/** Pitch widths per second. */
const SPEED: Record<Exclude<MoveKind, "dribble">, number> = {
  short: 0.47, ping: 0.66, through: 0.46, lob: 0.42, long: 0.44, lowCross: 0.62, highCross: 0.4, cutback: 0.48, shot: 0.95, steal: 0.35, lost: 0.5,
};
/** Inside the net, seen from the side that scores. */
const NET: Record<"ours" | "theirs", Point> = { ours: [0.55, 1.036], theirs: [0.55, -0.036] };

type V = [number, number];
interface State { p: V[]; v: V[]; time: number }
const flat = ([x, y]: Point): V => [x, y * 1.4];
const back = ([x, y]: V): Point => [x, y / 1.4];
const far = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The way of a ball: straight, or bent to the side. */
export function along(from: Point, to: Point, bend: number, u: number): Point {
  const [a, b] = [flat(from), flat(to)];
  const length = far(a, b) || 1;
  const side = bend * 4 * u * (1 - u);
  return back([a[0] + (b[0] - a[0]) * u - ((b[1] - a[1]) / length) * side, a[1] + (b[1] - a[1]) * u + ((b[0] - a[0]) / length) * side]);
}
const height = (kind: MoveKind, length: number, u: number) =>
  LOFTED.includes(kind) ? (0.62 + length * 0.4) * (4 * u * (1 - u)) ** 0.6 : kind === "shot" ? 0.16 * Math.sin(Math.min(1, u * 1.1) * Math.PI * 0.8) : 0;

interface Run {
  targets: V[];
  /** These stay as they are, whoever comes near. */
  keepers: number[];
  /** They run for their lives: the one the ball goes to, and those with an arrow. */
  fast: Set<number>;
  carrier: number;
  /** The ball goes here along the ground, so these people step out of the way. */
  lane: { a: V; b: V; who: number[] } | null;
  /** The ball, when somebody is about to pass it: opponents keep a step away. */
  ball?: V;
}

/** One picture further. */
function tick({ p, v, time }: State, { targets, keepers, fast, carrier, lane, ball }: Run): State {
  const n = p.length;
  const want: V[] = p.map((at, i) => {
    // Nobody stands like a statue
    const sway = 0.007;
    const to: V = keepers.includes(i) ? targets[i] : [targets[i][0] + Math.sin(time * 1.3 + i * 2.1) * sway, targets[i][1] + Math.cos(time * 1.1 + i * 1.7) * sway];
    const gap = far(at, to);
    const top = i === carrier ? 0.15 : gap > 0.34 || fast.has(i) ? 0.24 : 0.17;
    const speed = Math.min(top, gap * 2.2);
    return gap < 0.0005 ? [0, 0] : [((to[0] - at[0]) / gap) * speed, ((to[1] - at[1]) / gap) * speed];
  });
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    const [dx, dy] = [p[b][0] - p[a][0], p[b][1] - p[a][1]];
    const gap = Math.hypot(dx, dy);
    if (gap >= 0.1) continue;
    // Past each other, not through each other
    const [ux, uy] = gap < 0.001 ? [1, 0] : [dx / gap, dy / gap];
    const push = (0.1 - gap) * 3.2;
    for (const [i, way] of [[a, -1], [b, 1]] as const) {
      if (keepers.includes(i)) continue;
      want[i][0] += (ux - uy * 0.45) * push * way;
      want[i][1] += (uy + ux * 0.45) * push * way;
    }
  }
  if (lane) {
    const [vx, vy] = [lane.b[0] - lane.a[0], lane.b[1] - lane.a[1]];
    const length = Math.hypot(vx, vy) || 1;
    for (const i of lane.who) {
      const [dx, dy] = [p[i][0] - lane.a[0], p[i][1] - lane.a[1]];
      const on = (dx * vx + dy * vy) / length;
      const off = (dx * vy - dy * vx) / length;
      if (on < -0.03 || on > length + 0.03 || Math.abs(off) > 0.11) continue;
      const push = (0.12 - Math.abs(off)) * 6 * (off < 0 ? -1 : 1);
      want[i][0] += (vy / length) * push;
      want[i][1] -= (vx / length) * push;
    }
  }
  if (lane && ball) for (const i of lane.who) {
    const gap = far(p[i], ball);
    if (gap > 0.1 || gap < 0.001) continue;
    want[i][0] += ((p[i][0] - ball[0]) / gap) * (0.1 - gap) * 6;
    want[i][1] += ((p[i][1] - ball[1]) / gap) * (0.1 - gap) * 6;
  }
  const next: State = { p: [], v: [], time: time + DT };
  for (let i = 0; i < n; i++) {
    const limit = keepers.includes(i) ? 0.32 : 0.3;
    const size = Math.hypot(want[i][0], want[i][1]);
    const k = size > limit ? limit / size : 1;
    let [ax, ay] = [want[i][0] * k - v[i][0], want[i][1] * k - v[i][1]];
    // It takes a moment to get going, to stop and to turn
    const most = 0.95 * DT;
    const change = Math.hypot(ax, ay);
    if (change > most) { ax *= most / change; ay *= most / change; }
    // Slows down before the edge of the pitch instead of running into it
    const edge = (speed: number, at: number, low: number, high: number) => clamp(speed, (low - at) * 3, (high - at) * 3);
    next.v.push([edge(v[i][0] + ax, p[i][0], 0.03, 0.97), edge(v[i][1] + ay, p[i][1], 0.03, 1.37)]);
    next.p.push([clamp(p[i][0] + next.v[i][0] * DT, 0.03, 0.97), clamp(p[i][1] + next.v[i][1] * DT, 0.03, 1.37)]);
  }
  return next;
}

const everyone = (s: Step): Point[] => [...s.mates, ...(s.team ? [] : [s.me]), ...s.foes];
const count = (s: Step) => s.mates.length + (s.team ? 0 : 1);
/** The number of the one with the ball. */
const holderOf = (s: Step) => (s.holder === "me" ? count(s) - 1 : s.holder === "foe" ? count(s) + (s.foe ?? 0) : s.holder);

/** `seconds` is how long it takes to read each sentence; quick steps belong to the one before. */
export function film(steps: Step[], seconds: number[]): Film {
  const out: Film = { people: [], ball: [], mates: steps.length ? count(steps[0]) : 0, lines: [], moves: [] };
  if (steps.length === 0) return out;
  const n = out.mates;
  const total = everyone(steps[0]).length;
  const first = everyone(steps[0]);
  const keepers = [keeperOf(first.slice(0, n)), total - 1].filter((i) => i >= 0);
  let state: State = { p: (steps[0].start ?? first).map(flat), v: first.map((): V => [0, 0]), time: 0 };
  let holder = holderOf(steps[0]);
  /** From the feet of the holder to the ball. */
  let hold: V = [0.045, 0.028];
  /** Where the ball lies at somebody's feet: on the side away from the opponents. */
  const feet = (p: V[], i: number): V => {
    const at = p[i];
    const b = flat(atFeet(back(at), i >= n));
    const usual: V = [b[0] - at[0], b[1] - at[1]];
    const against = i < n ? p.slice(n) : p.slice(0, n);
    const room = (x: number) => Math.min(0.12, ...against.map((q) => far(q, [at[0] + x, at[1] + usual[1]])));
    return room(-usual[0]) > room(usual[0]) + 0.015 ? [-usual[0], usual[1]] : usual;
  };
  const carried = (s: State): V => [s.p[holder][0] + hold[0], s.p[holder][1] + hold[1]];
  const show = (ball: V, z = 0) => { out.people.push(state.p.map(back)); const [x, y] = back(ball); out.ball.push([x, y, z]); };
  const now = () => out.people.length * DT;
  hold = feet(state.p, holder);
  show(carried(state));

  const carry = (run: Run) => {
    state = tick(state, run);
    // In front of whoever runs with it
    const speed = Math.hypot(...state.v[holder]);
    const rest = feet(state.p, holder);
    const ahead = clamp((speed - 0.05) / 0.07, 0, 1);
    const want: V = [rest[0] * (1 - ahead) + (speed ? (state.v[holder][0] / speed) * 0.055 : 0) * ahead, rest[1] * (1 - ahead) + (speed ? (state.v[holder][1] / speed) * 0.055 : 0) * ahead];
    hold = [hold[0] + (want[0] - hold[0]) * 0.22, hold[1] + (want[1] - hold[1]) * 0.22];
    show(carried(state));
  };

  if (steps[0].start) {
    const places = state.p.map((p): V => [...p]);
    for (let t = 0; t < STAND; t += DT) carry({ targets: places, keepers, fast: new Set(), carrier: holder, lane: null });
  }

  /** When the sentence on the screen started, and how long it has to stay. */
  let sentence = { start: 0, lasts: 0 };
  steps.forEach((step, line) => {
    const start = line === 0 ? 0 : now();
    if (!step.quick) sentence = { start, lasts: seconds[line] };
    const more = steps[line + 1]?.quick;
    const wait = step.quick ? 0.15 : 0.8;
    const unread = () => now() - sentence.start < sentence.lasts;
    const before = steps[line - 1];
    const next = holderOf(step);
    const goal = step.goal;
    const places = everyone(step).map(flat).map(([x, y]): V => [clamp(x, 0.03, 0.97), clamp(y, 0.03, 1.37)]);
    if (step.replay) {
      state = { p: places.map((p): V => [...p]), v: places.map((): V => [0, 0]), time: state.time };
      holder = next;
      hold = feet(state.p, holder);
      show(carried(state));
    }
    const fast = new Set([next, ...(step.runners ?? []), ...(step.runner === undefined ? [] : [step.runner]), ...(goal ? keepers : [])]);
    const after: Run = { targets: places, keepers, fast, carrier: goal ? -1 : next, lane: null };
    let acted: number;

    if (!before || step.replay || (next === holder && !goal)) {
      // Runs with the ball, or waits with it
      const from = back(state.p[holder]);
      const length = far(state.p[holder], places[holder]);
      const at = now();
      for (let t = 0; t < 3.4 && (t < 0.8 || far(state.p[holder], places[holder]) > 0.035); t += DT) carry(after);
      if (before && !step.replay && length > 0.08) out.moves.push({ line, kind: "dribble", release: at, from, to: step.holder === "foe" ? step.foes[step.foe ?? 0] : back(places[holder]), bend: 0, ...(holder >= n ? { theirs: true } : {}) });
      acted = now();
    } else {
      const [ours, theirs] = [holder < n, next >= n];
      const kind: MoveKind = goal ? "shot" : ours === !theirs ? step.pass ?? "short" : ours ? "lost" : "steal";
      const ground = !LOFTED.includes(kind);
      // Until the ball goes, its owner waits and the keeper does not know yet where to dive
      const held = places.map((p, i): V => (i === holder || (goal && keepers.includes(i)) ? [...state.p[i]] : p));
      const against = (ours ? state.p.map((_, i) => i).filter((i) => i >= n) : state.p.map((_, i) => i).filter((i) => i < n))
        .filter((i) => i !== next && !(goal && keepers.includes(i)));
      const end: V = goal ? flat(NET[goal]) : places[next];
      const clears = kind !== "lost" && kind !== "steal";
      /** Along the ground the whole way is kept free; a high ball only needs room where it goes up and comes down. */
      const laneTo = (a: V, b: V, down = false): Run["lane"] => {
        if (!clears) return null;
        if (ground) return { a, b, who: against };
        const k = Math.min(1, 0.14 / (far(a, b) || 1));
        const [s, e] = down ? [b, a] : [a, b];
        const near: V = [s[0] + (e[0] - s[0]) * k, s[1] + (e[1] - s[1]) * k];
        return down ? { a: near, b: s, who: against } : { a: s, b: near, who: against };
      };

      /** Plays on until the ball arrives, and tells how close anybody came to it. */
      const fly = (from: State, a: V) => {
        let target = goal ? end : from.p[next];
        let time = 0.3;
        let pictures: State[] = [];
        for (let round = 0; round < 4; round++) {
          time = Math.max(0.3, far(a, target) / SPEED[kind]);
          const lasts = Math.ceil(time / DT);
          let s = from;
          pictures = [];
          for (let i = 0; i < lasts; i++) pictures.push(s = tick(s, { ...after, carrier: -1, lane: laneTo(a, target, i > 2) }));
          if (goal) break;
          const there = s.p[next];
          const at = feet(s.p, next);
          target = [there[0] + at[0], there[1] + at[1]];
        }
        const length = far(a, target);
        const bend = kind === "highCross" ? (a[0] < 0.5 ? 1 : -1) * 0.16 * length : kind === "long" ? 0.05 * length * (a[0] < target[0] ? 1 : -1) : 0;
        const balls = pictures.map((_, i): [V, number] => {
          const t = (i + 1) / pictures.length;
          // Along the ground it slows down a little
          const u = ground && !goal ? t * (1.25 - 0.25 * t) : t;
          return [flat(along(back(a), back(target), bend, u)), height(kind, length, u)];
        });
        // A high ball only has to be free where it is not over their heads yet
        const counts = kind !== "lost" && kind !== "steal";
        const close = counts ? Math.min(1, ...pictures.flatMap((s, i) => (LOFTED.includes(kind) && balls[i][1] >= 0.3 ? [] : against.map((k) => far(s.p[k], balls[i][0]))))) : 1;
        return { pictures, balls, close, target, bend };
      };

      // The ball goes as soon as its way is free
      let best: { flight: ReturnType<typeof fly>; keep: number; state: State; hold: V; ball: V } | null = null;
      for (let t = 0; t <= 3.2; t += DT) {
        const ready = t >= wait && Math.round(t * FPS) % 3 === 0;
        const near = kind === "steal" ? far(state.p[next], state.p[holder]) < 0.13 : kind === "lost" ? t > 1.1 : true;
        if (ready && near) {
          const from: V = carried(state);
          const onside = !ours || theirs || goal || n < 11 || state.p[next][1] < 0.7 || state.p[next][1] <= from[1] + 0.01
            || state.p[next][1] <= Math.max(...state.p.slice(n, -1).map((p) => p[1])) + 0.02;
          const flight = fly(state, from);
          const good = flight.close - (onside ? 0 : 0.02);
          if (!best || good > best.flight.close) best = { flight: { ...flight, close: good }, keep: out.people.length, state, hold, ball: from };
          if (good >= 0.07) break;
        }
        carry({ ...after, targets: held, carrier: -1, ball: carried(state), lane: laneTo(carried(state), goal ? end : places[next]) });
      }
      if (!best) { const from: V = carried(state); best = { flight: fly(state, from), keep: out.people.length, state, hold, ball: from }; }
      // Waited for nothing: go back to the best moment
      out.people.length = out.ball.length = best.keep;
      ({ state, hold } = best);
      const { flight } = best;
      const release = now() - DT;
      flight.pictures.forEach((s, i) => { state = s; show(...flight.balls[i]); });
      holder = next;
      hold = [flight.target[0] - state.p[next][0], flight.target[1] - state.p[next][1]];
      out.moves.push({ line, kind, release, land: now() - DT, from: back(best.ball), to: back(flight.target), bend: flight.bend, ...(!ours && theirs ? { theirs: true } : {}) });
      acted = now();
      if (goal) {
        for (let t = 0; t < 2.6 || unread(); t += DT) { state = tick(state, { ...after, carrier: -1 }); show(end); }
        out.lines.push({ start, acted, end: now(), cheer: acted + 0.7 });
        return;
      }
    }
    for (let t = 0; more ? t < 0.15 : t < 1 || unread(); t += DT) carry(after);
    out.lines.push({ start, acted, end: now() });
  });
  return out;
}

/** The net behind the far goal, 100 wide and with the goal line at 0; `push` is how far the ball at `x` pushes it out. */
export function netLines(x: number, push: number): string {
  const at = (a: number, depth: number) => `${(a + (a - x) * -0.08 * push * Math.exp(-(((a - x) / 7) ** 2))).toFixed(2)} ${(-depth - push * 3.2 * (depth / 7) * Math.exp(-(((a - x) / 5) ** 2))).toFixed(2)}`;
  const across = Array.from({ length: 11 }, (_, i) => 40 + i * 2);
  const deep = [0, 1.75, 3.5, 5.25, 7];
  return [...across.map((a) => deep.map((d) => at(a, d))), ...deep.slice(1).map((d) => Array.from({ length: 21 }, (_, i) => at(40 + i, d)))].map((l) => `M${l.join("L")}`).join("");
}
