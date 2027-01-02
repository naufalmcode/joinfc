import test from "node:test";
import assert from "node:assert/strict";
import { buildPositions, FORMATIONS, matchFormation, type GameType } from "../src/lib/formations.ts";
import { layoutTeam } from "../src/lib/pitch-layout.ts";
import { cleanStrategy, strategyChapters, strategyName, suitedStrategies, STRATEGIES } from "../src/lib/team-strategy.ts";

const all: [GameType, string][] = [
  ...FORMATIONS.football.map((f): [GameType, string] => ["football", f.id]),
  ...FORMATIONS.miniSoccer.map((f): [GameType, string] => ["miniSoccer", f.id]), ["futsal", "5"],
];

test("the 29 formations of FC 27 are there, each with a shape of its own", () => {
  const ids = FORMATIONS.football.map((f) => f.id);
  assert.equal(ids.filter((id) => id !== "3-5-2 (Wing Back)").length, 29);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.equal(matchFormation("football", buildPositions("football", id, [])), id);
});

test("two CDM with a CM is 4-3-3 (Defend), with a CAM it is 4-2-1-3", () => {
  const shape = (middle: string) => [["kiper", 1], ["cb", 2], ["rb", 1], ["lb", 1], ["cdm", 2], [middle, 1], ["rw", 1], ["lw", 1], ["st", 1]]
    .map(([role, perTeam]) => ({ id: role as string, role: role as string, name: role as string, perTeam: perTeam as number }));
  assert.equal(matchFormation("football", shape("cm")), "4-3-3 (Defend)");
  assert.equal(matchFormation("football", shape("cam")), "4-2-1-3");
});

test("an unknown or missing strategy is the club's own", () => {
  for (const v of [null, undefined, "", "x", 1]) assert.equal(cleanStrategy(v), null);
  assert.equal(cleanStrategy("gegenpress"), "gegenpress");
  assert.equal(strategyName(null, "id"), "Strategi Join FC");
  const own = strategyChapters(buildPositions("football", "4-4-2", []), "football", null, "id");
  assert.deepEqual(own.chapters.map((c) => c.key), ["hold", "attack", "lost", "defend"]);
});

test("every formation has strategies that suit it", () => {
  for (const f of FORMATIONS.football) {
    const list = suitedStrategies(buildPositions("football", f.id, []));
    assert.ok(list.length >= 2 && list.length < STRATEGIES.length - 1, `${f.id}: ${list}`);
  }
});

test("every strategy is animated for every formation, with the whole team and nobody on top of another", () => {
  for (const [type, id] of all) {
    const positions = buildPositions(type, id, []);
    const size = layoutTeam(positions, [], type).spots.length;
    for (const key of STRATEGIES) for (const lang of ["id", "en"] as const) {
      const { chapters, labels } = strategyChapters(positions, type, key, lang);
      assert.equal(labels.length, size);
      assert.deepEqual(chapters.map((c) => c.key), ["hold", "attack", "lost", "defend"]);
      // Keeping the ball means that the other team never has it
      assert.ok(chapters[0].steps.every((s) => s.holder !== "foe" && !s.goal));
      for (const c of chapters) c.steps.forEach((s, i) => {
        const at = `${type} ${id} ${key} ${c.key} ${i}`;
        assert.ok(c.texts[i].length > 5 && c.texts[i].length <= 110, at);
        assert.equal(s.mates.length, size, at);
        const people = [...s.mates, ...s.foes];
        people.forEach((a, n) => {
          assert.ok(a[0] >= 0.03 && a[0] <= 0.97 && a[1] >= 0.03 && a[1] <= 0.97, `${at}: ${a}`);
          people.slice(n + 1).forEach((b) => assert.ok(Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.4) > 0.075, `${at}: ${a} on ${b}`));
        });
        // The ball changes hands between two steps, or stays; the one who has it is not the keeper in attack
        if (c.key === "attack" && i > 0) assert.notEqual(s.holder, "foe", at);
        if ((c.key === "lost" || c.key === "defend") && i === 0) assert.equal(s.holder, "foe", at);
      });
    }
  }
});

test("the strategies really differ: pressing is high, parking the bus is deep", () => {
  const positions = buildPositions("football", "4-3-3 (Defend)", []);
  const height = (key: (typeof STRATEGIES)[number]) => {
    const mates = strategyChapters(positions, "football", key, "id").chapters.find((c) => c.key === "defend")!.steps[0].mates;
    return mates.reduce((n, [, y]) => n + y, 0) / mates.length;
  };
  assert.ok(height("gegenpress") > height("control") - 0.001 && height("control") > height("fluid") && height("fluid") > height("park"));
});

test("the player is told what to do, by position, formation and strategy", () => {
  const duties = (formation: string, label: string, key: (typeof STRATEGIES)[number]) => {
    const positions = buildPositions("football", formation, []);
    const me = layoutTeam(positions, [], "football").spots.findIndex((s) => s.label === label);
    return strategyChapters(positions, "football", key, "id", me).chapters.flatMap((c) => c.duties ?? []);
  };
  const text = (...args: Parameters<typeof duties>) => duties(...args).join("|");
  assert.notEqual(text("4-3-3 (Defend)", "CB", "gegenpress"), text("4-3-3 (Defend)", "ST", "gegenpress"));
  assert.notEqual(text("4-3-3 (Defend)", "CM", "gegenpress"), text("4-3-3 (Defend)", "CM", "park"));
  // Another formation means other movements for the same position
  const path = (formation: string) => {
    const positions = buildPositions("football", formation, []);
    const me = layoutTeam(positions, [], "football").spots.findIndex((s) => s.label === "CM");
    return JSON.stringify(strategyChapters(positions, "football", "wing", "id", me).chapters.flatMap((c) => c.steps.map((s) => s.mates[me])));
  };
  assert.notEqual(path("4-3-3 (Defend)"), path("3-4-1-2"));
  // Whoever has the ball is told so, and the one who scores too
  assert.match(text("4-3-3 (Defend)", "ST", "tiki"), /Kamu yang menyelesaikan/);
  for (const [type, id] of all) {
    const positions = buildPositions(type, id, []);
    const { spots } = layoutTeam(positions, [], type);
    for (const key of STRATEGIES.filter((s) => s !== "joinfc")) for (const lang of ["id", "en"] as const) for (const me of spots.keys()) {
      for (const c of strategyChapters(positions, type, key, lang, me).chapters) {
        assert.equal(c.duties!.length, c.steps.length);
        assert.ok(c.duties!.every((d) => d.length > 5 && d.length <= 90 && !/undefined/.test(d)), `${type} ${id} ${key} ${me}`);
        assert.ok(c.steps.every((s) => s.mine === me));
      }
    }
  }
  // Without a place of their own nobody is marked
  const plain = strategyChapters(buildPositions("football", "4-4-2", []), "football", "tiki", "id").chapters[0];
  assert.ok(plain.duties === undefined && plain.steps[0].mine === undefined);
});

test("the team video of the club's own tactics is about the whole team and keeps every rule", () => {
  const texts = (type: GameType, id: string) => strategyChapters(buildPositions(type, id, []), type, null, "id").chapters.flatMap((c) => c.texts).join("|");
  const football = texts("football", "4-3-3 (Defend)");
  for (const rule of [/teman yang kosong/i, /ruang kosong/i, /balik/i, /umpan pendek/i, /umpan jauh/i, /tembak/i, /offside/i, /50:50/, /senin kerja/i, /wasit/i]) assert.match(football, rule);
  for (const [type, id] of all) {
    const { chapters, labels } = strategyChapters(buildPositions(type, id, []), type, null, "id");
    const text = texts(type, id);
    assert.equal(/offside/i.test(text), type === "football", id);
    // Nobody is singled out, by name or by mark
    assert.ok(!/\bkamu\b/i.test(text) && !labels.some((l) => new RegExp(`\\b${l}\\b`).test(text)), id);
    assert.ok(chapters.every((c) => !c.duties && c.steps.every((s) => s.mine === undefined && s.runner === undefined)), id);
  }
});

test("the club's own tactics are played in the formation, by the player who watches", () => {
  for (const [type, id] of all) {
    const positions = buildPositions(type, id, []);
    const { spots } = layoutTeam(positions, [], type);
    for (const lang of ["id", "en"] as const) for (const me of spots.keys()) {
      const { chapters, labels } = strategyChapters(positions, type, null, lang, me);
      assert.equal(labels.length, spots.length);
      assert.equal(chapters.some((c) => c.key === "offside"), type === "football");
      for (const c of chapters) c.steps.forEach((s, i) => {
        const at = `${type} ${id} ${c.key} ${i} me ${me}`;
        assert.equal(c.steps.length, c.texts.length, at);
        assert.ok(c.texts[i].length > 5 && c.texts[i].length <= 120 && !c.texts[i].includes("undefined"), at);
        assert.equal(s.mates.length, spots.length, at);
        assert.equal(s.mine, me, at);
        assert.ok(c.duties![i].length > 5 && c.duties![i].length <= 110, at);
        const people = [...s.mates, ...s.foes];
        people.forEach((a, n) => {
          assert.ok(a[0] >= 0.03 && a[0] <= 0.97 && a[1] >= 0.03 && a[1] <= 0.97, `${at}: ${a}`);
          people.slice(n + 1).forEach((b) => assert.ok(Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.4) > 0.075, `${at}: ${a} on ${b}`));
        });
      });
      const offside = chapters.find((c) => c.key === "offside");
      if (offside) {
        const line = (n: number) => Math.max(...offside.steps[n].foes.slice(0, -1).map((p) => p[1]));
        const most = (n: number) => Math.max(...offside.steps[n].mates.map((p) => p[1]));
        assert.ok(most(0) > line(0) + 0.05 && most(1) <= line(1), `${id} offside ${most(1)} ${line(1)}`);
      }
    }
  }
});
