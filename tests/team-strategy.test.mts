import test from "node:test";
import assert from "node:assert/strict";
import { buildPositions, FORMATIONS, matchFormation, type GameType } from "../src/lib/formations.ts";
import { FUTSAL_FORMATIONS, positionsFromSlots } from "../src/lib/custom-formation.ts";
import { film, LEAST_FRAMES } from "../src/lib/match-engine.ts";
import { layoutTeam } from "../src/lib/pitch-layout.ts";
import { cleanStrategy, strategiesFor, strategyChapters, strategyName, suitedStrategies, STRATEGIES } from "../src/lib/team-strategy.ts";

const all: [GameType, string][] = [
  ...FORMATIONS.football.map((f): [GameType, string] => ["football", f.id]),
  ...FORMATIONS.miniSoccer.map((f): [GameType, string] => ["miniSoccer", f.id]),
  ...FUTSAL_FORMATIONS.map((f): [GameType, string] => ["futsal", f.id]),
];
const build = (type: GameType, id: string) => type === "futsal"
  ? positionsFromSlots("futsal", FUTSAL_FORMATIONS.find((f) => f.id === id)!.slots, [])
  : buildPositions(type, id, []);
const apart = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.4);
/** How far somebody is from the way between two places; Infinity when not beside it. */
function offLane(p: number[], a: number[], b: number[]) {
  const [vx, vy, dx, dy] = [b[0] - a[0], (b[1] - a[1]) * 1.4, p[0] - a[0], (p[1] - a[1]) * 1.4];
  const length = Math.hypot(vx, vy);
  const along = (dx * vx + dy * vy) / length;
  return along < 0.03 || along > length - 0.03 ? Infinity : Math.abs(dx * vy - dy * vx) / length;
}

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

test("every kind of game has its own strategies, and some that suit each formation", () => {
  assert.deepEqual([strategiesFor("futsal").length, strategiesFor("miniSoccer").length, strategiesFor("football").length], [6, 8, 11]);
  for (const [type, id] of all) {
    const list = suitedStrategies(build(type, id), type);
    assert.ok(list.length >= 2 && list.length < strategiesFor(type).length - 1, `${id}: ${list}`);
    assert.ok(list.every((s) => strategiesFor(type).includes(s)), `${id}: ${list}`);
  }
});

test("futsal has 5 players, mini soccer 7 to 9 and football 11, against as many opponents", () => {
  const sizes: Record<GameType, number[]> = { futsal: [5], miniSoccer: [7, 8, 9], football: [11] };
  for (const [type, id] of all) {
    const { steps } = strategyChapters(build(type, id), type, null, "id").chapters[0];
    assert.ok(sizes[type].includes(steps[0].mates.length), id);
    assert.equal(steps[0].foes.length, steps[0].mates.length, id);
  }
});

test("every strategy is played in every formation the way football is played", () => {
  const faults: string[] = [];
  for (const [type, id] of all) {
    const positions = build(type, id);
    const size = layoutTeam(positions, [], type).spots.length;
    for (const key of strategiesFor(type)) {
      const { chapters, labels } = strategyChapters(positions, type, key, "id");
      const english = strategyChapters(positions, type, key, "en").chapters;
      assert.equal(labels.length, size);
      assert.deepEqual(chapters.map((c) => c.key), ["hold", "attack", "lost", "defend"]);
      chapters.forEach((c, part) => c.steps.forEach((s, i) => {
        const at = `${type} ${id} ${key} ${c.key} ${i}`;
        const check = (ok: boolean, what: string) => { if (!ok) faults.push(`${at}: ${what}`); };
        for (const t of [c.texts[i], english[part].texts[i]]) check(t.length > 5 && t.length <= 110, "sentence");
        check(s.mates.length === size && s.foes.length === size, "players");
        const people = [...s.mates, ...s.foes];
        people.forEach((a, n) => {
          check(a[0] >= 0.03 && a[0] <= 0.97 && a[1] >= 0.03 && a[1] <= 0.97, `outside ${a}`);
          people.slice(n + 1).forEach((b) => check(apart(a, b) > 0.075, `on top ${a} ${b}`));
        });
        const holder = s.holder === "foe" ? s.foes[s.foe!] : s.mates[s.holder as number];
        check(s.goal ? s.ball[1] > 0.98 : apart(holder, s.ball) < 0.08, "the ball is with nobody");
        if (c.key === "hold") check(s.holder !== "foe" && !s.goal, "lost while keeping it");
        if (c.key === "lost") check((s.holder === "foe") === (i > 0) || i > 1, "the ball is ours first, then lost");
        if (c.key === "defend" && i === 0) check(s.holder === "foe", "they attack");
        if (c.key === "attack" && i === c.steps.length - 1) check(s.goal === "ours", "ends with a shot");
        const before = c.steps[i - 1];
        if (!before) return;
        // Nobody flies across the pitch
        s.mates.forEach((p, n) => check(apart(p, before.mates[n]) < (n === s.holder || s.runners?.includes(n) ? 0.5 : 0.42), `mate ${n} flies ${apart(p, before.mates[n]).toFixed(2)}`));
        s.foes.forEach((p, n) => check(apart(p, before.foes[n]) < 0.5, `foe ${n} flies ${apart(p, before.foes[n]).toFixed(2)}`));
        if (s.holder === "foe") return;
        // A pass or a shot has a free way
        if (s.goal || (before.holder !== "foe" && before.holder !== s.holder)) {
          const start = before.ball;
          s.foes.slice(0, s.goal ? -1 : undefined).forEach((p) => check(offLane(p, start, s.ball) > 0.035, "through an opponent"));
        }
        if (type === "football" && !s.goal) {
          const line = Math.max(s.ball[1], ...s.foes.slice(0, -1).map((p) => p[1]));
          s.mates.forEach((p) => check(p[1] <= line + 0.03, "offside"));
        }
      }));
    }
  }
  assert.deepEqual([faults.length, ...faults.slice(0, 25)], [0]);
});

test("the whole team drops when the opponent comes, the forwards too", () => {
  for (const [type, id] of all) {
    const { chapters } = strategyChapters(build(type, id), type, null, "id");
    const mean = (mates: number[][]) => mates.reduce((n, p) => n + p[1], 0) / mates.length;
    const attack = chapters[1].steps.at(-1)!.mates, defend = chapters[3].steps[2].mates;
    assert.ok(mean(defend) < mean(attack) - 0.15, id);
    assert.ok(Math.max(...defend.map((p) => p[1])) < 0.66, `${id}: somebody stays up front`);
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
  assert.notEqual(text("4-3-3 (Defend)", "CB", null as never), text("4-3-3 (Defend)", "ST", null as never));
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
    const positions = build(type, id);
    const { spots } = layoutTeam(positions, [], type);
    for (const key of strategiesFor(type)) for (const lang of ["id", "en"] as const) for (const me of spots.keys()) {
      for (const c of strategyChapters(positions, type, key, lang, me).chapters) {
        assert.equal(c.duties!.length, c.steps.length);
        assert.ok(c.duties!.every((d) => d.length > 5 && d.length <= 95 && !/undefined/.test(d)), `${type} ${id} ${key} ${me}: ${c.duties}`);
        assert.ok(type === "football" || !/offside|onside/i.test(c.duties!.join()), id);
        assert.ok(c.steps.every((s) => s.mine === me));
      }
    }
  }
  // Without a place of their own nobody is marked
  const plain = strategyChapters(buildPositions("football", "4-4-2", []), "football", "tiki", "id").chapters[0];
  assert.ok(plain.duties === undefined && plain.steps[0].mine === undefined);
});

test("the team video of the club's own tactics is about the whole team and keeps every rule", () => {
  const texts = (type: GameType, id: string) => strategyChapters(build(type, id), type, null, "id").chapters.flatMap((c) => c.texts).join("|");
  const football = texts("football", "4-3-3 (Defend)");
  for (const rule of [/teman yang kosong/i, /ruang kosong/i, /balik/i, /umpan pendek/i, /umpan jauh/i, /tembak/i, /offside/i, /50:50/, /senin kerja/i, /wasit/i]) assert.match(football, rule);
  for (const [type, id] of all) {
    const { chapters, labels } = strategyChapters(build(type, id), type, null, "id");
    const text = texts(type, id);
    assert.equal(/offside/i.test(text), type === "football", id);
    // Nobody is singled out, by name or by mark
    assert.ok(!/\bkamu\b/i.test(text) && !labels.some((l) => type !== "futsal" && new RegExp(`\\b${l}\\b`).test(text)), id);
    assert.ok(chapters.every((c) => !c.duties && c.steps.every((s) => s.mine === undefined && s.runner === undefined)), id);
  }
});

test("the film flows: many pictures, small movements, and the ball goes along until it is passed", () => {
  const faults: string[] = [];
  for (const [type, id] of all) for (const key of strategiesFor(type)) for (const c of strategyChapters(build(type, id), type, key, "id").chapters) {
    const frames = film(c.steps);
    const at = `${type} ${id} ${key} ${c.key}`;
    const check = (ok: boolean, what: string) => { if (!ok) faults.push(`${at}: ${what}`); };
    check(c.steps.length >= 3 && frames.length >= LEAST_FRAMES, `${frames.length} pictures`);
    check(new Set(frames.map((s) => s.line)).size === c.steps.length, "every sentence is shown");
    frames.forEach((s, i) => {
      const people = [...s.mates, ...s.foes];
      people.forEach((a, n) => people.slice(n + 1).forEach((b) => check(apart(a, b) > 0.07, `${i} on top ${a} ${b}`)));
      const holder = s.holder === "foe" ? s.foes[s.foe!] : s.mates[s.holder as number];
      check(!!s.goal || apart(holder, s.ball) < 0.1, `${i} the ball is with nobody`);
      const before = frames[i - 1];
      if (!before) return;
      s.mates.forEach((p, n) => check(apart(p, before.mates[n]) < 0.3, `${i} mate ${n} jumps ${apart(p, before.mates[n]).toFixed(2)}`));
      if (s.holder !== "foe" && before.holder !== "foe" && (s.goal || s.holder !== before.holder)) {
        s.foes.slice(0, s.goal ? -1 : undefined).forEach((p) => check(offLane(p, before.ball, s.ball) > 0.035, `${i} through an opponent`));
      }
    });
  }
  assert.deepEqual([faults.length, ...faults.slice(0, 20)], [0]);
});
