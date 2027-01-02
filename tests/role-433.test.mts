import test from "node:test";
import assert from "node:assert/strict";
import { BASE, frameAt, THEM, US, type Us } from "../src/lib/tactic-433.ts";
import { GOLDEN, PLAYERS, playerOf, roleScenes, TALK } from "../src/lib/role-433.ts";
import { buildPositions } from "../src/lib/formations.ts";
import { layoutTeam } from "../src/lib/pitch-layout.ts";

const at = (p: readonly number[], q: readonly number[]) => Math.hypot((p[0] - q[0]) * 1.05, (p[1] - q[1]) * 0.68);
const report = (faults: string[]) => assert.deepEqual([faults.length, ...faults.slice(0, 12)], [0]);
const films = US.flatMap((me) => roleScenes(me).map((s) => ({ me, s, frames: Array.from({ length: s.total + 1 }, (_, f) => frameAt(s, f)) })));
const film = (me: Us, key: string) => films.find((x) => x.me === me && x.s.key === key)!;
const mine = (me: Us, key: string, f: number) => film(me, key).frames[f].us[US.indexOf(me)];
const end = (me: Us, key: string) => mine(me, key, film(me, key).s.total);

test("every position has its words in both languages", () => {
  const faults: string[] = [];
  for (const id of US) for (const key of ["name", "zone", "has", "attack", "defend", "lost", "leave", "goOut", "coveredBy", "support", "covers", "home", "shout"] as const) {
    const words = PLAYERS[id][key];
    if (words.length !== 2 || words.some((w) => !w.trim())) faults.push(`${id}.${key}`);
  }
  report(faults);
  assert.equal(GOLDEN.length, 2);
  assert.equal(TALK.length, 3);
});

test("six films for a player, all starting from the places of the formation, eleven against eleven", () => {
  for (const me of US) assert.deepEqual(roleScenes(me).map((s) => s.key), ["has", "up", "guard", "lose", "out", "forgot"]);
  for (const { frames } of films) {
    assert.deepEqual(frames[0].us, US.map((id) => BASE[id]));
    assert.equal(frames[0].them.length, THEM.length);
  }
});

test("the four situations take each player where the document says", () => {
  assert.ok(end("GK", "has")[0] > BASE.GK[0] + 4 && end("GK", "up")[0] >= 15, "keeper steps out");
  assert.ok(end("RB", "has")[1] >= 90 && end("RB", "up")[0] >= 65, "RB goes wide, then overlaps");
  assert.ok(end("LB", "up")[0] < 36, "LB stays as the third defender");
  assert.ok(end("CM", "up")[0] >= 84.5 && end("ST", "up")[0] >= 84.5 && end("LW", "up")[0] >= 84.5, "three arrive in the box");
  assert.ok(end("LW", "guard")[0] <= 42 && end("RW", "guard")[0] <= 42, "wingers drop beside the midfield");
  assert.ok(end("CDM2", "lose")[1] >= 75, "CDM2 covers the right");
  assert.ok(end("RB", "lose")[0] < mine("RB", "up", film("RB", "up").s.total)[0] - 15, "RB sprints back");
});

test("leaving a position: out, covered by the partner of the document, and back", () => {
  const cover: Record<Us, Us[]> = {
    GK: ["CB1"], LB: ["CDM1", "CB1"], CB1: ["CDM1", "LB"], CB2: ["CDM2", "CB1"], RB: ["CDM2", "CB2", "LB"], CDM1: ["CDM2", "CM"],
    CDM2: ["CDM1", "CB2", "CM"], CM: ["CDM1", "CDM2"], LW: ["LB", "CDM1"], RW: ["RB", "CM"], ST: ["CM", "LW", "RW"],
  };
  for (const me of US) {
    assert.deepEqual(Object.keys(PLAYERS[me].cover).sort(), [...cover[me]].sort(), me);
    const { frames, s } = film(me, "out");
    assert.ok(Math.max(...frames.map((v) => at(v.us[US.indexOf(me)], BASE[me]))) > 10, `${me} leaves`);
    for (const who of cover[me]) assert.ok(Math.max(...frames.map((v) => at(v.us[US.indexOf(who)], BASE[who]))) > 2, `${who} covers ${me}`);
    for (const id of [me, ...cover[me]]) assert.deepEqual(frames[s.total].us[US.indexOf(id)], BASE[id], `${id} is home again after ${me}`);
  }
});

test("forgetting to come back: nobody covers, the place is marked empty, and then the right way", () => {
  for (const me of US) {
    const { s, frames } = film(me, "forgot");
    const back = s.steps.findIndex((k) => k.mark === "empty");
    assert.ok(back > 0, `${me} has an empty place`);
    for (const v of frames) for (const id of US) if (id !== me) assert.deepEqual(v.us[US.indexOf(id)], BASE[id]);
    assert.deepEqual(frames[s.total].us[US.indexOf(me)], BASE[me]);
    const conceded = frames.some((v) => v.ball[0] < 0);
    assert.equal(conceded, !["LW", "RW", "ST"].includes(me), `${me} conceded`);
  }
});

test("nobody stands on anybody, leaves the pitch or jumps, and passes miss the other team", () => {
  const faults: string[] = [];
  for (const { me, s, frames } of films) frames.forEach((v, f) => {
    const name = `${me} ${s.key}`;
    const people = [...v.us, ...v.them];
    const ids = [...US, ...THEM];
    people.forEach((p, i) => {
      if (p.some((n) => n < 0 || n > 100)) faults.push(`${name}: ${ids[i]} off the pitch`);
      if (f && at(p, [...frames[f - 1].us, ...frames[f - 1].them][i]) > 1.8) faults.push(`${name}: ${ids[i]} jumps`);
    });
    for (const [team, names] of [[v.us, US], [v.them, THEM]] as const)
      team.forEach((p, i) => team.forEach((q, j) => { if (j > i && at(p, q) < 4) faults.push(`${name}: ${names[i]} on ${names[j]}`); }));
    v.us.forEach((p, i) => v.them.forEach((q, j) => { if (at(p, q) < 2.5) faults.push(`${name}: ${US[i]} on ${THEM[j]}`); }));
    const { pass } = v;
    if (pass && !pass.loft && !pass.stolen && v.travel > 0.15 && v.travel < 0.85) (pass.team === "us" ? v.them : v.us).forEach((p, i) => {
      const foe = (pass.team === "us" ? THEM : US)[i];
      if (foe !== pass.to && at(v.ball, p) < 2.5) faults.push(`${name}: ${foe} in the way`);
    });
  });
  report([...new Set(faults)]);
});

test("the place in the formation picture finds the player", () => {
  const positions = buildPositions("football", "4-3-3 (Defend)", []);
  const spots = layoutTeam(positions, [], "football").spots;
  const ids = spots.map((_, i) => playerOf(positions, "", "football", i));
  assert.deepEqual([...ids].sort(), [...US].sort());
  // Without a place, as in the pop-up before registering: the position itself
  assert.equal(playerOf(positions, positions.find((p) => p.role === "kiper" || p.role === "gk")?.id ?? positions[0].id, "football"), "GK");
  assert.equal(playerOf(positions, "nothing", "football"), undefined);
});
