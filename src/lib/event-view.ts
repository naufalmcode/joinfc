// What each kind of visitor may see of an event. Pure functions, no "@/"
// imports, so the tests can load this file directly.
import type { EventRegistration } from "@prisma/client";

type WithRegistrations = { registrations: EventRegistration[] };

function isMine(r: EventRegistration, playerId: string | null): boolean {
  return playerId !== null && r.playerId === playerId;
}

/** Lists the allowed fields, so new private columns stay private. */
export function toPlayerEvent<T extends WithRegistrations>(event: T, playerId: string | null) {
  const { registrations, ...rest } = event;
  return {
    ...rest,
    registrations: registrations.map((r) => ({
      id: r.id,
      name: r.name,
      position: r.position,
      status: r.status,
      isMe: isMine(r, playerId),
    })),
  };
}

export function toAdminEvent<T extends WithRegistrations>(event: T, playerId: string | null) {
  const { registrations, ...rest } = event;
  return {
    ...rest,
    registrations: registrations.map((r) => ({ ...r, isMe: isMine(r, playerId) })),
  };
}
