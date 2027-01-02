// Where a team and its opponents stand in the animations.
// Pure functions only, no "@/" imports, so the tests can load this file.
import type { Point } from "./position-guide.ts";

/** Who gets the ball or runs, found by where they stand so that it works for every formation. */
export type Who = "keeper" | "back" | "fullback" | "mid" | "mid2" | "wing" | "farWing" | "front" | "front2";

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export const apart = (a: Point, b: Point) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.4);

/** The players by where they stand, whatever their positions are called. */
export function squad(home: Point[]) {
  const all = home.map((_, i) => i);
  const keeper = all.reduce((a, b) => (home[b][1] < home[a][1] ? b : a));
  const field = all.filter((i) => i !== keeper).sort((a, b) => home[a][1] - home[b][1]);
  const bottom = home[field[0]][1];
  const top = home[field[field.length - 1]][1];
  const back = field.filter((i) => home[i][1] <= bottom + 0.06);
  const front = field.filter((i) => home[i][1] >= top - 0.05 && !back.includes(i));
  const mid = field.filter((i) => !back.includes(i) && !front.includes(i));
  const first = (...lists: number[][]) => lists.find((l) => l.length > 0)!;
  const by = (list: number[], score: (p: Point) => number) => [...list].sort((a, b) => score(home[a]) - score(home[b]));
  const central = (p: Point) => Math.abs(p[0] - 0.5);

  const fronts = by(first(front, mid, back), central);
  const striker = fronts[0];
  const rest = field.filter((i) => i !== striker);
  // Somebody who starts on the right, as far forward as there is
  const side = (sign: 1 | -1, list: number[]) => by(list.filter((i) => (home[i][0] - 0.5) * sign > 0.2), (p) => -p[1])[0];
  const wing = side(1, rest) ?? by(rest, (p) => -p[0])[0];
  const farWing = side(-1, rest) ?? by(rest.filter((i) => i !== wing), (p) => p[0])[0];
  const mids = by(mid.filter((i) => i !== wing && i !== farWing && i !== striker), (p) => central(p) + p[1]);
  const backs = by(back.filter((i) => i !== wing && i !== farWing), central);
  const others = rest.filter((i) => i !== wing && i !== farWing);
  const middle = first(mids, backs, others);
  const defender = first(backs.filter((i) => i !== middle[0]), others, rest)[0];
  const spare = others.filter((i) => i !== middle[0] && i !== defender);
  const who: Record<Who, number> = {
    keeper, back: defender, mid: middle[0], mid2: middle[1] ?? spare[0] ?? farWing, wing, farWing, front: striker,
    front2: fronts[1] ?? striker, fullback: by(back.filter((i) => i !== wing && i !== defender), (p) => -p[0])[0] ?? defender,
  };
  return { who, keeper, bottom, top, back, front };
}

/** Their seven who matter: the one at the ball first, their keeper last. */
export function opponents(ball: Point, theirs: boolean, deep: number): Point[] {
  const nearest: Point = theirs ? ball : [clamp(ball[0] + 0.02, 0.1, 0.9), Math.min(ball[1] + 0.13, 0.86)];
  const middle = theirs ? clamp(ball[1] + 0.1, 0.4, 0.74) : deep - 0.16;
  return [nearest, [0.3, middle], [0.7, middle], [0.26, deep], [0.5, deep + 0.01], [0.74, deep], [0.5, 0.965]];
}

/** Moves people off each other, and opponents out of the way of a pass. */
export function separate(mates: Point[], foes: Point[], fixed: Set<number>, pass: [Point, Point] | null) {
  const people = [...mates, ...foes].map((p): Point => [...p]);
  const last = people.length - 1;
  const isFoe = (i: number) => i >= mates.length;
  // How easily somebody gives way
  const give = (i: number) => (i === last || fixed.has(i) ? 0 : isFoe(i) ? 4 : 1);
  for (let round = 0; round < 200; round++) {
    let moved = false;
    for (let a = 0; a < people.length; a++) for (let b = a + 1; b < people.length; b++) {
      const gap = apart(people[a], people[b]);
      const total = give(a) + give(b);
      if (gap >= 0.1 || total === 0) continue;
      moved = true;
      // Two on the same spot step aside along the width
      const dx = gap < 0.005 ? 1 : (people[b][0] - people[a][0]) / gap;
      const dy = gap < 0.005 ? 0.2 : ((people[b][1] - people[a][1]) * 1.4) / gap;
      const push = (0.102 - gap) / total;
      people[a] = [people[a][0] - dx * push * give(a), people[a][1] - (dy * push * give(a)) / 1.4];
      people[b] = [people[b][0] + dx * push * give(b), people[b][1] + (dy * push * give(b)) / 1.4];
    }
    if (pass && round < 120) {
      const [[x1, y1], [x2, y2]] = pass;
      const [vx, vy] = [x2 - x1, (y2 - y1) * 1.4];
      const length = Math.hypot(vx, vy);
      for (let i = mates.length; i < last; i++) {
        const [px, py] = [people[i][0] - x1, (people[i][1] - y1) * 1.4];
        const along = length ? (px * vx + py * vy) / length : 0;
        const off = length ? (px * vy - py * vx) / length : 1;
        if (along < 0 || along > length || Math.abs(off) >= 0.07) continue;
        moved = true;
        const push = (0.072 - Math.abs(off)) * (off < 0 ? -1 : 1);
        people[i] = [people[i][0] + (vy / length) * push, people[i][1] - ((vx / length) * push) / 1.4];
      }
    }
    for (let i = 0; i < last; i++) people[i] = [clamp(people[i][0], 0.05, 0.95), clamp(people[i][1], 0.04, isFoe(i) ? 0.9 : 0.92)];
    if (!moved) break;
  }
  return { mates: people.slice(0, mates.length), foes: people.slice(mates.length) };
}
