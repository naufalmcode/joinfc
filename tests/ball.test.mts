import test from "node:test";
import assert from "node:assert/strict";
import { drawBall, roll, START, type Turn } from "../src/lib/ball.ts";

/** Where the point that is on top of the ball goes. */
const top = (m: Turn) => [m[2], m[5], m[8]];
const UPRIGHT: Turn = [1, 0, 0, 0, 1, 0, 0, 0, 1];

test("the top of the ball moves the way the ball rolls, in every direction", () => {
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, -5]]) {
    const length = Math.hypot(dx, dy);
    const [x, y, z] = top(roll(UPRIGHT, (dx / length) * 0.3, (dy / length) * 0.3, 1));
    assert.ok(Math.abs(x - (dx / length) * Math.sin(0.3)) < 1e-9 && Math.abs(y - (dy / length) * Math.sin(0.3)) < 1e-9, `${dx},${dy}: ${x},${y}`);
    assert.ok(z > 0.9);
  }
});

test("it turns exactly as far as it rolls, and back again", () => {
  const round = roll(START, 2 * Math.PI * 3, 0, 3);
  round.forEach((n, i) => assert.ok(Math.abs(n - START[i]) < 1e-9, "once round is the same ball"));
  roll(roll(START, 4, -7, 3), -4, 7, 3).forEach((n, i) => assert.ok(Math.abs(n - START[i]) < 1e-9));
  assert.deepEqual(roll(START, 0, 0, 3), START);
});

test("the drawing stays inside the ball and changes as it rolls", () => {
  let m = START;
  const seen = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const { patches, seams } = drawBall(m, 3);
    assert.ok(patches.length > 40 && seams.length > 40 && !/NaN/.test(patches + seams));
    for (const [, x, y] of (patches + seams).matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) assert.ok(Math.hypot(+x, +y) <= 3.02, `${x} ${y}`);
    seen.add(patches);
    m = roll(m, 0.7, -0.4, 3);
  }
  assert.equal(seen.size, 40);
});
