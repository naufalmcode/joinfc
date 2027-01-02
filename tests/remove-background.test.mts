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

const white = [250, 250, 250, 255];
const auto = { auto: true, tolerance: 48, everywhere: false, trim: 0, picks: [] };

test("the background colour inside the logo goes too, when asked", () => {
  const data = picture(white);
  removeBackground(data, W, W, { ...auto, everywhere: true });
  assert.deepEqual([alpha(data, 0, 0), alpha(data, 4, 4), alpha(data, 2, 4)], [0, 0, 255]);
});

test("a tapped part is removed with everything of that colour joined to it", () => {
  const data = picture(white);
  // A tap on the ring, with the automatic removal off
  removeBackground(data, W, W, { ...auto, auto: false, picks: [{ x: 2.5 / W, y: 4.5 / W }] });
  assert.deepEqual([alpha(data, 2, 4), alpha(data, 6, 4), alpha(data, 0, 0), alpha(data, 4, 4)], [0, 0, 255, 255]);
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
