import test from "node:test";
import assert from "node:assert/strict";
import { checkGroups, splitTeams, teamsOutdated, type MatchPosition, type SplitPlayer, type SplitResult } from "../src/lib/team-split.ts";

const make = (counts: Record<string, number>): MatchPosition[] =>
  Object.entries(counts).map(([id, perTeam]) => ({ id, name: id, perTeam, isGoalkeeper: id === "kiper" }));
const MINI = make({ kiper: 1, bek: 2, tengah: 1, sayap: 2, striker: 1 });
const FOOTBALL = make({ kiper: 1, bekTengah: 2, bekSayap: 2, gelandangBertahan: 2, gelandangSerang: 1, sayap: 2, striker: 1 });

function rng(seed: number) {
  let s = seed + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
function times(count: number, run: (seed: number) => void) {
  for (let seed = 0; seed < count; seed++) run(seed * 7919);
}

/** `goalkeepers` lists the indexes that registered as goalkeeper. */
function squad(size: number, positions: MatchPosition[], random: () => number, goalkeepers: number[] = [], groups: number[][] = []): SplitPlayer[] {
  const outfield = positions.filter((p) => !p.isGoalkeeper).map((p) => p.id);
  return Array.from({ length: size }, (_, i) => ({
    id: `p${i}`,
    prefs: goalkeepers.includes(i) ? ["kiper"] : outfield.map((id) => [random(), id] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]),
    group: groups.findIndex((g) => g.includes(i)) + 1 || null,
  }));
}

function assertValid(result: SplitResult, players: SplitPlayer[], positions: MatchPosition[], teamCount: number) {
  const used = new Map<string, number>();
  for (const a of result.assignments.values()) {
    assert.ok(a.teamNumber >= 1 && a.teamNumber <= teamCount);
    const key = `${a.teamNumber}/${a.positionId}`;
    used.set(key, (used.get(key) ?? 0) + 1);
  }
  for (const [key, n] of used) assert.ok(n <= positions.find((p) => p.id === key.split("/")[1])!.perTeam, key);
  assert.equal(result.assignments.size + result.bench.length, players.length);
  const slots = positions.reduce((n, p) => n + p.perTeam, 0) * teamCount;
  assert.equal(result.assignments.size, Math.min(slots, players.length));
  assert.equal(result.emptySlots, slots - result.assignments.size);
}
const teamsOf = (result: SplitResult, group: number[]) => new Set(group.map((i) => result.assignments.get(`p${i}`)?.teamNumber));
const range = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => from + i);
const GK4 = [3, 10, 17, 24];

test("groups of any size stay whole and every slot is filled", () => {
  for (const groups of [[range(0, 5)], [range(20, 27)], [[0, 9, 20], [1, 11, 21, 27], [2, 12, 13, 22, 26]]]) {
    times(200, (seed) => {
      const random = rng(seed);
      const players = squad(28, MINI, random, GK4, groups);
      const result = splitTeams(players, MINI, 4, random);
      assertValid(result, players, MINI, 4);
      for (const g of groups) assert.equal(teamsOf(result, g).size, 1);
    });
  }
});

test("groups stay whole when the teams are not full", () => {
  times(200, (seed) => {
    const random = rng(seed);
    const groups = [range(0, 4), range(4, 7)];
    const players = squad(14, MINI, random, [], groups);
    const result = splitTeams(players, MINI, 4, random);
    assertValid(result, players, MINI, 4);
    for (const g of groups) assert.equal(teamsOf(result, g).size, 1);
  });
});

test("two groups with a goalkeeper each go to different teams", () => {
  const groups = [[3, 0, 1], [10, 5, 6]];
  times(200, (seed) => {
    const random = rng(seed);
    const result = splitTeams(squad(28, MINI, random, GK4, groups), MINI, 4, random);
    for (const i of [3, 10]) assert.equal(result.assignments.get(`p${i}`)?.positionId, "kiper");
    assert.notEqual(result.assignments.get("p3")!.teamNumber, result.assignments.get("p10")!.teamNumber);
  });
});

test("two goalkeepers in one group stay together with a warning", () => {
  times(200, (seed) => {
    const random = rng(seed);
    const players = squad(28, MINI, random, GK4, [[3, 10, 0]]);
    const result = splitTeams(players, MINI, 4, random);
    assertValid(result, players, MINI, 4);
    assert.equal(teamsOf(result, [3, 10, 0]).size, 1);
    assert.deepEqual(checkGroups(players, MINI, 4), [{ kind: "extraGoalkeepers", group: 1, playerIds: ["p3", "p10"] }]);
  });
});

test("impossible groups are refused with a reason", () => {
  const big = squad(28, MINI, rng(1), GK4, [range(0, 8)]);
  assert.throws(() => splitTeams(big, MINI, 4), { code: "groupTooBig" });
  assert.deepEqual(checkGroups(big, MINI, 4).map((i) => [i.kind, i.group, i.playerIds.length]).filter((i) => i[0] === "tooBig"), [["tooBig", 1, 8]]);
  const three = squad(14, MINI, rng(1), [], [range(0, 4), range(4, 8), range(8, 12)]);
  assert.throws(() => splitTeams(three, MINI, 2), { code: "groupsDontFit" });
  assert.ok(checkGroups(three, MINI, 2).some((i) => i.kind === "dontFit" && i.playerIds.length === 12));
});

test("a group does not decide who plays", () => {
  times(200, (seed) => {
    const plain = squad(30, MINI, rng(seed), GK4);
    const group = [0, 5, 28, 29];
    const grouped = plain.map((p, i) => ({ ...p, group: group.includes(i) ? 1 : null }));
    const without = splitTeams(plain, MINI, 4, rng(seed));
    const result = splitTeams(grouped, MINI, 4, rng(seed));
    assertValid(result, grouped, MINI, 4);
    assert.deepEqual(result.bench, without.bench);
    const waiting = group.map((i) => `p${i}`).filter((id) => result.bench.includes(id));
    assert.deepEqual(checkGroups(grouped, MINI, 4).filter((i) => i.kind === "onWaitingList").flatMap((i) => i.playerIds), waiting);
    assert.equal(new Set(group.map((i) => result.assignments.get(`p${i}`)?.teamNumber).filter(Boolean)).size, 1);
  });
});

test("a group of one is no group", () => {
  const players = squad(28, MINI, rng(3), GK4, [[4]]);
  assert.deepEqual(checkGroups(players, MINI, 4), []);
  assertValid(splitTeams(players, MINI, 4, rng(3)), players, MINI, 4);
});

test("without groups the positions are the same as before groups existed", () => {
  const short: Record<string, string> = { k: "kiper", b: "bek", t: "tengah", w: "sayap", f: "striker" };
  const prefs = ["b","tb","wtb","wftb","w","fb","tfb","fwtb","k","bf","fbw","twbf","t","fw","wtb","wbft","t","k","wbt","wtfb","w","tf","twb","tbfw","t","ft","k","bwtf","w","tf","wfb"];
  const expected = ["b","t","w","w","w","f","t","f","k","b","f","t","t","f","w","w","b","k","w","w","w","b","b","b","k","","k","b","","","b"];
  const result = splitTeams(prefs.map((p, i) => ({ id: `p${i}`, prefs: [...p].map((c) => short[c]) })), MINI, 4);
  assert.deepEqual(prefs.map((_, i) => result.assignments.get(`p${i}`)?.positionId), expected.map((c) => short[c]));
  assert.deepEqual(result.bench, ["p25", "p28", "p29"]);
});

test("nobody who paid waits while someone unpaid plays", () => {
  const SMALL = make({ kiper: 1, pemain: 4 });
  const list = (n: number, paid: boolean, prefs: string[]) => Array.from({ length: n }, (_, i) => ({ id: `${paid ? "paid" : "unpaid"}-${prefs[0]}-${i}`, prefs, paid }));
  for (const players of [
    [...list(10, true, ["position that is gone"]), ...list(3, false, ["pemain"])],
    [...list(3, true, ["kiper"]), ...list(9, false, ["pemain"])],
  ]) {
    const { bench } = splitTeams(players, SMALL, 2);
    assert.ok(bench.every((id) => id.startsWith("unpaid")), bench.join());
  }
  // Someone who paid later still keeps goal when nobody before them wanted to
  assert.equal(splitTeams([...list(10, true, ["pemain"]), ...list(1, true, ["kiper"])], SMALL, 2).assignments.get("paid-kiper-0")?.positionId, "kiper");
});

test("teams that no longer match the event are noticed", () => {
  const players = squad(16, MINI, rng(2), [0, 1]);
  const { assignments } = splitTeams(players, MINI, 2, rng(2));
  const regs = players.map((p) => ({ teamNumber: assignments.get(p.id)?.teamNumber ?? null, assignedPosition: assignments.get(p.id)?.positionId ?? null }));
  assert.equal(teamsOutdated(regs, MINI, 2), false);
  assert.equal(teamsOutdated(regs.map(() => ({ teamNumber: null, assignedPosition: null })), MINI, 2), false);
  assert.equal(teamsOutdated(regs, MINI.filter((p) => p.id !== "bek"), 2), true);
  assert.equal(teamsOutdated(regs, MINI.map((p) => ({ ...p, perTeam: 1 })), 2), true);
  assert.equal(teamsOutdated(regs, MINI, 1), true);
  assert.equal(teamsOutdated(regs, MINI.map((p) => ({ ...p, perTeam: 3 })), 2), true, "room for people who wait");
});

test("groups that cannot fit are recognised quickly", () => {
  const start = performance.now();
  const groups = Array.from({ length: 25 }, (_, g) => [g * 3, g * 3 + 1, g * 3 + 2]);
  assert.ok(checkGroups(squad(88, FOOTBALL, rng(1), [], groups), FOOTBALL, 8).some((i) => i.kind === "dontFit"));
  assert.ok(performance.now() - start < 1000);
});

test("a full football event with five groups is quick", () => {
  const groups = [range(0, 11), range(11, 16), range(16, 20), range(20, 23), range(23, 29)];
  const start = performance.now();
  const players = squad(44, FOOTBALL, rng(5), [2, 12, 30, 31], groups);
  const result = splitTeams(players, FOOTBALL, 4, rng(5));
  assert.ok(performance.now() - start < 1000);
  assertValid(result, players, FOOTBALL, 4);
  for (const g of groups) assert.equal(teamsOf(result, g).size, 1);
});

test("when teams are equally full, the lower numbered team is filled first", () => {
  times(50, (seed) => {
    const alone = splitTeams([{ id: "a", prefs: ["tengah"] }], MINI, 2, rng(seed));
    assert.equal(alone.assignments.get("a")!.teamNumber, 1);
    // Three players, three positions: each is first at theirs, so all start team 1
    const few = splitTeams([{ id: "a", prefs: ["tengah"] }, { id: "b", prefs: ["striker"] }, { id: "c", prefs: ["bek"] }], MINI, 2, rng(seed));
    assert.deepEqual([...few.assignments.values()].map((x) => x.teamNumber), [1, 1, 1]);
  });
});

test("the admin can let chance pick between equally full teams", () => {
  const seen = new Set<number>();
  times(50, (seed) => seen.add(splitTeams([{ id: "a", prefs: ["tengah"] }], MINI, 2, rng(seed), "random").assignments.get("a")!.teamNumber));
  assert.deepEqual([...seen].sort(), [1, 2]);
});

test("in order, a lone group also starts at team 1", () => {
  times(50, (seed) => {
    const result = splitTeams([{ id: "a", prefs: ["bek"], group: 1 }, { id: "b", prefs: ["bek"], group: 1 }], MINI, 3, rng(seed));
    assert.deepEqual([...result.assignments.values()].map((x) => x.teamNumber), [1, 1]);
  });
});

test("in order, nothing is drawn: who paid first goes to team 1, the next to team 2, and so on", () => {
  const cm: MatchPosition[] = [{ id: "cm", name: "CM", perTeam: 2 }];
  const players = ["a", "b", "c", "d"].map((id) => ({ id, prefs: ["cm"] }));
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const { assignments } = splitTeams(players, cm, 2, rng(seed));
    assert.deepEqual(players.map((p) => assignments.get(p.id)!.teamNumber), [1, 2, 1, 2], `seed ${seed}`);
  }
  // Random still draws
  const seen = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((seed) => JSON.stringify([...splitTeams(players, cm, 2, rng(seed), "random").assignments].map(([id, a]) => id + a.teamNumber).sort())));
  assert.ok(seen.size > 1);
});

test("in order, whoever paid first has their position in team 1, even when team 1 already has more people", () => {
  const positions: MatchPosition[] = [{ id: "cm", name: "CM", perTeam: 1 }, { id: "st", name: "ST", perTeam: 1 }];
  // As they paid: a midfielder, then Randi and Gerro who both want to be striker
  const players = [{ id: "naufal", prefs: ["cm"] }, { id: "randi", prefs: ["st"] }, { id: "gerro", prefs: ["st"] }];
  const { assignments } = splitTeams(players, positions, 2, rng(1));
  assert.deepEqual(players.map((p) => [p.id, assignments.get(p.id)!.teamNumber]), [["naufal", 1], ["randi", 1], ["gerro", 2]]);
});

test("in order, the striker who paid second is in team 2, whatever the other positions hold", () => {
  const positions: MatchPosition[] = [{ id: "cm", name: "CM", perTeam: 1 }, { id: "st", name: "ST", perTeam: 1 }];
  const players = [{ id: "naufal", prefs: ["cm"] }, { id: "gerro", prefs: ["st"] }, { id: "randi", prefs: ["st"] }];
  const { assignments } = splitTeams(players, positions, 2, rng(1));
  assert.deepEqual(players.map((p) => [p.id, assignments.get(p.id)!.teamNumber]), [["naufal", 1], ["gerro", 1], ["randi", 2]]);
});
