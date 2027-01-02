import test from "node:test";
import assert from "node:assert/strict";
import { contrast, readableOnDark } from "../src/lib/readable-color.ts";

const CARD = "#1f2937";

test("a dark theme colour becomes light enough to read on the dark cards", () => {
  for (const c of ["#1e3a8a", "#000000", "#7f1d1d", "#14532d", "#16a34a"]) {
    assert.ok(contrast(readableOnDark(c), CARD) >= 4.5, `${c} -> ${readableOnDark(c)}`);
  }
  // Navy stays blue
  const [r, , b] = [1, 3, 5].map((i) => parseInt(readableOnDark("#1e3a8a").slice(i, i + 2), 16));
  assert.ok(b > r);
});

test("a colour that is already readable, or is not a colour code, stays as it is", () => {
  for (const c of ["#fbbf24", "#ffffff", "gold", ""]) assert.equal(readableOnDark(c), c);
});
