import test from "node:test";
import assert from "node:assert/strict";
import { ERASED, removeBackground, RESTORED, selectColour, stroke } from "../src/lib/remove-background.ts";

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

const white = [250, 250, 250, 255];
const auto = { auto: true, tolerance: 48, everywhere: false, trim: 0 };

test("the background colour inside the logo goes too, when asked", () => {
  const data = picture(white);
  removeBackground(data, W, W, { ...auto, everywhere: true });
  assert.deepEqual([alpha(data, 0, 0), alpha(data, 4, 4), alpha(data, 2, 4)], [0, 0, 255]);
});

test("one tap selects everything of that colour joined to it, or all over the picture", () => {
  const data = picture(white);
  const at = (mask: Uint8Array, x: number, y: number) => mask[y * W + x];
  const ring = selectColour(data, W, W, 2, 4, 48, false);
  assert.deepEqual([at(ring, 2, 4), at(ring, 6, 4), at(ring, 0, 0), at(ring, 4, 4)], [1, 1, 0, 0]);
  const middle = selectColour(data, W, W, 4, 4, 48, false);
  assert.deepEqual([at(middle, 4, 4), at(middle, 0, 0)], [1, 0]);
  const everywhere = selectColour(data, W, W, 4, 4, 48, true);
  assert.deepEqual([at(everywhere, 4, 4), at(everywhere, 0, 0), at(everywhere, 2, 4)], [1, 1, 0]);
  // What is gone already cannot be selected
  data[(4 * W + 4) * 4 + 3] = 0;
  assert.equal(selectColour(data, W, W, 4, 4, 48, false).some(Boolean), false);
});

test("a stroke is as wide as the tool and has no gaps", () => {
  const hand = new Uint8Array(W * W);
  const box = stroke(hand, W, W, [0, 4], [8, 4], 1, ERASED);
  for (let x = 0; x < W; x++) assert.deepEqual([2, 3, 4, 5, 6].map((y) => hand[y * W + x]), [0, 1, 1, 1, 0]);
  assert.deepEqual(box, { x: 0, y: 3, width: 9, height: 3 });
  const big = new Uint8Array(W * W);
  stroke(big, W, W, [4, 4], [4, 4], 3, ERASED);
  assert.ok(big.reduce((a, b) => a + b) > 20);
  // Outside the picture nothing happens
  assert.deepEqual(stroke(new Uint8Array(W * W), W, W, [-50, -50], [-40, -50], 2, ERASED), { x: 0, y: 0, width: 0, height: 0 });
});

test("work by hand goes before the other settings: erased goes, restored comes back", () => {
  const data = picture(white);
  const hand = new Uint8Array(W * W);
  hand[4 * W + 2] = ERASED;
  hand[0] = RESTORED;
  removeBackground(data, W, W, auto, hand);
  assert.deepEqual([alpha(data, 2, 4), alpha(data, 0, 0), alpha(data, 1, 0), alpha(data, 6, 4)], [0, 255, 0, 255]);
});

test("a higher tolerance takes colours further from the background", () => {
  const nearWhite = (tolerance: number) => {
    const data = picture(white);
    data.set([200, 200, 200, 255], (4 * W + 4) * 4);
    removeBackground(data, W, W, { ...auto, tolerance, everywhere: true });
    return alpha(data, 4, 4);
  };
  assert.deepEqual([nearWhite(48), nearWhite(100)], [255, 0]);
});

test("trimming takes a rim off the edge of what is left", () => {
  const data = picture(white);
  removeBackground(data, W, W, { ...auto, everywhere: true, trim: 1 });
  // The one pixel wide ring is all rim
  assert.deepEqual([alpha(data, 2, 4), alpha(data, 6, 6)], [0, 0]);
});
