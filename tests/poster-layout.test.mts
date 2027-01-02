import test from "node:test";
import assert from "node:assert/strict";
import { cropFor, flowRows, photoCells, POSTER_LAYOUTS, POSTER_SIZES, posterScale } from "../src/lib/poster-layout.ts";

test("sizes for feed, square, story and landscape", () => {
  assert.deepEqual(POSTER_SIZES.map((s) => [s.id, s.width, s.height]),
    [["feed", 1080, 1350], ["square", 1080, 1080], ["story", 1080, 1920], ["landscape", 1920, 1080]]);
});

test("every layout fills the poster with one cell per photo, without overlap", () => {
  for (const layout of POSTER_LAYOUTS) for (const count of [1, 2, 3, 4]) {
    const cells = photoCells(layout, count, 1200, 900);
    assert.equal(cells.length, count, `${layout} ${count}`);
    assert.equal(cells.reduce((sum, c) => sum + c.w * c.h, 0), 1200 * 900, `${layout} ${count}`);
    for (const [i, a] of cells.entries()) for (const b of cells.slice(i + 1)) {
      assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${layout} ${count}`);
    }
  }
  assert.deepEqual(photoCells("columns", 0, 100, 100), []);
});

test("the big layout gives the first photo most room", () => {
  const [first, second] = photoCells("big", 3, 1000, 1000);
  assert.deepEqual([first.w, first.h, second.w, second.h], [1000, 600, 500, 400]);
});

test("a photo is cut to its cell, moved and zoomed without leaving gaps", () => {
  // A wide photo in a square cell: 0 shows the left edge, 100 the right one
  assert.deepEqual(cropFor(200, 100, 50, 50, { zoom: 1, x: 50, y: 50 }), { sx: 50, sy: 0, sw: 100, sh: 100 });
  assert.deepEqual(cropFor(200, 100, 50, 50, { zoom: 1, x: 0, y: 50 }), { sx: 0, sy: 0, sw: 100, sh: 100 });
  assert.deepEqual(cropFor(200, 100, 50, 50, { zoom: 2, x: 100, y: 100 }), { sx: 150, sy: 50, sw: 50, sh: 50 });
});

test("the resolution is kept, raised or lowered, within what a phone can draw", () => {
  const photo = { width: 4000, height: 5000, zoom: 1, x: 50, y: 50 };
  assert.deepEqual(["0.5", "1", "1.5", "2"].map((c) => posterScale(c, "big", [photo], 1080, 1350)), [0.5, 1, 1.5, 2]);
  // As sharp as the photo, never below the usual size
  assert.ok(Math.abs(posterScale("photo", "big", [{ ...photo, width: 2160, height: 2700 }], 1080, 1350) - 2) < 0.001);
  assert.equal(posterScale("photo", "big", [{ ...photo, width: 400, height: 500 }], 1080, 1350), 1);
  assert.equal(posterScale("photo", "big", [], 1080, 1350), 1);
  const scale = posterScale("photo", "big", [{ ...photo, width: 12000, height: 15000 }], 1080, 1350);
  assert.ok(1080 * 1350 * scale * scale <= 16_000_001 && scale > 3);
});

test("sponsors stand side by side in the middle, and take another row when one is full", () => {
  // x is the left edge of each, counted from the middle of the poster
  assert.deepEqual(flowRows([200], 1000, 40), [{ x: -100, row: 0 }]);
  assert.deepEqual(flowRows([200, 300], 1000, 40), [{ x: -270, row: 0 }, { x: -30, row: 0 }]);
  assert.deepEqual(flowRows([600, 500, 300], 1000, 40), [{ x: -300, row: 0 }, { x: -420, row: 1 }, { x: 120, row: 1 }]);
  // One that is too wide still gets its own row
  assert.deepEqual(flowRows([1200], 1000, 40), [{ x: -600, row: 0 }]);
  assert.deepEqual(flowRows([], 1000, 40), []);
});
