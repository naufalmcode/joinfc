// Match-mode helpers: position config parsing and the team split algorithm.
// Pure functions only, so this can run on the server and be tested in isolation.

export interface MatchPosition {
  id: string;
  name: string;
  perTeam: number;
  /** Known role (see formations.ts); missing for custom and older positions. */
  role?: string;
  /** Set by the admin; when missing, the goalkeeper is recognised by name. */
  isGoalkeeper?: boolean;
  /** Places on the pitch from a formation the admin drew, as [x, y] from 0 to 1. */
  spots?: [number, number][];
}

const GOALKEEPER_NAME = /kiper|keeper|penjaga gawang|\bgk\b/i;

/** The position goalkeepers register for, or undefined when the event has none. */
export function goalkeeperPosition(positions: MatchPosition[]): MatchPosition | undefined {
  return (
    positions.find((p) => p.isGoalkeeper) ??
    positions.find((p) => p.isGoalkeeper === undefined && GOALKEEPER_NAME.test(p.name))
  );
}

export type ChoiceMode = "single" | "rankSome" | "rankAll";

export const CHOICE_MODES: ChoiceMode[] = ["single", "rankSome", "rankAll"];

const isSpotList = (value: unknown): value is [number, number][] =>
  Array.isArray(value) && value.length > 0 && value.length <= 20 &&
  value.every((s) => Array.isArray(s) && s.length === 2 && s.every((n) => typeof n === "number" && n >= 0 && n <= 1));

export function parseMatchPositions(raw: string | null | undefined): MatchPosition[] {
  try {
    const parsed = JSON.parse(raw || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p) => p && typeof p.id === "string" && typeof p.name === "string")
      .map((p) => ({
        id: p.id,
        // Saved before position codes: the keeper reads GK like the rest
        name: p.role === "kiper" && p.name === "Kiper" ? "GK" : p.name,
        perTeam: Math.max(0, Math.floor(Number(p.perTeam) || 0)),
        ...(typeof p.role === "string" ? { role: p.role } : {}),
        ...(typeof p.isGoalkeeper === "boolean" ? { isGoalkeeper: p.isGoalkeeper } : {}),
        ...(isSpotList(p.spots) ? { spots: p.spots } : {}),
      }));
  } catch {
    return [];
  }
}

export function parsePrefs(raw: string | null | undefined): string[] {
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/**
 * The numbers for splitting in order: the same every time for the same people,
 * so the line-up shown before splitting is what "Split teams" then makes. Only
 * groups that want the same team still need them.
 */
export function firstDraw(ids: string[]): () => number {
  let state = [...ids].sort().join().split("").reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let n = Math.imul(state ^ (state >>> 15), 1 | state);
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

export function totalSlots(positions: MatchPosition[], teamCount: number): number {
  return positions.reduce((sum, p) => sum + p.perTeam, 0) * teamCount;
}

/**
 * Checks a player's ranked positions against the admin's choice mode.
 * Goalkeepers choose only the goalkeeper position; everyone else ranks the
 * remaining positions.
 * Returns an error message, or null when valid.
 */
export function validatePrefs(prefs: string[], positions: MatchPosition[], mode: ChoiceMode): string | null {
  const ids = new Set(positions.map((p) => p.id));
  if (prefs.some((id) => !ids.has(id))) return "Unknown position";
  if (new Set(prefs).size !== prefs.length) return "Duplicate position";
  if (prefs.length === 0) return "Choose at least one position";
  const goalkeeper = goalkeeperPosition(positions);
  if (goalkeeper && prefs.includes(goalkeeper.id)) {
    return prefs.length === 1 ? null : "Goalkeeper cannot be combined with other positions";
  }
  const outfieldCount = positions.length - (goalkeeper ? 1 : 0);
  if (mode === "single" && prefs.length !== 1) return "Choose exactly one position";
  if (mode === "rankAll" && prefs.length !== outfieldCount) return "Rank all positions";
  return null;
}

export interface SplitPlayer {
  id: string;
  prefs: string[];
  /** False for people who have not paid; they get what is left after everyone who has. */
  paid?: boolean;
  /** Players with the same group number want to be on the same team. */
  group?: number | null;
}

export interface SplitResult {
  /** player id → assigned position id and team number (1-based) */
  assignments: Map<string, { positionId: string; teamNumber: number; byPreference: boolean }>;
  /** players who did not get a slot (the waiting list), in priority order */
  bench: string[];
  /** slots that stayed empty because there were not enough players */
  emptySlots: number;
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Splits players into teams.
 *
 * `players` must already be sorted by priority (earliest paid first).
 *
 * 1. Positions: at every position the higher-priority player wins, whatever
 *    rank that position has in their list. With one shared priority order this
 *    equals deferred acceptance, and is computed as: in priority order, each
 *    player takes their highest-ranked position that still has a slot.
 * 2. Every slot must be filled: players left without any of their choices take
 *    the remaining open slots, still in priority order. The goalkeeper position
 *    is only used once no other slot is open. Anyone beyond the total capacity
 *    goes to the waiting list.
 *    Steps 1 and 2 are done for everyone who paid first, and then for the
 *    others, so nobody who paid waits while someone unpaid plays.
 * 3. Teams: for each position, players are shuffled and dealt to the teams that
 *    still need that position, preferring the team with the fewest members.
 */
function splitWithoutGroups(
  players: SplitPlayer[],
  positions: MatchPosition[],
  teamCount: number,
  random: () => number,
  fill: FillOrder = "ordered"
): SplitResult {
  const capacity = new Map(positions.map((p) => [p.id, p.perTeam * teamCount]));
  const byPosition = new Map<string, string[]>(positions.map((p) => [p.id, []]));
  const byPreference = new Set<string>();
  const goalkeeperId = goalkeeperPosition(positions)?.id;
  const bench: string[] = [];

  for (const tier of [players.filter((p) => p.paid !== false), players.filter((p) => p.paid === false)]) {
    // Step 1: highest available choice, in priority order
    const unplaced: string[] = [];
    for (const player of tier) {
      const pick = player.prefs.find((id) => (capacity.get(id) ?? 0) > 0);
      if (pick) {
        capacity.set(pick, capacity.get(pick)! - 1);
        byPosition.get(pick)!.push(player.id);
        byPreference.add(player.id);
      } else {
        unplaced.push(player.id);
      }
    }

    // Step 2: fill the remaining open slots, most open slots first, goalkeeper last
    for (const playerId of unplaced) {
      let best: string | null = null;
      for (const p of positions) {
        if (p.id === goalkeeperId) continue;
        const left = capacity.get(p.id) ?? 0;
        if (left > 0 && (best === null || left > capacity.get(best)!)) best = p.id;
      }
      if (best === null && goalkeeperId && capacity.get(goalkeeperId)! > 0) best = goalkeeperId;
      if (best) {
        capacity.set(best, capacity.get(best)! - 1);
        byPosition.get(best)!.push(playerId);
      } else {
        bench.push(playerId);
      }
    }
  }

  // Step 3: deal each position's players into teams
  const assignments: SplitResult["assignments"] = new Map();
  const open = Array.from({ length: teamCount }, () => positions.map((p) => p.perTeam));
  dealToTeams(byPosition, positions, open, Array(teamCount).fill(0), random, fill, (id, positionId, team) =>
    assignments.set(id, { positionId, teamNumber: team + 1, byPreference: byPreference.has(id) })
  );

  const emptySlots = [...capacity.values()].reduce((sum, n) => sum + n, 0);
  return { assignments, bench, emptySlots };
}

/**
 * Deals players to teams with room at their position. In order, each position is
 * filled on its own: who paid first is in team 1, the next in team 2. At random,
 * the smallest team comes first. `open` is [team][position index].
 */
function dealToTeams(
  byPosition: Map<string, string[]>,
  positions: MatchPosition[],
  open: number[][],
  teamSize: number[],
  random: () => number,
  fill: FillOrder,
  assign: (playerId: string, positionId: string, team: number) => void
): void {
  // Scarce positions (fewest players per team) first, so balancing has the most room later
  const order = positions.map((p, index) => ({ p, index })).sort((a, b) => a.p.perTeam - b.p.perTeam);
  for (const { p, index } of order) {
    // In order, nothing is drawn: they are dealt as they queue, first paid first
    const queue = byPosition.get(p.id) ?? [];
    for (const playerId of fill === "random" ? shuffle(queue, random) : queue) {
      const free = open.map((_, t) => t).filter((t) => open[t][index] > 0);
      const teams = fill === "random" ? shuffle(free, random) : free;
      const team = teams.reduce(
        (best, t) => (fill === "random" ? (teamSize[t] < teamSize[best] ? t : best) : open[t][index] > open[best][index] ? t : best),
        teams[0]
      );
      open[team][index]--;
      teamSize[team]++;
      assign(playerId, p.id, team);
    }
  }
}

// ─── Groups that want the same team ──────────────────────────────

export class GroupError extends Error {
  readonly code: "groupTooBig" | "groupsDontFit" | "captainNotPlaying" | "captainsSameGroup";
  constructor(code: "groupTooBig" | "groupsDontFit" | "captainNotPlaying" | "captainsSameGroup") {
    super(code);
    this.code = code;
  }
}

export interface GroupIssue {
  /** tooBig and dontFit make a split impossible; the others are warnings. */
  kind: "tooBig" | "dontFit" | "extraGoalkeepers" | "onWaitingList";
  group?: number;
  playerIds: string[];
}

/** Members by group number, without groups of one. */
function groupMembers(players: SplitPlayer[]): Map<number, SplitPlayer[]> {
  const groups = new Map<number, SplitPlayer[]>();
  for (const p of players) {
    if (p.group == null) continue;
    groups.set(p.group, [...(groups.get(p.group) ?? []), p]);
  }
  for (const [group, members] of groups) if (members.length < 2) groups.delete(group);
  return groups;
}

const perTeamTotal = (positions: MatchPosition[]) => positions.reduce((sum, p) => sum + p.perTeam, 0);

/**
 * Finds a team for every group by size, or null when that is impossible.
 * With `spread`, emptier teams are tried first.
 */
function placeGroups(sizes: [number, number][], teamCount: number, teamSize: number, random: () => number, spread: boolean): Map<number, number> | null {
  const room = Array(teamCount).fill(teamSize);
  const placed = new Map<number, number>();
  const order = shuffle(sizes, random).sort((a, b) => b[1] - a[1]); // biggest first
  const deadEnds = new Set<string>();
  function place(index: number): boolean {
    if (index === order.length) return true;
    // The same rooms in another order fail in the same way
    const state = `${index}:${[...room].sort((a, b) => a - b).join()}`;
    if (deadEnds.has(state)) return false;
    const [group, size] = order[index];
    const teams = shuffle(room.map((_, t) => t), random);
    if (spread) teams.sort((a, b) => room[b] - room[a]);
    const tried = new Set<number>(); // teams with equal room are equivalent
    for (const t of teams) {
      if (room[t] < size || tried.has(room[t])) continue;
      tried.add(room[t]);
      room[t] -= size;
      placed.set(group, t);
      if (place(index + 1)) return true;
      room[t] += size;
    }
    deadEnds.add(state);
    return false;
  }
  return place(0) ? placed : null;
}

/** Positions and teams for one placement of the groups. Everyone in `players` gets a slot. */
function assignWithGroups(
  players: SplitPlayer[],
  positions: MatchPosition[],
  teamCount: number,
  teamOf: Map<string, number>,
  random: () => number,
  fill: FillOrder
): SplitResult["assignments"] {
  const goalkeeperId = goalkeeperPosition(positions)?.id;
  const indexOf = new Map(positions.map((p, i) => [p.id, i]));
  /** Slots per team and position not taken by group members. */
  const open = Array.from({ length: teamCount }, () => positions.map((p) => p.perTeam));
  /** Group members per team without a position yet. */
  const pending: number[] = Array(teamCount).fill(0);
  for (const team of teamOf.values()) pending[team]++;
  /** Players without a group per position; their team is decided last. */
  const loose: number[] = Array(positions.length).fill(0);

  // Can the loose players be spread over the teams while every team keeps
  // enough room for its pending group members? (small max-flow)
  function possible(): boolean {
    const room = open.map((slots, t) => slots.reduce((a, b) => a + b, 0) - pending[t]);
    if (room.some((n) => n < 0)) return false;
    const flow = open.map((slots) => slots.map(() => 0));
    function push(pos: number, seen: boolean[]): boolean {
      for (let t = 0; t < teamCount; t++) {
        if (seen[t] || flow[t][pos] >= open[t][pos]) continue;
        seen[t] = true;
        if (room[t] > 0) {
          room[t]--;
          flow[t][pos]++;
          return true;
        }
        for (let other = 0; other < positions.length; other++) {
          if (flow[t][other] === 0) continue;
          flow[t][other]--;
          flow[t][pos]++;
          if (push(other, seen)) return true;
          flow[t][other]++;
          flow[t][pos]--;
        }
      }
      return false;
    }
    return loose.every((count, pos) => {
      for (let n = 0; n < count; n++) if (!push(pos, Array(teamCount).fill(false))) return false;
      return true;
    });
  }

  const left = (pos: number) => open.reduce((sum, slots) => sum + slots[pos], 0) - loose[pos];
  const byPosition = new Map<string, string[]>(positions.map((p) => [p.id, []]));
  const assignments: SplitResult["assignments"] = new Map();

  function take(player: SplitPlayer, positionId: string, byPreference: boolean): boolean {
    const pos = indexOf.get(positionId);
    if (pos === undefined || left(pos) <= 0) return false;
    const team = teamOf.get(player.id);
    if (team === undefined) {
      loose[pos]++;
      if (!possible()) {
        loose[pos]--;
        return false;
      }
      byPosition.get(positionId)!.push(player.id);
    } else {
      if (open[team][pos] <= 0) return false;
      open[team][pos]--;
      pending[team]--;
      if (!possible()) {
        open[team][pos]++;
        pending[team]++;
        return false;
      }
    }
    assignments.set(player.id, { positionId, teamNumber: (team ?? -1) + 1, byPreference });
    return true;
  }

  const unplaced = players.filter((p) => !p.prefs.some((id) => take(p, id, true)));
  for (const player of unplaced) {
    const team = teamOf.get(player.id);
    const room = (id: string) => (team === undefined ? left(indexOf.get(id)!) : open[team][indexOf.get(id)!]);
    const options = positions.map((p) => p.id).sort((a, b) =>
      Number(a === goalkeeperId) - Number(b === goalkeeperId) || room(b) - room(a)
    );
    options.some((id) => take(player, id, false));
  }

  const teamSize = open.map((slots) => perTeamTotal(positions) - slots.reduce((a, b) => a + b, 0));
  dealToTeams(byPosition, positions, open, teamSize, random, fill, (id, _positionId, team) => {
    assignments.get(id)!.teamNumber = team + 1;
  });
  return assignments;
}

const PLACEMENTS_TO_TRY = 20;

/**
 * Splits players into teams and keeps groups together. `players` must already
 * be sorted by priority (earliest paid first).
 *
 * Who plays is decided as if there were no groups, so joining a group never
 * moves anyone ahead. Then a few random placements of the groups are tried and
 * the one that honours the most position choices wins.
 *
 * Throws a GroupError when the groups cannot all be kept together.
 */
/** Between equally full teams: Tim 1 first, or whichever chance picks. */
export type FillOrder = "ordered" | "random";
/** An event's team order; anything unknown is "in order". */
export const cleanTeamOrder = (value: unknown): FillOrder => (value === "random" ? "random" : "ordered");

export function splitTeams(
  players: SplitPlayer[],
  positions: MatchPosition[],
  teamCount: number,
  random: () => number = Math.random,
  fill: FillOrder = "ordered"
): SplitResult {
  const plain = splitWithoutGroups(players, positions, teamCount, random, fill);
  const playing = players.filter((p) => plain.assignments.has(p.id));
  const groups = groupMembers(playing);
  if (groups.size === 0) return plain;

  const teamSize = perTeamTotal(positions);
  const sizes = [...groups].map(([group, members]): [number, number] => [group, members.length]);
  if (sizes.some(([, size]) => size > teamSize)) throw new GroupError("groupTooBig");

  let best: { assignments: SplitResult["assignments"]; score: number } | null = null;
  for (let i = 0; i < PLACEMENTS_TO_TRY; i++) {
    const placed = placeGroups(sizes, teamCount, teamSize, random, i % 2 === 0);
    if (!placed) throw new GroupError("groupsDontFit");
    const teamOf = new Map([...groups].flatMap(([group, members]) => members.map((m) => [m.id, placed.get(group)!] as const)));
    const assignments = assignWithGroups(playing, positions, teamCount, teamOf, random, fill);
    const perTeam = Array(teamCount).fill(0);
    let chosen = 0;
    let teamSum = 0;
    for (const a of assignments.values()) {
      perTeam[a.teamNumber - 1]++;
      teamSum += a.teamNumber;
      if (a.byPreference) chosen++;
    }
    // Most choices honoured first, then the most even teams; in order, Tim 1 wins a tie
    const score = chosen * 1000 - (Math.max(...perTeam) - Math.min(...perTeam)) - (fill === "ordered" ? teamSum / 1e6 : 0);
    if (!best || score > best.score) best = { assignments, score };
  }
  return { ...plain, assignments: best!.assignments };
}

/** Keeps the chosen captains in different teams: one too many in a team trades places with the same position elsewhere. */
export function placeCaptains(
  assignments: SplitResult["assignments"],
  captains: string[],
  groupOf: Map<string, number>,
  teamCount: number
): SplitResult["assignments"] {
  const chosen = [...new Set(captains)].filter(Boolean);
  if (chosen.some((id) => !assignments.has(id))) throw new GroupError("captainNotPlaying");
  const result = new Map(assignments);
  const led = new Set<number>();
  const extra: string[] = [];
  // Someone in a group stays with it, so they come first
  for (const id of [...chosen].sort((a, b) => Number(groupOf.has(b)) - Number(groupOf.has(a)))) {
    const team = result.get(id)!.teamNumber;
    if (!led.has(team)) led.add(team);
    else if (groupOf.has(id)) throw new GroupError("captainsSameGroup");
    else extra.push(id);
  }
  for (const id of extra) {
    const mine = result.get(id)!;
    const place = Array.from({ length: teamCount }, (_, i) => i + 1).filter((team) => !led.has(team)).map((team) => {
      const there = [...result].filter(([, a]) => a.teamNumber === team && a.positionId === mine.positionId);
      return { team, free: there.length === 0, partner: there.find(([other]) => !chosen.includes(other) && !groupOf.has(other)) };
    }).find((t) => t.free || t.partner);
    if (!place) throw new GroupError("captainsSameGroup");
    if (place.partner) result.set(place.partner[0], { ...place.partner[1], teamNumber: mine.teamNumber });
    result.set(id, { ...mine, teamNumber: place.team });
    led.add(place.team);
  }
  return result;
}

/** What the admin should know about the groups before splitting. */
export function checkGroups(players: SplitPlayer[], positions: MatchPosition[], teamCount: number): GroupIssue[] {
  const all = groupMembers(players);
  if (all.size === 0) return [];
  const { assignments } = splitWithoutGroups(players, positions, teamCount, Math.random);
  const playing = groupMembers(players.filter((p) => assignments.has(p.id)));
  const goalkeeper = goalkeeperPosition(positions);
  const teamSize = perTeamTotal(positions);
  const ids = (members: SplitPlayer[]) => members.map((m) => m.id);
  const issues: GroupIssue[] = [];

  for (const [group, members] of playing) {
    if (members.length > teamSize) issues.push({ kind: "tooBig", group, playerIds: ids(members) });
  }
  if (issues.length === 0 && playing.size > 0) {
    const sizes = [...playing].map(([group, members]): [number, number] => [group, members.length]);
    if (!placeGroups(sizes, teamCount, teamSize, Math.random, true)) {
      issues.push({ kind: "dontFit", playerIds: [...playing.values()].flatMap(ids) });
    }
  }
  for (const [group, members] of playing) {
    const keepers = goalkeeper ? members.filter((m) => m.prefs[0] === goalkeeper.id) : [];
    if (goalkeeper && keepers.length > goalkeeper.perTeam) issues.push({ kind: "extraGoalkeepers", group, playerIds: ids(keepers) });
  }
  for (const [group, members] of all) {
    const waiting = members.filter((m) => !assignments.has(m.id));
    if (waiting.length > 0) issues.push({ kind: "onWaitingList", group, playerIds: ids(waiting) });
  }
  return issues;
}

/**
 * An empty place for someone who has no team yet, without moving anyone else:
 * the first chosen position with room, in the smallest such team. A group
 * member only joins the team of their group. Null when there is no such place.
 */
export function placeLatecomer(
  placed: { teamNumber: number | null; assignedPosition: string | null; groupNumber?: number | null }[],
  positions: MatchPosition[],
  teamCount: number,
  prefs: string[],
  group: number | null = null
): { positionId: string; teamNumber: number } | null {
  const inTeams = placed.filter((r) => r.teamNumber !== null);
  const groupTeam = group === null ? undefined : inTeams.find((r) => r.groupNumber === group)?.teamNumber;
  const teams = groupTeam ? [groupTeam] : Array.from({ length: teamCount }, (_, i) => i + 1);
  const size = (team: number) => inTeams.filter((r) => r.teamNumber === team).length;
  const hasRoom = (team: number, id: string) =>
    inTeams.filter((r) => r.teamNumber === team && r.assignedPosition === id).length < (positions.find((p) => p.id === id)?.perTeam ?? 0);

  // Staying with the group matters more than the chosen position
  const goalkeeperId = goalkeeperPosition(positions)?.id;
  // As in the split, the position with the most room comes first
  const free = (p: MatchPosition) => p.perTeam - inTeams.filter((r) => r.teamNumber === groupTeam && r.assignedPosition === p.id).length;
  const others = groupTeam && !prefs.includes(goalkeeperId ?? "")
    ? positions.filter((p) => p.id !== goalkeeperId).sort((x, y) => free(y) - free(x)).map((p) => p.id)
    : [];
  for (const positionId of [...prefs, ...others]) {
    const open = teams.filter((t) => hasRoom(t, positionId)).sort((a, b) => size(a) - size(b));
    if (open.length > 0) return { positionId, teamNumber: open[0] };
  }
  return null;
}

/**
 * True when saved teams no longer match the event: a position or team is gone
 * or smaller, or there is room for someone who has no team.
 */
export function teamsOutdated(
  regs: { teamNumber: number | null; assignedPosition: string | null }[],
  positions: MatchPosition[],
  teamCount: number
): boolean {
  const placed = regs.filter((r) => r.teamNumber !== null);
  if (placed.length === 0) return false;
  const used = new Map<string, number>();
  for (const r of placed) {
    const perTeam = positions.find((p) => p.id === r.assignedPosition)?.perTeam ?? 0;
    const key = `${r.teamNumber}/${r.assignedPosition}`;
    used.set(key, (used.get(key) ?? 0) + 1);
    if (r.teamNumber! > teamCount || used.get(key)! > perTeam) return true;
  }
  return placed.length < regs.length && placed.length < totalSlots(positions, teamCount);
}
