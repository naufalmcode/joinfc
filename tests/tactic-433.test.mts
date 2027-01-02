import test from "node:test";
import assert from "node:assert/strict";
import { advance, BASE, ease, FPS, frameAt, HOLD, isTactic433, SCENARIOS, tacticId, THEM, US } from "../src/lib/tactic-433.ts";
import { buildPositions } from "../src/lib/formations.ts";
import { layoutTeam } from "../src/lib/pitch-layout.ts";

const [attack, hold, lost, defend] = SCENARIOS;
const at = (p: readonly number[], q: readonly number[]) => Math.hypot((p[0] - q[0]) * 1.05, (p[1] - q[1]) * 0.68);
const all = SCENARIOS.flatMap((s) => Array.from({ length: s.total + 1 }, (_, f) => ({ s, f, v: frameAt(s, f) })));
const us = (s: (typeof SCENARIOS)[number], f: number, id: (typeof US)[number]) => frameAt(s, f).us[US.indexOf(id)];
const report = (faults: string[]) => assert.deepEqual([faults.length, ...faults.slice(0, 12)], [0]);

test("four scenarios, with the length and the key frames of the document", () => {
  assert.equal(FPS, 30);
  assert.deepEqual(SCENARIOS.map((s) => [s.key, s.total]), [["attack", 270], ["hold", 300], ["lost", 240], ["defend", 270]]);
  assert.deepEqual(SCENARIOS.map((s) => s.steps.map((k) => k.frame)), [
    [0, 26, 56, 88, 122, 152, 184, 214, 242, 270], [0, 32, 66, 100, 132, 168, 204, 238, 270, 300],
    [0, 30, 72, 118, 164, 204, 240], [0, 44, 92, 140, 188, 232, 270],
  ]);
});

test("the ball goes the way the document says", () => {
  assert.deepEqual(attack.steps.map((k) => (typeof k.ball === "string" ? k.ball : "net")), ["GK", "CB2", "CDM1", "CDM2", "RB", "CM", "RW", "ST", "net", "net"]);
  assert.deepEqual(hold.steps.map((k) => k.ball), ["GK", "CB2", "CDM1", "CDM2", "RB", "CDM1", "LB", "LW", "CB1", "GK"]);
  assert.deepEqual(lost.steps.map((k) => k.ball), ["CM", "oCM1", "oCAM", "oLW", "oLW", "oCM1", "oCM1"]);
  assert.deepEqual(defend.steps.map((k) => k.ball), ["oCB1", "oLB", "oLW", "oCAM", "oRW", "GK", "GK"]);
});

test("at every key frame the ball is at the feet of whoever the step names", () => {
  const faults: string[] = [];
  for (const s of SCENARIOS) for (const k of s.steps) {
    if (typeof k.ball !== "string") continue;
    const v = frameAt(s, k.frame);
    const p = [...v.us, ...v.them][[...US, ...THEM].indexOf(k.ball)];
    if (at(v.ball, p) > 3) faults.push(`${s.key} ${k.frame}: ${k.ball} is ${at(v.ball, p).toFixed(1)} m away`);
  }
  report(faults);
});

test("eleven against eleven, nobody leaves the pitch, and nobody jumps", () => {
  assert.equal(US.length, 11);
  assert.equal(THEM.length, 11);
  const faults: string[] = [];
  for (const { s, f, v } of all) {
    const people = [...v.us, ...v.them];
    if (people.length !== 22) faults.push(`${s.key} ${f}: ${people.length} people`);
    people.forEach((p, i) => {
      if (p.some((n) => n < 0 || n > 100)) faults.push(`${s.key} ${f}: ${[...US, ...THEM][i]} off the pitch`);
      const before = f ? [...frameAt(s, f - 1).us, ...frameAt(s, f - 1).them][i] : p;
      // The longest run the document asks for, eased, stays under this; more is a jump
      if (at(p, before) > 1.8) faults.push(`${s.key} ${f}: ${[...US, ...THEM][i]} jumps ${at(p, before).toFixed(2)} m`);
    });
  }
  report(faults);
});

test("teammates never stand on top of each other, and neither do the two teams", () => {
  const faults: string[] = [];
  for (const { s, f, v } of all) {
    for (const [team, names] of [[v.us, US], [v.them, THEM]] as const)
      team.forEach((p, i) => team.forEach((q, j) => { if (j > i && at(p, q) < 4) faults.push(`${s.key} ${f}: ${names[i]} and ${names[j]} ${at(p, q).toFixed(1)} m`); }));
    v.us.forEach((p, i) => v.them.forEach((q, j) => { if (at(p, q) < 2.5) faults.push(`${s.key} ${f}: ${US[i]} and ${THEM[j]} ${at(p, q).toFixed(1)} m`); }));
  }
  report([...new Set(faults.map((x) => x.replace(/ \d+:/, ":").replace(/ [\d.]+ m$/, "")))]);
});

test("a ball on the ground does not run into an opponent", () => {
  const faults: string[] = [];
  for (const { s, f, v } of all) {
    if (!v.pass || v.pass.loft || v.pass.stolen || v.travel < 0.15 || v.travel > 0.85) continue;
    const foes = v.pass.team === "us" ? v.them : v.us;
    const names = v.pass.team === "us" ? THEM : US;
    foes.forEach((p, i) => { if (names[i] !== v.pass!.to && at(v.ball, p) < 2.5) faults.push(`${s.key} step ${v.step}: ${names[i]} is in the way`); });
  }
  report([...new Set(faults)]);
});

test("players ease in and out between the key frames", () => {
  assert.deepEqual([ease(0), ease(0.25), ease(0.5), ease(1)], [0, 0.0625, 0.5, 1]);
  const [a, b] = [us(attack, 0, "CB1"), us(attack, 26, "CB1")];
  const early = us(attack, 13, "CB1");
  assert.ok(at(early, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) < 0.01);
});

test("attacking and keeping the ball start from the places of the formation", () => {
  for (const s of [attack, hold]) US.forEach((id) => assert.deepEqual(us(s, 0, id), BASE[id]));
});

test("attacking: RB and RW go up while LB stays, then CM and ST run into the box", () => {
  assert.ok(us(attack, 88, "RB")[0] > BASE.RB[0] + 20 && us(attack, 88, "RW")[0] > BASE.RW[0] + 6);
  assert.ok(us(attack, 122, "LB")[0] < 26);
  assert.ok(us(attack, 214, "ST")[0] > 84.5 && us(attack, 214, "CM")[0] > 82);
  assert.ok(us(attack, 214, "LW")[1] > us(attack, 0, "LW")[1] + 12);
});

test("losing the ball: CDM2 covers for RB, three stay at the back, and everybody gets back", () => {
  assert.ok(us(lost, 0, "RB")[0] > 55 && us(lost, 0, "CM")[0] > 60 && us(lost, 0, "RW")[0] > 70 && us(lost, 0, "ST")[0] > 70);
  assert.ok(us(lost, 118, "CDM2")[1] > 75 && us(lost, 118, "CDM2")[0] < us(lost, 118, "RB")[0]);
  const back = (["LB", "CB1", "CB2"] as const).map((id) => us(lost, 118, id));
  assert.ok(Math.max(...back.map((p) => p[0])) - Math.min(...back.map((p) => p[0])) <= 4);
  assert.ok(us(lost, 164, "RB")[0] < 36);
  const shape = US.slice(1).map((id) => us(lost, 240, id)[0]);
  assert.deepEqual([shape.filter((x) => x < 30).length, shape.filter((x) => x >= 30 && x < 50).length, shape.filter((x) => x >= 50).length], [4, 5, 1]);
});

test("defending: both CDMs guard zone 14, and the keeper sweeps the ball behind LB", () => {
  for (const id of ["CDM1", "CDM2"] as const) assert.ok(at(us(defend, 0, id), [22.75, 50]) < 14);
  const ball = frameAt(defend, 232).ball;
  assert.ok(ball[0] < us(defend, 188, "LB")[0] - 10 && ball[1] < 35);
  const high = all.filter((a) => a.v.height > 0.2);
  assert.ok(high.length > 5 && high.every((a) => a.s.key === "defend" && a.f > 188 && a.f < 232));
});

test("GOL only after the ball is inside the net, and the warning when the ball is lost", () => {
  const goals = all.filter((a) => a.v.badge === "goal");
  assert.ok(goals.length >= 10 && goals.every((a) => a.s.key === "attack" && a.v.ball[0] > 100));
  assert.ok(all.filter((a) => a.v.badge === "lost").every((a) => a.s.key === "lost" && a.f >= 30));
  assert.equal(frameAt(lost, 30).badge, "lost");
});

test("30 frames a second on any screen, faster or slower when asked, and then round again", () => {
  const run = (hz: number, speed: number) => {
    let clock = { frame: 0, rest: 0 };
    for (let i = 0; i < hz; i++) clock = advance(clock, 1000 / hz, speed, 270);
    return clock.frame;
  };
  for (const hz of [60, 120]) assert.deepEqual([run(hz, 0.5), run(hz, 1), run(hz, 2)].map(Math.round), [15, 30, 60]);
  assert.equal(advance({ frame: 270 + HOLD - 1, rest: 0 }, 1000 / 30 + 1, 1, 270).frame, 0);
  // A page that was asleep does not rush ahead
  assert.ok(advance({ frame: 0, rest: 0 }, 60_000, 1, 270).frame <= 8);
});

test("only 4-3-3 (Defend) with the club's own tactics uses it", () => {
  const positions = buildPositions("football", "4-3-3 (Defend)", []);
  assert.equal(isTactic433("football", positions, "joinfc"), true);
  assert.equal(isTactic433("football", positions, "tiki"), false);
  assert.equal(isTactic433("football", buildPositions("football", "4-3-3", []), "joinfc"), false);
  assert.equal(isTactic433("miniSoccer", buildPositions("miniSoccer", "2-3-1", []), "joinfc"), false);
});

test("every place of the formation has its own player in the video", () => {
  const spots = layoutTeam(buildPositions("football", "4-3-3 (Defend)", []), [], "football").spots;
  const ids = spots.map((_, i) => tacticId(spots, i));
  assert.deepEqual([...ids].sort(), [...US].sort());
  const x = (id: string) => spots[ids.indexOf(id as (typeof US)[number])].x;
  assert.ok(x("CB1") < x("CB2") && x("CDM1") < x("CDM2") && x("LB") < x("RB"));
});
