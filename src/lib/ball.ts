// A real round football, seen from above: 12 black patches and the seams between
// the white ones. It is turned in space, so it can roll in any direction.

type Vec = [number, number, number];
/** How the ball is turned: a rotation matrix, row by row. */
export type Turn = [number, number, number, number, number, number, number, number, number];

const unit = ([x, y, z]: Vec): Vec => { const n = Math.hypot(x, y, z); return [x / n, y / n, z / n]; };
const between = (a: Vec, b: Vec, t: number): Vec => unit([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// A football is a twenty-sided shape with its 12 corners cut off
const G = (1 + Math.sqrt(5)) / 2;
const CORNERS: Vec[] = [-1, 1].flatMap((a) => [-G, G].flatMap((b): Vec[] => [[0, a, b], [a, b, 0], [b, 0, a]])).map(unit);
const neighbours = (c: Vec) => CORNERS.filter((o) => o !== c && dot(o, c) > 0.4);
const PATCHES = CORNERS.map((centre) => {
  const side = unit(cross(centre, neighbours(centre)[0]));
  const up = cross(centre, side);
  const corners = neighbours(centre).map((o) => between(centre, o, 0.34)).sort((a, b) => Math.atan2(dot(a, up), dot(a, side)) - Math.atan2(dot(b, up), dot(b, side)));
  // Extra points so that the edges bend with the ball
  return { centre, edge: corners.flatMap((a, i) => [0, 1 / 3, 2 / 3].map((t) => between(a, corners[(i + 1) % 5], t))) };
});
const SEAMS = CORNERS.flatMap((a, i) => neighbours(a).filter((b) => CORNERS.indexOf(b) > i).map((b) => [0.34, 0.45, 0.55, 0.66].map((t) => between(a, b, t))));

const turn = (m: Turn, [x, y, z]: Vec): Vec => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];

/** The ball after rolling this far over the ground (y goes down, as on a screen). */
export function roll(m: Turn, dx: number, dy: number, radius: number): Turn {
  const far = Math.hypot(dx, dy);
  if (far === 0) return m;
  const [x, y] = [-dy / far, dx / far];
  const [c, s] = [Math.cos(far / radius), Math.sin(far / radius)];
  const r: Turn = [c + x * x * (1 - c), x * y * (1 - c), y * s, x * y * (1 - c), c + y * y * (1 - c), -x * s, -y * s, x * s, c];
  return [0, 3, 6].flatMap((row) => [0, 1, 2].map((col) => r[row] * m[col] + r[row + 1] * m[col + 3] + r[row + 2] * m[col + 6])) as Turn;
}

/** A little tilted, so that it starts with a few patches in sight. */
export const START: Turn = roll([1, 0, 0, 0, 1, 0, 0, 0, 1], 0.5, 0.35, 1);

/** The paths of what can be seen of the patches and the seams. */
export function drawBall(m: Turn, radius: number): { patches: string; seams: string } {
  // What is just over the edge is drawn on the edge
  const point = ([x, y, z]: Vec) => { const k = radius / (z < 0 ? Math.hypot(x, y) : 1); return `${(x * k).toFixed(2)} ${(y * k).toFixed(2)}`; };
  const path = (points: Vec[]) => `M${points.map(point).join("L")}`;
  const patches = PATCHES.map(({ edge }) => edge.map((p) => turn(m, p))).filter((edge) => edge.some((p) => p[2] > 0));
  const seams = SEAMS.map((seam) => seam.map((p) => turn(m, p))).filter((seam) => seam.every((p) => p[2] > 0));
  return { patches: patches.map((edge) => `${path(edge)}Z`).join(""), seams: seams.map(path).join("") };
}
