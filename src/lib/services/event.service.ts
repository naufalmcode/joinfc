import { Prisma, type Event, type EventRegistration } from "@prisma/client";
import type { IEventService } from "@/lib/interfaces/service.interfaces";
import type { IEventRepository, IEventRegistrationRepository, EventWithRegistrations, EventSummary } from "@/lib/interfaces/repository.interfaces";
import { jakartaNow } from "@/lib/db/prisma";
import { PlayerError } from "@/lib/services/player.service";
import { isGameType, paidOrder } from "@/lib/formations";
import { drawCaptains, parseTeamInfo, serializeTeamInfo } from "@/lib/team-info";
import {
  CHOICE_MODES,
  goalkeeperPosition,
  parseMatchPositions,
  parsePrefs,
  placeCaptains,
  placeLatecomer,
  splitTeams,
  firstDraw,
  cleanTeamOrder,
  totalSlots,
  validatePrefs,
  type ChoiceMode,
} from "@/lib/team-split";

/**
 * Cleans match-mode fields and, for match events, derives the player quota
 * from the positions (teams × slots per team).
 */
export function normalizeMatchFields<T extends Partial<Event>>(data: T, current?: Event): T {
  const out = { ...data };
  if (out.matchPositions !== undefined) {
    out.matchPositions = JSON.stringify(parseMatchPositions(out.matchPositions));
  }
  if (out.teamCount !== undefined) out.teamCount = Math.max(1, Math.floor(Number(out.teamCount) || 1));
  if (out.choiceMode !== undefined && !CHOICE_MODES.includes(out.choiceMode as ChoiceMode)) {
    out.choiceMode = "rankAll";
  }
  if (out.teamInfo !== undefined) out.teamInfo = serializeTeamInfo(out.teamInfo);
  if (out.gameType !== undefined && !isGameType(out.gameType)) out.gameType = null;
  const matchMode = out.matchMode ?? current?.matchMode ?? false;
  if (matchMode) {
    const positions = parseMatchPositions(out.matchPositions ?? current?.matchPositions);
    const teams = out.teamCount ?? current?.teamCount ?? 2;
    out.maxPlayers = totalSlots(positions, teams);
    out.maxGoalkeepers = 0;
  }
  return out;
}

export class EventService implements IEventService {
  constructor(
    private readonly eventRepo: IEventRepository,
    private readonly registrationRepo: IEventRegistrationRepository
  ) {}

  async getAll(): Promise<EventWithRegistrations[]> {
    return this.eventRepo.findAll();
  }

  async getAllSummary(): Promise<EventSummary[]> {
    return this.eventRepo.findAllSummary();
  }

  async getOpen(): Promise<EventWithRegistrations[]> {
    return this.eventRepo.findOpen();
  }

  async getById(id: string): Promise<EventWithRegistrations | null> {
    return this.eventRepo.findById(id);
  }

  async create(data: {
    title: string;
    description?: string;
    location: string;
    locationUrl?: string;
    eventDate: Date;
    endDate?: Date | null;
    bankAccount: string;
    fee?: number | null;
    goalkeeperFee?: number | null;
    opponent?: string | null;
    eventType?: string | null;
    maxPlayers: number;
    maxGoalkeepers: number;
    matchMode?: boolean;
    teamCount?: number;
    matchPositions?: string;
    choiceMode?: string;
    gameType?: string | null;
    surface?: string | null;
    strategy?: string | null;
    teamOrder?: string;
  }): Promise<Event> {
    const match = normalizeMatchFields({
      matchMode: !!data.matchMode,
      teamCount: data.teamCount ?? 2,
      matchPositions: data.matchPositions ?? "[]",
      choiceMode: data.choiceMode ?? "rankAll",
      gameType: data.gameType ?? null,
      maxPlayers: data.maxPlayers,
      maxGoalkeepers: data.maxGoalkeepers,
    });
    return this.eventRepo.create({
      title: data.title,
      description: data.description ?? null,
      location: data.location,
      locationUrl: data.locationUrl ?? null,
      eventDate: data.eventDate,
      endDate: data.endDate ?? null,
      bankAccount: data.bankAccount,
      fee: data.fee ?? null,
      goalkeeperFee: data.goalkeeperFee ?? null,
      opponent: data.opponent ?? null,
      eventType: data.eventType ?? null,
      result: null,
      maxPlayers: match.maxPlayers!,
      maxGoalkeepers: match.maxGoalkeepers!,
      status: "open",
      matchMode: match.matchMode!,
      teamCount: match.teamCount!,
      matchPositions: match.matchPositions!,
      choiceMode: match.choiceMode!,
      gameType: match.gameType ?? null,
      teamInfo: null,
      surface: data.surface ?? null,
      strategy: data.strategy ?? null,
      teamOrder: cleanTeamOrder(data.teamOrder),
    });
  }

  async update(id: string, data: Partial<Event>): Promise<Event> {
    const current = await this.eventRepo.findById(id);
    if (!current) throw new Error("Event not found");
    return this.eventRepo.update(id, normalizeMatchFields(data, current));
  }

  async delete(id: string): Promise<void> {
    return this.eventRepo.delete(id);
  }

  async register(
    eventId: string,
    data: { player: { id: string; nickname: string }; phone: string; position: string; positionPrefs?: string[]; invitedBy?: string | null }
  ): Promise<{ registration: EventRegistration; status: "registered" | "waiting" }> {
    const event = await this.eventRepo.findById(eventId);
    if (!event) throw new Error("Event not found");
    if (event.status !== "open") throw new Error("Event is closed");

    if (event.matchMode) {
      const positions = parseMatchPositions(event.matchPositions);
      const goalkeeper = goalkeeperPosition(positions);
      const outfield = positions.filter((p) => p.id !== goalkeeper?.id);
      let prefs = data.positionPrefs ?? [];
      // Player or goalkeeper says enough when there is nothing to rank
      if (prefs.length === 0) {
        if (data.position === "goalkeeper" && goalkeeper) prefs = [goalkeeper.id];
        else if (data.position !== "goalkeeper" && outfield.length === 1) prefs = [outfield[0].id];
      }
      const error = validatePrefs(prefs, positions, event.choiceMode as ChoiceMode);
      if (error) throw new Error(error);

      const active = event.registrations.filter((r) => r.status === "registered" || r.status === "confirmed").length;
      const status = active >= event.maxPlayers ? "waiting" : "registered";
      const registration = await this.createRegistration({
        eventId,
        name: data.player.nickname,
        phone: data.phone,
        position: prefs[0] === goalkeeper?.id ? "goalkeeper" : "player",
        status,
        paymentStatus: "unpaid",
        paidAt: null,
        positionPrefs: JSON.stringify(prefs),
        assignedPosition: null,
        teamNumber: null,
        groupNumber: null,
        playerId: data.player.id,
        invitedBy: data.invitedBy ?? null,
      });
      return { registration, status };
    }

    const position = data.position === "goalkeeper" ? "goalkeeper" : "player";

    // Use already-loaded registrations instead of a separate count query
    const currentCount = event.registrations.filter(
      (r) => r.position === position && (r.status === "registered" || r.status === "confirmed")
    ).length;
    const maxSlots = position === "goalkeeper" ? event.maxGoalkeepers : event.maxPlayers;
    const status = currentCount >= maxSlots ? "waiting" : "registered";

    const registration = await this.createRegistration({
      eventId,
      name: data.player.nickname,
      phone: data.phone,
      position,
      status,
      paymentStatus: "unpaid",
      paidAt: null,
      positionPrefs: "[]",
      assignedPosition: null,
      teamNumber: null,
      groupNumber: null,
      playerId: data.player.id,
      invitedBy: data.invitedBy ?? null,
    });

    return { registration, status };
  }

  /** The database allows one registration per account and event. */
  private async createRegistration(data: Omit<EventRegistration, "id" | "createdAt">): Promise<EventRegistration> {
    try {
      return await this.registrationRepo.create(data);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new PlayerError("alreadyRegistered", 409);
      }
      throw err;
    }
  }

  async updateRegistration(
    id: string,
    data: { status?: string; position?: string; paymentStatus?: string; positionPrefs?: unknown }
  ): Promise<EventRegistration> {
    if (data.positionPrefs !== undefined) return this.setPrefs(id, data.positionPrefs);
    // Cancelling keeps the record, with what was paid, but frees the place
    if (data.status === "cancelled") {
      const cancelled = await this.registrationRepo.update(id, { status: "cancelled", teamNumber: null, assignedPosition: null, groupNumber: null });
      await this.fillFreedPlaces(cancelled.eventId);
      return cancelled;
    }
    const update: Partial<EventRegistration> = {};
    if (data.status) update.status = data.status;
    if (data.position) update.position = data.position;
    if (data.paymentStatus === "paid") {
      // paidAt decides team-split priority, so it is set when marked paid
      update.paymentStatus = "paid";
      // keep milliseconds (jakartaNow drops them) so quick clicks keep their order
      const paidAt = jakartaNow();
      paidAt.setMilliseconds(new Date().getMilliseconds());
      update.paidAt = paidAt;
    } else if (data.paymentStatus === "unpaid") {
      update.paymentStatus = "unpaid";
      update.paidAt = null;
    }
    let registration = await this.registrationRepo.update(id, update);
    if (registration.status === "cancelled" && data.paymentStatus) registration = await this.restore(registration);
    return data.paymentStatus === "paid" ? this.fillEmptyPlace(registration) : registration;
  }

  /** The admin changes what someone asked for; their place stays as it is. */
  private async setPrefs(id: string, value: unknown): Promise<EventRegistration> {
    const registration = await this.registrationRepo.findById(id);
    const event = registration && (await this.eventRepo.findById(registration.eventId));
    if (!event) throw new PlayerError("Event not found", 404);
    const positions = parseMatchPositions(event.matchPositions);
    const prefs = Array.isArray(value) ? value : [];
    if (prefs.length === 0 || new Set(prefs).size !== prefs.length || prefs.some((p) => !positions.some((x) => x.id === p))) {
      throw new PlayerError("prefsInvalid", 400);
    }
    const goalkeeperId = goalkeeperPosition(positions)?.id;
    const keeper = prefs[0] === goalkeeperId;
    return this.registrationRepo.update(id, {
      positionPrefs: JSON.stringify(keeper ? [goalkeeperId] : prefs.filter((p) => p !== goalkeeperId)),
      position: keeper ? "goalkeeper" : "player",
    });
  }

  async movePlayer(eventId: string, move: { id: string; withId?: string; teamNumber: number; positionId: string }): Promise<void> {
    const event = await this.eventRepo.findById(eventId);
    if (!event?.matchMode) throw new PlayerError("swapInvalid", 400);
    const coming = event.registrations.filter((r) => r.status !== "cancelled");
    const one = coming.find((r) => r.id === move.id);
    if (!one) throw new PlayerError("swapInvalid", 400);
    const placeOf = (r: EventRegistration) => ({ id: r.id, teamNumber: r.teamNumber, assignedPosition: r.assignedPosition, status: r.status });

    let updates: ReturnType<typeof placeOf>[];
    if (move.withId) {
      const two = coming.find((r) => r.id === move.withId);
      if (!two || two.id === one.id || (one.teamNumber === null && two.teamNumber === null)) throw new PlayerError("swapInvalid", 400);
      // Someone without a team also takes over the other's waiting list status
      const trade = one.teamNumber === null || two.teamNumber === null;
      updates = [
        { ...placeOf(two), id: one.id, status: trade ? two.status : one.status },
        { ...placeOf(one), id: two.id, status: trade ? one.status : two.status },
      ];
    } else {
      const position = parseMatchPositions(event.matchPositions).find((p) => p.id === move.positionId);
      if (!position || !Number.isInteger(move.teamNumber) || move.teamNumber < 1 || move.teamNumber > event.teamCount) {
        throw new PlayerError("placeUnknown", 400);
      }
      const there = coming.filter((r) => r.id !== one.id && r.teamNumber === move.teamNumber && r.assignedPosition === position.id);
      if (there.length >= position.perTeam) throw new PlayerError("placeTaken", 400);
      updates = [{ id: one.id, teamNumber: move.teamNumber, assignedPosition: position.id, status: one.status === "waiting" ? "registered" : one.status }];
    }

    // A captain who leaves a team hands the band to whoever arrives, or to a team mate
    const after = coming.map((r) => updates.find((u) => u.id === r.id) ?? placeOf(r));
    const teams = parseTeamInfo(event.teamInfo, event.teamCount).map((team, i) => {
      const own = after.filter((r) => r.teamNumber === i + 1);
      if (!team.captain || own.some((r) => r.id === team.captain) || !updates.some((u) => u.id === team.captain)) return team;
      const arrived = updates.find((u) => u.teamNumber === i + 1);
      return { ...team, captain: arrived?.id ?? own[0]?.id ?? null };
    });
    await this.registrationRepo.saveTeamAssignments(eventId, JSON.stringify(teams), updates);
  }

  /** Choosing a payment status brings a cancelled registration back, if there is room. */
  private async restore(registration: EventRegistration): Promise<EventRegistration> {
    const event = await this.eventRepo.findById(registration.eventId);
    if (!event) return registration;
    const taken = event.registrations.filter(
      (r) => (r.status === "registered" || r.status === "confirmed") && (event.matchMode || r.position === registration.position)
    ).length;
    const limit = !event.matchMode && registration.position === "goalkeeper" ? event.maxGoalkeepers : event.maxPlayers;
    return this.registrationRepo.update(registration.id, { status: taken >= limit ? "waiting" : "registered" });
  }

  /** After the split, someone who pays takes an empty place; nobody else moves. */
  private async fillEmptyPlace(registration: EventRegistration): Promise<EventRegistration> {
    if (registration.teamNumber !== null || registration.status === "cancelled") return registration;
    const event = await this.eventRepo.findById(registration.eventId);
    if (!event?.matchMode) return registration;
    const inTeams = event.registrations.filter((r) => r.teamNumber !== null && r.status !== "cancelled");
    if (inTeams.length === 0) return registration; // not split yet
    const place = placeLatecomer(
      inTeams, parseMatchPositions(event.matchPositions), event.teamCount,
      parsePrefs(registration.positionPrefs), registration.groupNumber
    );
    if (!place) return registration;
    return this.registrationRepo.update(registration.id, {
      assignedPosition: place.positionId,
      teamNumber: place.teamNumber,
      status: registration.status === "waiting" ? "registered" : registration.status,
    });
  }

  /**
   * Assigns every registration a position and team (see splitTeams).
   * Priority: paid first by paid time, then unpaid by registration time.
   * Whoever gets no slot goes to the waiting list. Running it again
   * reshuffles the teams. Throws a GroupError, and changes nothing, when the
   * groups cannot be kept together.
   */
  async resetTeams(eventId: string): Promise<void> {
    const event = await this.eventRepo.findById(eventId);
    if (!event) throw new Error("Event not found");
    // Only the names and colours of the teams stay; captains and chosen numbers go with the split
    const teamInfo = event.teamInfo && JSON.stringify(parseTeamInfo(event.teamInfo, event.teamCount).map(({ name, color }) => ({ name, color, captain: null })));
    await this.registrationRepo.saveTeamAssignments(
      eventId,
      teamInfo,
      event.registrations.map((r) => ({ id: r.id, assignedPosition: null, teamNumber: null, status: r.status }))
    );
    // Whoever the split sent to the waiting list while there was still room is back in
    await this.fillFreedPlaces(eventId);
  }

  async splitTeams(eventId: string, order?: "ordered" | "random", captains: "none" | "draw" | string[] = "none"): Promise<{ assigned: number; waiting: number; emptySlots: number }> {
    const event = await this.eventRepo.findById(eventId);
    if (!event) throw new Error("Event not found");
    if (!event.matchMode) throw new Error("Event is not in match mode");
    const positions = parseMatchPositions(event.matchPositions);
    if (totalSlots(positions, event.teamCount) === 0) throw new Error("No positions configured");

    const coming = event.registrations.filter((r) => r.status !== "cancelled");
    // The first split is the one the line-up showed beforehand. After that only a
    // random order draws anew; in order there is nothing to draw
    const fill = order ?? cleanTeamOrder(event.teamOrder);
    const again = coming.some((r) => r.teamNumber !== null);
    const random = fill === "random" && again ? Math.random : firstDraw(coming.map((r) => r.id));
    const result = splitTeams(
      paidOrder(coming).map((r) => ({ id: r.id, prefs: parsePrefs(r.positionPrefs), paid: r.paymentStatus === "paid", group: r.groupNumber })),
      positions,
      event.teamCount,
      random,
      fill
    );

    const assignments = Array.isArray(captains)
      ? placeCaptains(result.assignments, captains, new Map(coming.flatMap((r) => (r.groupNumber === null ? [] : [[r.id, r.groupNumber] as const]))), event.teamCount)
      : result.assignments;

    // Every team by the chosen captain who is in it, if any
    const leaders = Array.isArray(captains) && Array.from({ length: event.teamCount }, (_, i) => captains.find((id) => assignments.get(id)?.teamNumber === i + 1) ?? "");
    const members = [...assignments].map(([id, a]) => ({ id, teamNumber: a.teamNumber }));
    await this.registrationRepo.saveTeamAssignments(
      eventId,
      drawCaptains(event.teamInfo, event.teamCount, members, Math.random, leaders || captains === "draw"),
      coming.map((r) => {
        const a = assignments.get(r.id);
        const status = !a ? "waiting" : r.status === "waiting" ? "registered" : r.status;
        return { id: r.id, assignedPosition: a?.positionId ?? null, teamNumber: a?.teamNumber ?? null, status };
      })
    );

    return { assigned: assignments.size, waiting: result.bench.length, emptySlots: result.emptySlots };
  }

  /** Replaces all groups of an event. Every group is a list of registration ids. */
  async saveGroups(eventId: string, groups: string[][]): Promise<void> {
    const event = await this.eventRepo.findById(eventId);
    if (!event) throw new PlayerError("Event not found", 404);
    const known = new Set(event.registrations.filter((r) => r.status !== "cancelled").map((r) => r.id));
    const ids = groups.flat();
    if (ids.some((id) => !known.has(id))) throw new PlayerError("groupUnknown", 400);
    if (new Set(ids).size !== ids.length) throw new PlayerError("groupDuplicate", 400);
    if (groups.some((g) => g.length < 2)) throw new PlayerError("groupTooSmall", 400);
    await this.registrationRepo.saveGroups(eventId, groups);
  }

  async removeRegistration(id: string): Promise<void> {
    const removed = await this.registrationRepo.delete(id);
    await this.fillFreedPlaces(removed.eventId);
  }

  /** The waiting list moves up, paid first, and after the split takes the empty places in the teams. */
  private async fillFreedPlaces(eventId: string): Promise<void> {
    const event = await this.eventRepo.findById(eventId);
    if (!event) return;
    const playing = (r: EventRegistration) => r.status === "registered" || r.status === "confirmed";
    const groupOf = (r: EventRegistration) => (event.matchMode ? "all" : r.position);
    const limit = (r: EventRegistration) =>
      !event.matchMode && r.position === "goalkeeper" ? event.maxGoalkeepers : event.maxPlayers;

    const taken = new Map<string, number>();
    for (const r of event.registrations.filter(playing)) taken.set(groupOf(r), (taken.get(groupOf(r)) ?? 0) + 1);
    // After the split, whoever fits an empty place moves up before the others: a keeper for a keeper
    const positions = parseMatchPositions(event.matchPositions);
    const inTeams = event.matchMode ? event.registrations.filter((r) => r.teamNumber !== null && r.status !== "cancelled") : [];
    const placeFor = (r: EventRegistration) =>
      inTeams.length > 0 ? placeLatecomer(inTeams, positions, event.teamCount, parsePrefs(r.positionPrefs), r.groupNumber) : null;
    const take = (r: EventRegistration, place: { positionId: string; teamNumber: number }) =>
      inTeams.push({ ...r, assignedPosition: place.positionId, teamNumber: place.teamNumber });

    // Places kept for the unpaid who moved up, so the next one does not count on them again
    const held: EventRegistration[] = [];
    let queue = paidOrder(event.registrations.filter((r) => r.status === "waiting"));
    while (queue.length > 0) {
      const open = queue.filter((r) => (taken.get(groupOf(r)) ?? 0) < limit(r));
      const r = open.find((x) => placeFor(x)) ?? open[0];
      if (!r) break;
      queue = queue.filter((x) => x !== r);
      taken.set(groupOf(r), (taken.get(groupOf(r)) ?? 0) + 1);
      r.status = "registered";
      await this.registrationRepo.update(r.id, { status: r.status });
      const place = placeFor(r);
      if (!place) continue;
      take(r, place);
      // Only the paid get a team
      if (r.paymentStatus === "paid") await this.registrationRepo.update(r.id, { assignedPosition: place.positionId, teamNumber: place.teamNumber });
      else held.push(inTeams[inTeams.length - 1]);
    }

    if (inTeams.length === 0) return; // not split yet
    for (const r of held) inTeams.splice(inTeams.indexOf(r), 1);
    const placed = new Set(inTeams.map((r) => r.id));
    const paid = event.registrations.filter((r) => !placed.has(r.id) && r.teamNumber === null && r.paymentStatus === "paid" && playing(r));
    for (const r of paidOrder(paid)) {
      const place = placeFor(r);
      if (!place) continue;
      await this.registrationRepo.update(r.id, { assignedPosition: place.positionId, teamNumber: place.teamNumber });
      take(r, place);
    }
  }

  /** Someone without an account, added by the admin. */
  async addGuest(eventId: string, data: { name: string; position: string; paid: boolean }): Promise<EventRegistration> {
    const event = await this.eventRepo.findById(eventId);
    if (!event) throw new PlayerError("Event not found", 404);
    const name = data.name.trim();
    if (!name || name.length > 30) throw new PlayerError("guestName", 400);

    let prefs: string[] = [];
    let position = data.position === "goalkeeper" ? "goalkeeper" : "player";
    if (event.matchMode) {
      const positions = parseMatchPositions(event.matchPositions);
      const goalkeeper = goalkeeperPosition(positions);
      if (data.position && !positions.some((p) => p.id === data.position)) throw new PlayerError("guestPosition", 400);
      const outfield = positions.filter((p) => p.id !== goalkeeper?.id).map((p) => p.id);
      // The chosen position first, then the others, so there is always a place to go
      prefs = data.position && data.position === goalkeeper?.id
        ? [data.position]
        : [...new Set([...(data.position ? [data.position] : []), ...outfield])];
      position = prefs[0] === goalkeeper?.id ? "goalkeeper" : "player";
    }

    const active = event.registrations.filter(
      (r) => (r.status === "registered" || r.status === "confirmed") && (event.matchMode || r.position === position)
    ).length;
    const limit = !event.matchMode && position === "goalkeeper" ? event.maxGoalkeepers : event.maxPlayers;
    const registration = await this.createRegistration({
      eventId,
      name,
      phone: "",
      position,
      status: active >= limit ? "waiting" : "registered",
      paymentStatus: "unpaid",
      paidAt: null,
      positionPrefs: JSON.stringify(prefs),
      assignedPosition: null,
      teamNumber: null,
      groupNumber: null,
      playerId: null, invitedBy: null,
    });
    return data.paid ? this.updateRegistration(registration.id, { paymentStatus: "paid" }) : registration;
  }
}
