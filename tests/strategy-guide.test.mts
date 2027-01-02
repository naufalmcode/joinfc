import test from "node:test";
import assert from "node:assert/strict";
import { strategyTips } from "../src/lib/strategy-guide.ts";

test("offside is only explained for football", () => {
  const keys = (type: string | null) => strategyTips(type, "id").map((t) => t.key);
  assert.ok(keys("football").includes("offside"));
  for (const type of ["futsal", "miniSoccer", null]) assert.ok(!keys(type).includes("offside"), String(type));
  assert.equal(keys("football").length, 7);
});

test("every movement has a sentence, people are apart and the ball is where it should be", () => {
  for (const lang of ["id", "en"] as const) for (const tip of strategyTips("football", lang)) {
    assert.equal(tip.texts.length, tip.steps.length, tip.key);
    tip.steps.forEach((s, i) => {
      const at = `${tip.key} ${i}`;
      assert.ok(tip.texts[i].length > 5 && tip.texts[i].length <= 110, at);
      const people = [s.me, ...s.mates, ...s.foes];
      assert.equal(people.length, 9, at);
      people.forEach((a, n) => people.slice(n + 1).forEach((b) => assert.ok(Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.4) > 0.06, `${at}: ${a} on ${b}`)));
      if (s.goal) assert.ok(s.ball[1] > 0.98, at);
    });
  }
});

test("the offside tip shows the player beyond, then level with the last defender", () => {
  const { steps } = strategyTips("football", "id").find((t) => t.key === "offside")!;
  const line = (s: (typeof steps)[number]) => Math.max(...s.foes.slice(0, -1).map(([, y]) => y));
  assert.ok(steps[0].me[1] > line(steps[0]) && steps[0].zone === "danger");
  assert.ok(steps[1].me[1] <= line(steps[1]));
  // Onside at the moment of the pass
  assert.ok(steps[2].me[1] <= line(steps[2]));
});
