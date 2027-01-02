// SOLID: Interface Segregation & Dependency Inversion
// Services depend on abstractions (interfaces), not concrete implementations

import type {
  SiteSettings,
  Highlight,
  CalendarSchedule,
  Event,
  EventRegistration,
  JerseyLaunch,
  JerseyRegistration,
  News,
  Vote,
  VoteResponse,
  Player,
} from "@prisma/client";
import type { EventWithRegistrations, EventSummary, JerseyLaunchWithRegistrations, JerseyLaunchSummary, VoteWithOptions } from "./repository.interfaces";

export type PublicSiteSettings = Omit<SiteSettings, "adminPassword">;

export interface ISiteSettingsService {
  getSettings(): Promise<PublicSiteSettings>;
  updateSettings(data: Partial<SiteSettings>): Promise<PublicSiteSettings>;
}

export interface IHighlightService {
  getAll(): Promise<Highlight[]>;
  getActive(): Promise<Highlight[]>;
  getById(id: string): Promise<Highlight | null>;
  create(data: { title: string; description?: string; imageUrl?: string; sortOrder?: number }): Promise<Highlight>;
  update(id: string, data: Partial<Highlight>): Promise<Highlight>;
  delete(id: string): Promise<void>;
}

export interface ICalendarService {
  getAll(): Promise<CalendarSchedule[]>;
  getUpcoming(): Promise<CalendarSchedule[]>;
  create(data: { title: string; description?: string; eventDate: Date; location?: string }): Promise<CalendarSchedule>;
  update(id: string, data: Partial<CalendarSchedule>): Promise<CalendarSchedule>;
  delete(id: string): Promise<void>;
}

export interface IEventService {
  getAll(): Promise<EventWithRegistrations[]>;
  getAllSummary(): Promise<EventSummary[]>;
  getOpen(): Promise<EventWithRegistrations[]>;
  getById(id: string): Promise<EventWithRegistrations | null>;
  create(data: {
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
    gameType?: string | null; choiceMode?: string; surface?: string | null; strategy?: string | null; teamOrder?: string;
  }): Promise<Event>;
  update(id: string, data: Partial<Event>): Promise<Event>;
  delete(id: string): Promise<void>;
  register(eventId: string, data: { player: { id: string; nickname: string }; phone: string; position: string; positionPrefs?: string[]; invitedBy?: string | null }): Promise<{ registration: EventRegistration; status: "registered" | "waiting" }>;
  updateRegistration(id: string, data: { status?: string; position?: string; paymentStatus?: string; positionPrefs?: unknown }): Promise<EventRegistration>;
  movePlayer(eventId: string, move: { id: string; withId?: string; teamNumber: number; positionId: string }): Promise<void>;
  removeRegistration(id: string): Promise<void>;
  resetTeams(eventId: string): Promise<void>;
  splitTeams(eventId: string, order?: "ordered" | "random", captains?: "none" | "draw" | string[]): Promise<{ assigned: number; waiting: number; emptySlots: number }>;
  saveGroups(eventId: string, groups: string[][]): Promise<void>;
  addGuest(eventId: string, data: { name: string; position: string; paid: boolean }): Promise<EventRegistration>;
}

export interface IJerseyService {
  getAll(): Promise<JerseyLaunchWithRegistrations[]>;
  getAllSummary(): Promise<JerseyLaunchSummary[]>;
  getOpen(): Promise<JerseyLaunchWithRegistrations[]>;
  getById(id: string): Promise<JerseyLaunchWithRegistrations | null>;
  getBySlug(slug: string): Promise<JerseyLaunchWithRegistrations | null>;
  create(data: { title: string; designUrls?: string[]; basePrice?: number; shirtOnlyPrice?: number | null; shortsOnlyPrice?: number | null; sizeSurcharges?: string }): Promise<JerseyLaunch>;
  update(id: string, data: Partial<JerseyLaunch>): Promise<JerseyLaunch>;
  delete(id: string): Promise<void>;
  register(launchId: string, data: { name: string; phone: string; number: number; size: string; jerseyType?: string; itemType?: string; shirtSize?: string }): Promise<JerseyRegistration>;
  updateRegistration(id: string, data: Partial<JerseyRegistration>): Promise<JerseyRegistration>;
  getTakenNumbers(launchId: string): Promise<number[]>;
  removeRegistration(id: string): Promise<void>;
}

export interface IReportService {
  generateEventReport(eventId: string): Promise<Buffer>;
  generateJerseyReport(launchId: string, columns?: string[]): Promise<Buffer>;
  generateAllEventsReport(): Promise<Buffer>;
}

export interface INewsService {
  getAll(): Promise<News[]>;
  getActive(): Promise<News[]>;
  create(data: { title: string; content: string; imageUrls?: string[] }): Promise<News>;
  update(id: string, data: Partial<News>): Promise<News>;
  delete(id: string): Promise<void>;
}

export interface IVoteService {
  getAll(): Promise<VoteWithOptions[]>;
  getOpen(): Promise<VoteWithOptions[]>;
  getById(id: string): Promise<VoteWithOptions | null>;
  create(data: { title: string; options: { name: string; imageUrl?: string }[] }): Promise<Vote>;
  update(id: string, data: { title?: string; status?: string; options?: { name: string; imageUrl?: string }[] }): Promise<Vote>;
  delete(id: string): Promise<void>;
  castVote(voteId: string, optionId: string): Promise<VoteResponse>;
}

export interface IPlayerService {
  list(): Promise<Player[]>;
  findByUsername(raw: string): Promise<Player>;
  isAvailable(query: { username?: string; nickname?: string; exceptId?: string }): Promise<{ username?: boolean; nickname?: boolean }>;
  register(data: { username: string; nickname: string; birthMonth: number; birthYear: number }): Promise<Player>;
  rename(id: string, nickname: string): Promise<Player>;
  remove(id: string): Promise<void>;
}
