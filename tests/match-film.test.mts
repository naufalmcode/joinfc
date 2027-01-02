import test from "node:test";
import assert from "node:assert/strict";
import { buildPositions, FORMATIONS, type GameType } from "../src/lib/formations.ts";
import { FPS, film, LOFTED, netLines, type Film } from "../src/lib/match-film.ts";
import type { Step } from "../src/lib/position-guide.ts";
import { layoutTeam } from "../src/lib/pitch-layout.ts";
import { buildGuide } from "../src/lib/position-guide.ts";
import { strategiesFor, strategyChapters } from "../src/lib/team-strategy.ts";

// A part of all videos per file run: FILM_PART=0/3 and so on; everything without it
const [part, parts] = (process.env.FILM_PART ?? "0/1").split("/").map(Number);
const videos: { at: string; steps: Step[]; texts: string[] }[] = [];
const all: [GameType, string][] = [
  ...FORMATIONS.football.map((f): [GameType, string] => ["football", f.id]), ...FORMATIONS.miniSoccer.map((f): [GameType, string] => ["miniSoccer", f.id]),
];
all.forEach(([type, id], n) => {
  if (n % parts !== part) return;
  const positions = buildPositions(type, id, []);
  for (const key of strategiesFor(type)) for (const c of strategyChapters(positions, type, key, "id").chapters) videos.push({ at: `${type} ${id} ${key} ${c.key}`, steps: c.steps, texts: c.texts });
  // Every place of the formation and every strategy, by turns; FILM_ALL=1 takes all of them together
  layoutTeam(positions, [], type).spots.forEach((spot, place) => strategiesFor(type).forEach((key, j) => {
    if (!process.env.FILM_ALL && (place + j + n) % 4 !== 0) return;
    const p = positions.find((q) => q.name === spot.label)!;
    for (const s of buildGuide(positions, p.id, type, place, key)!.scenes) videos.push({ at: `${type} ${id} ${place} ${p.name} ${key} ${s.key}`, steps: s.steps, texts: [] });
  }));
});
const films = videos.map((v) => ({ ...v, film: film(v.steps, v.steps.map(() => 3.6)) }));
const gap = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.4);
const report = (faults: string[]) => assert.deepEqual([faults.length, ...faults.slice(0, 25)], [0]);
/** Pictures where nothing starts again. */
const cuts = (f: Film, steps: Step[]) => new Set(f.lines.flatMap((l, i) => (steps[i].replay ? [Math.round(l.start * FPS)] : [])));

test("everybody runs like a person: no jumps, no sudden turns, nobody through another", () => {
  const faults: string[] = [];
  let overlaps = 0, pictures = 0;
  for (const { at, film: f, steps } of films) {
    const cut = cuts(f, steps);
    for (let i = 1; i < f.people.length; i++) {
      pictures++;
      f.people[i].forEach((p, n) => {
        if (cut.has(i)) return;
        const speed = gap(p, f.people[i - 1][n]) * FPS;
        if (speed > 0.34) faults.push(`${at} ${i}: ${n} runs ${speed.toFixed(2)}`);
        if (i < 2 || cut.has(i - 1)) return;
        const [a, b] = [f.people[i - 2][n], f.people[i - 1][n]];
        const change = Math.hypot(p[0] - 2 * b[0] + a[0], (p[1] - 2 * b[1] + a[1]) * 1.4) * FPS * FPS;
        if (change > 1.6) faults.push(`${at} ${i}: ${n} jerks ${change.toFixed(2)}`);
      });
      if (i % 4 === 0) f.people[i].forEach((a, n) => f.people[i].slice(n + 1).forEach((b) => { if (gap(a, b) < 0.05) overlaps++; }));
    }
  }
  report(faults);
  assert.ok(overlaps < pictures * 0.01, `${overlaps} of ${pictures}`);
});

test("the ball is at somebody's feet or on its way, never anywhere else", () => {
  const faults: string[] = [];
  for (const { at, film: f, steps } of films) {
    const cut = cuts(f, steps);
    f.ball.forEach((b, i) => {
      const t = i / FPS;
      const flying = f.moves.some((m) => m.land !== undefined && t >= m.release - 0.06 && t <= m.land + 0.06);
      const inGoal = f.moves.some((m) => m.kind === "shot" && t >= m.land!);
      if (!flying && !inGoal && !f.people[i].some((p) => gap(p, b) < 0.08)) faults.push(`${at} ${i}: nobody's ball`);
      if (i && !cut.has(i) && gap(b, f.ball[i - 1]) * FPS > 1.9) faults.push(`${at} ${i}: the ball jumps ${(gap(b, f.ball[i - 1]) * FPS).toFixed(2)}`);
    });
  }
  report(faults);
});

test("balls along the ground go between the opponents, high ones over them", () => {
  const faults: string[] = [];
  let seen = 0;
  for (const { at, film: f } of films) for (const m of f.moves) {
    if (m.land === undefined || m.kind === "lost" || m.kind === "steal" || m.theirs) continue;
    seen++;
    for (let i = Math.ceil(m.release * FPS); i <= Math.floor(m.land * FPS); i++) {
      const foes = f.people[i].slice(f.mates, m.kind === "shot" ? -1 : undefined);
      for (const p of foes) if (gap(p, f.ball[i]) < 0.055 && f.ball[i][2] < 0.3) faults.push(`${at} ${m.kind} ${i}: hits an opponent ${gap(p, f.ball[i]).toFixed(3)}`);
    }
    const top = Math.max(...f.ball.slice(Math.ceil(m.release * FPS), Math.floor(m.land * FPS) + 1).map((b) => b[2]));
    if (LOFTED.includes(m.kind) !== top > 0.4) faults.push(`${at} ${m.kind}: height ${top.toFixed(2)}`);
  }
  assert.ok(seen > 50, String(seen));
  report(faults);
});

// One formation alone does not need every kind of pass
test("a longer pass takes longer, and every kind is used", { skip: parts > 6 }, () => {
  const time = new Map<string, number[]>();
  for (const { film: f } of films) for (const m of f.moves) if (m.land !== undefined) time.set(m.kind, [...(time.get(m.kind) ?? []), m.land - m.release]);
  const mean = (k: string) => time.get(k)!.reduce((a, b) => a + b, 0) / time.get(k)!.length;
  for (const k of ["short", "ping", "through", "lob", "long", "lowCross", "highCross", "cutback", "shot", "steal"]) assert.ok(time.has(k), `${k} is never shown`);
  assert.ok(mean("long") > mean("short") * 1.6 && mean("shot") < mean("long"), JSON.stringify([...time.keys()].map((k) => [k, mean(k)])));
});

test("what the sentence calls the pass is what the ball does", () => {
  const faults: string[] = [];
  for (const { at, texts, film: f } of films) texts.forEach((text, i) => {
    const kinds = f.moves.filter((m) => m.line === i).map((m) => m.kind);
    const must = (word: RegExp, ...list: string[]) => { if (word.test(text) && !kinds.some((k) => list.includes(k))) faults.push(`${at} ${i}: "${text}" shows ${kinds}`); };
    must(/^Umpan silang datar\b/, "lowCross");
    must(/^Umpan silang lambung\b/, "highCross");
    must(/^Umpan jauh\b/, "long", "lob");
    must(/^Terobosan lambung\b/, "lob");
    must(/^Umpan terobosan\b/, "through");
    must(/^Umpan tarik\b/, "cutback");
    must(/^Umpan keras\b/, "ping");
    must(/^Umpan pendek\b/, "short");
  });
  report(faults);
});

test("a goal ends in the net, which moves", () => {
  let goals = 0;
  for (const { film: f, steps } of films) steps.forEach((s, i) => {
    if (!s.goal) return;
    goals++;
    const last = f.ball[Math.floor(f.lines[i].end * FPS) - 1];
    assert.ok(s.goal === "ours" ? last[1] > 1.02 : last[1] < -0.02, String(last));
    assert.ok(Math.abs(last[0] - 0.5) < 0.1);
  });
  assert.ok(goals > 5);
  assert.notEqual(netLines(55, 1), netLines(55, 0));
  assert.doesNotMatch(netLines(55, 1), /NaN/);
});

test("every sentence can be read before the next one starts", () => {
  for (const { at, film: f, steps } of films) {
    assert.equal(f.lines.length, steps.length, at);
    // Quick passes share the sentence they started with
    steps.forEach((s, i) => {
      if (s.quick) return;
      let last = i;
      while (steps[last + 1]?.quick) last++;
      const time = f.lines[last].end - f.lines[i].start;
      assert.ok(time >= 3.5 && time < 13 && f.lines[last].end - f.lines[last].acted >= 0.9, `${at} ${i}: ${time}`);
    });
  }
});

test("every video of a team starts in its formation, and stands there for a moment", () => {
  const faults: string[] = [];
  let seen = 0;
  for (const [type, id] of all.filter((_, n) => n % parts === part)) {
    const positions = buildPositions(type, id, []);
    const home = layoutTeam(positions, [], type).spots;
    for (const v of films.filter((v) => v.steps[0].team && strategiesFor(type).some((key) => v.at.startsWith(`${type} ${id} ${key} `)))) {
      seen++;
      for (const i of [0, FPS]) {
        const ours = v.film.people[i].slice(0, home.length);
        ours.forEach((p, n) => {
          if (Math.abs(p[0] - home[n].x) > 0.04) faults.push(`${v.at} ${i}: ${home[n].label} at ${p[0].toFixed(2)}, not ${home[n].x.toFixed(2)}`);
          if (p[1] > 0.5) faults.push(`${v.at} ${i}: ${home[n].label} over the halfway line`);
          // Whoever stands higher in the formation stands higher here
          home.forEach((h, m) => { if (h.y > home[n].y + 0.08 && ours[m][1] <= p[1]) faults.push(`${v.at} ${i}: ${h.label} behind ${home[n].label}`); });
        });
        if (v.film.people[i].slice(home.length).some((p) => p[1] < 0.5)) faults.push(`${v.at} ${i}: an opponent in our half`);
      }
    }
  }
  assert.ok(seen > 0);
  report(faults);
});

test("the player's own videos start from the own place in the formation", () => {
  const faults: string[] = [];
  for (const v of films) if (!v.steps[0].team && v.steps[0].start) {
    const me = v.steps[0].mates.length;
    if (gap(v.film.people[0][me], v.steps[0].start[me]) > 0.01) faults.push(v.at);
  }
  assert.ok(films.some((v) => !v.steps[0].team && v.steps[0].start));
  report(faults);
});

test("the word for a goal only comes after the ball is in the net", () => {
  let goals = 0;
  for (const { at, film: f, steps } of films) steps.forEach((s, i) => {
    if (!s.goal) return assert.equal(f.lines[i].cheer, undefined, at);
    goals++;
    const { acted, cheer, end } = f.lines[i];
    assert.ok(cheer! - acted >= 0.5 && end - cheer! >= 1.5, `${at}: ${acted} ${cheer} ${end}`);
    const ball = f.ball[Math.round(acted * FPS)];
    assert.ok(s.goal === "ours" ? ball[1] > 1.02 : ball[1] < -0.02, `${at}: ${ball}`);
  });
  assert.ok(goals > 5);
});

test("tiki-taka passes short all the way to the edge of the box, and only then shoots", () => {
  const faults: string[] = [];
  const passes = (v: (typeof films)[number]) => v.film.moves.filter((m) => m.land !== undefined && m.kind !== "shot" && m.kind !== "steal" && m.kind !== "lost" && !m.theirs);
  const attack = (key: string) => films.filter((v) => v.at.endsWith(` ${key} attack`) && v.steps[0].team);
  const mean = (key: string) => attack(key).reduce((n, v) => n + passes(v).length, 0) / attack(key).length;
  for (const v of attack("tiki")) {
    const list = passes(v);
    if (list.length < 10) faults.push(`${v.at}: ${list.length} passes`);
    for (const m of list) if (m.kind !== "short") faults.push(`${v.at}: ${m.kind}`);
    const shot = v.film.moves.find((m) => m.kind === "shot")!;
    if (shot.from[1] < 0.72 || shot.from[1] > 0.86 || Math.abs(shot.from[0] - 0.5) > 0.25) faults.push(`${v.at}: shot from ${shot.from.map((n) => n.toFixed(2))}`);
    // Everybody joins in, instead of two who pass to and fro
    const touched = new Set(v.steps.map((s) => s.holder)).size, field = v.film.mates - 1;
    if (touched < Math.ceil(field * 0.65)) faults.push(`${v.at}: only ${touched} of ${field} have the ball`);
    const holders = v.steps.slice(0, -1).map((s) => s.holder);
    const again = holders.filter((h, i) => i > 1 && h === holders[i - 2]).length;
    if (again > 3) faults.push(`${v.at}: ${again} times straight back`);
    // One after the other, without a long wait
    const quick = list.slice(1).filter((m, i) => m.release - list[i].land! < 1.2).length;
    if (quick < list.length * 0.5) faults.push(`${v.at}: only ${quick} of ${list.length} at once`);
  }
  report(faults);
  assert.ok(mean("tiki") > mean("control") && mean("control") > mean("gegenpress") && mean("control") > mean("direct"), ["tiki", "control", "gegenpress", "direct"].map(mean).join());
});
