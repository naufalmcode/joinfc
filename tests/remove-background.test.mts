import test from "node:test";
import assert from "node:assert/strict";
import { removeBackground } from "../src/lib/remove-background.ts";

const W = 9;
/** A white square with a red ring, and white inside the ring. */
function picture(background: number[]) {
  const data = new Uint8ClampedArray(W * W * 4);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const ring = Math.max(Math.abs(x - 4), Math.abs(y - 4)) === 2;
    data.set(ring ? [220, 0, 0, 255] : background, (y * W + x) * 4);
  }
  return data;
}
const alpha = (data: Uint8ClampedArray, x: number, y: number) => data[(y * W + x) * 4 + 3];

test("only the background around the logo goes, not the same colour inside it", () => {
  const data = picture([250, 250, 250, 255]);
  removeBackground(data, W, W);
  assert.deepEqual([alpha(data, 0, 0), alpha(data, 8, 4), alpha(data, 2, 4), alpha(data, 4, 4)], [0, 0, 255, 255]);
});

test("a picture without one plain background stays as it is", () => {
  const data = new Uint8ClampedArray(W * W * 4).map((_, i) => (i % 4 === 3 ? 255 : (i * 37) % 256));
  const before = data.slice();
  removeBackground(data, W, W);
  assert.deepEqual(data, before);
});
