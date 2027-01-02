import test from "node:test";
import assert from "node:assert/strict";
import { loadPercent } from "../src/lib/load-progress.ts";

test("the percentage rises with time and with every answer, and never claims to be done", () => {
  assert.equal(loadPercent(0, 1, 0), 0);
  assert.ok(loadPercent(0, 1, 2000) > loadPercent(0, 1, 500));
  assert.ok(loadPercent(5, 6, 100) > loadPercent(1, 6, 100));
  assert.ok(loadPercent(0, 1, 600_000) <= 95);
  assert.ok(loadPercent(6, 6, 600_000) <= 95);
});
