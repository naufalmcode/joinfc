import { prisma, jakartaNow } from "@/lib/db/prisma";
import type { Event, EventRegistration } from "@prisma/client";
import type {
  IEventRepository,
  IEventRegistrationRepository,
  EventWithRegistrations,
  EventSummary,
} from "@/lib/interfaces/repository.interfaces";

export class EventRepository implements IEventRepository {
  async findAll(): Promise<EventWithRegistrations[]> {
    return prisma.event.findMany({
      include: { registrations: { orderBy: { createdAt: "asc" } } },
      orderBy: { eventDate: "desc" },
    });
  }

  async findAllSummary(): Promise<EventSummary[]> {
    return prisma.event.findMany({
      include: { _count: { select: { registrations: true } } },
      orderBy: { eventDate: "desc" },
    });
  }

  async findOpen(): Promise<EventWithRegistrations[]> {
    return prisma.event.findMany({
      where: { status: "open" },
      include: { registrations: { orderBy: { createdAt: "asc" } } },
      orderBy: { eventDate: "asc" },
    });
  }

  async findById(id: string): Promise<EventWithRegistrations | null> {
    return prisma.event.findUnique({
      where: { id },
      include: { registrations: { orderBy: { createdAt: "asc" } } },
    });
  }

  async create(data: Omit<Event, "id" | "createdAt" | "updatedAt">): Promise<Event> {
    return prisma.event.create({ data: { ...data, createdAt: jakartaNow() } });
  }

  async update(id: string, data: Partial<Event>): Promise<Event> {
    return prisma.event.update({ where: { id }, data });
  }

  async delete(id: string): Promise<void> {
    await prisma.event.delete({ where: { id } });
  }
}

export class EventRegistrationRepository implements IEventRegistrationRepository {
  async findByEventId(eventId: string): Promise<EventRegistration[]> {
    return prisma.eventRegistration.findMany({
      where: { eventId },
      orderBy: { createdAt: "asc" },
    });
  }

  async create(data: Omit<EventRegistration, "id" | "createdAt">): Promise<EventRegistration> {
    return prisma.eventRegistration.create({ data: { ...data, createdAt: jakartaNow() } });
  }

  async findById(id: string): Promise<EventRegistration | null> {
    return prisma.eventRegistration.findUnique({ where: { id } });
  }

  async update(id: string, data: Partial<EventRegistration>): Promise<EventRegistration> {
    return prisma.eventRegistration.update({ where: { id }, data });
  }

  async delete(id: string): Promise<EventRegistration> {
    return prisma.eventRegistration.delete({ where: { id } });
  }

  async countByEventIdAndPosition(eventId: string, position: string): Promise<number> {
    return prisma.eventRegistration.count({
      where: { eventId, position, status: { in: ["registered", "confirmed"] } },
    });
  }

  async saveTeamAssignments(
    eventId: string,
    teamInfo: string | null,
    updates: { id: string; assignedPosition: string | null; teamNumber: number | null; status: string }[]
  ): Promise<void> {
    await prisma.$transaction([
      prisma.event.update({ where: { id: eventId }, data: { teamInfo } }),
      ...updates.map((u) =>
        prisma.eventRegistration.update({
          where: { id: u.id },
          data: { assignedPosition: u.assignedPosition, teamNumber: u.teamNumber, status: u.status },
        })
      ),
    ]);
  }

  async saveGroups(eventId: string, groups: string[][]): Promise<void> {
    await prisma.$transaction([
      prisma.eventRegistration.updateMany({ where: { eventId }, data: { groupNumber: null } }),
      ...groups.map((ids, i) =>
        prisma.eventRegistration.updateMany({ where: { eventId, id: { in: ids } }, data: { groupNumber: i + 1 } })
      ),
    ]);
  }
}
