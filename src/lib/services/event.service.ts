import { Prisma, type Event, type EventRegistration } from "@prisma/client";
import type { IEventService } from "@/lib/interfaces/service.interfaces";
import type { IEventRepository, IEventRegistrationRepository, EventWithRegistrations, EventSummary } from "@/lib/interfaces/repository.interfaces";
import { jakartaNow } from "@/lib/db/prisma";
import { PlayerError } from "@/lib/services/player.service";
import {
  CHOICE_MODES,
  goalkeeperPosition,
  parseMatchPositions,
  parsePrefs,
  splitTeams,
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
    maxPlayers: number;
    maxGoalkeepers: number;
    matchMode?: boolean;
    teamCount?: number;
    matchPositions?: string;
    choiceMode?: string;
  }): Promise<Event> {
    const match = normalizeMatchFields({
      matchMode: !!data.matchMode,
      teamCount: data.teamCount ?? 2,
      matchPositions: data.matchPositions ?? "[]",
      choiceMode: data.choiceMode ?? "rankAll",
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
      maxPlayers: match.maxPlayers!,
      maxGoalkeepers: match.maxGoalkeepers!,
      status: "open",
      matchMode: match.matchMode!,
      teamCount: match.teamCount!,
      matchPositions: match.matchPositions!,
      choiceMode: match.choiceMode!,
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
    data: { player: { id: string; nickname: string }; phone: string; position: string; positionPrefs?: string[] }
  ): Promise<{ registration: EventRegistration; status: "registered" | "waiting" }> {
    const event = await this.eventRepo.findById(eventId);
    if (!event) throw new Error("Event not found");
    if (event.status !== "open") throw new Error("Event is closed");

    if (event.matchMode) {
      const prefs = data.positionPrefs ?? [];
      const positions = parseMatchPositions(event.matchPositions);
      const error = validatePrefs(prefs, positions, event.choiceMode as ChoiceMode);
      if (error) throw new Error(error);

      const active = event.registrations.filter((r) => r.status === "registered" || r.status === "confirmed").length;
      const status = active >= event.maxPlayers ? "waiting" : "registered";
      const registration = await this.createRegistration({
        eventId,
        name: data.player.nickname,
        phone: data.phone,
        position: prefs[0] === goalkeeperPosition(positions)?.id ? "goalkeeper" : "player",
        status,
        paymentStatus: "unpaid",
        paidAt: null,
        positionPrefs: JSON.stringify(prefs),
        assignedPosition: null,
        teamNumber: null,
        playerId: data.player.id,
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
      playerId: data.player.id,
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
    data: { status?: string; position?: string; paymentStatus?: string }
  ): Promise<EventRegistration> {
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
    return this.registrationRepo.update(id, update);
  }

  /**
   * Assigns every registration a position and team (see splitTeams).
   * Priority: paid first by paid time, then unpaid by registration time.
   * Running it again reshuffles the teams.
   */
  async splitTeams(eventId: string): Promise<{ assigned: number; bench: number; emptySlots: number }> {
    const event = await this.eventRepo.findById(eventId);
    if (!event) throw new Error("Event not found");
    if (!event.matchMode) throw new Error("Event is not in match mode");
    const positions = parseMatchPositions(event.matchPositions);
    if (totalSlots(positions, event.teamCount) === 0) throw new Error("No positions configured");

    const time = (d: Date | null) => (d ? new Date(d).getTime() : Infinity);
    const ordered = [...event.registrations].sort((a, b) => {
      const aPaid = a.paymentStatus === "paid" ? 0 : 1;
      const bPaid = b.paymentStatus === "paid" ? 0 : 1;
      if (aPaid !== bPaid) return aPaid - bPaid;
      if (aPaid === 0 && time(a.paidAt) !== time(b.paidAt)) return time(a.paidAt) - time(b.paidAt);
      if (time(a.createdAt) !== time(b.createdAt)) return time(a.createdAt) - time(b.createdAt);
      return a.id.localeCompare(b.id);
    });

    const result = splitTeams(
      ordered.map((r) => ({ id: r.id, prefs: parsePrefs(r.positionPrefs) })),
      positions,
      event.teamCount
    );

    await this.registrationRepo.saveTeamAssignments(
      event.registrations.map((r) => {
        const a = result.assignments.get(r.id);
        return { id: r.id, assignedPosition: a?.positionId ?? null, teamNumber: a?.teamNumber ?? null };
      })
    );

    return { assigned: result.assignments.size, bench: result.bench.length, emptySlots: result.emptySlots };
  }

  async removeRegistration(id: string): Promise<void> {
    return this.registrationRepo.delete(id);
  }
}
