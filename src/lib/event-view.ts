// What each kind of visitor may see of an event. Pure functions, no "@/"
// imports, so the tests can load this file directly.
import type { EventRegistration } from "@prisma/client";

type WithRegistrations = { gameType: string | null; matchPositions: string; registrations: EventRegistration[] };

function isMine(r: EventRegistration, playerId: string | null): boolean {
  return playerId !== null && r.playerId === playerId;
}

/** Lists the allowed fields, so new private columns stay private. */
export function toPlayerEvent<T extends WithRegistrations>(event: T, playerId: string | null) {
  const { registrations, ...rest } = event;
  // Teams and positions are for players who have paid
  const seesTeams = registrations.some((r) => isMine(r, playerId) && r.status !== "cancelled" && r.paymentStatus === "paid");
  return {
    ...rest,
    // Someone who cancelled is only shown to themselves
    registrations: registrations.filter((r) => r.status !== "cancelled" || isMine(r, playerId)).map((r) => ({
      id: r.id,
      name: r.name,
      position: r.position,
      status: r.status,
      teamNumber: seesTeams ? r.teamNumber : null,
      assignedPosition: seesTeams ? r.assignedPosition : null,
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
