// What each kind of visitor may see of an event. Pure functions, no "@/"
// imports, so the tests can load this file directly.
import type { EventRegistration } from "@prisma/client";
import { futsalTurns, paidOrder } from "./formations.ts";
import { goalkeeperPosition, parseMatchPositions } from "./team-split.ts";

type WithRegistrations = { gameType: string | null; matchPositions: string; registrations: EventRegistration[] };

function isMine(r: EventRegistration, playerId: string | null): boolean {
  return playerId !== null && r.playerId === playerId;
}

/**
 * Futsal: who comes on when, by registration id. Worked out here because it
 * follows from the payments, which players may not see.
 */
function turnsOf(event: WithRegistrations): Map<string, number> {
  if (event.gameType !== "futsal") return new Map();
  const goalkeeperId = goalkeeperPosition(parseMatchPositions(event.matchPositions))?.id;
  const ordered = paidOrder(event.registrations);
  const teams = [...new Set(ordered.flatMap((r) => r.teamNumber ?? []))];
  return new Map(teams.flatMap((team) =>
    futsalTurns(ordered.filter((r) => r.teamNumber === team && r.assignedPosition !== goalkeeperId))
      .turns.map((r, i): [string, number] => [r.id, i + 1])
  ));
}

/** Lists the allowed fields, so new private columns stay private. */
export function toPlayerEvent<T extends WithRegistrations>(event: T, playerId: string | null) {
  const { registrations, ...rest } = event;
  const turns = turnsOf(event);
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
      turn: seesTeams ? turns.get(r.id) ?? null : null,
      isMe: isMine(r, playerId),
    })),
  };
}

export function toAdminEvent<T extends WithRegistrations>(event: T, playerId: string | null) {
  const { registrations, ...rest } = event;
  const turns = turnsOf(event);
  return {
    ...rest,
    registrations: registrations.map((r) => ({ ...r, turn: turns.get(r.id) ?? null, isMe: isMine(r, playerId) })),
  };
}
