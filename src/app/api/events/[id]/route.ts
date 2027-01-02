import { rememberBankAccounts } from "@/lib/bank-account-store";
import { cleanTeamOrder } from "@/lib/team-split";
import { cleanSurface } from "@/lib/surface";
import { cleanStrategy } from "@/lib/team-strategy";
import { cleanEventType } from "@/lib/event-type";
import { cleanLocationUrl } from "@/lib/location-url";
import { cleanShortText, parseResult, serializeResult } from "@/lib/match-result";
import { NextRequest } from "next/server";
import { eventService } from "@/lib/container";
import { validateAdminSession } from "@/lib/auth";
import { getViewer } from "@/lib/player-auth";
import { toAdminEvent, toPlayerEvent } from "@/lib/event-view";
import { cleanFee, cleanKeeperFee } from "@/lib/rupiah";
import { successResponse, errorResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const viewer = await getViewer();
  if (!viewer) return errorResponse("Unauthorized", 401);
  const { id } = await params;
  const event = await eventService.getById(id);
  if (!event) return errorResponse("Event not found", 404);
  const playerId = viewer.player?.id ?? null;
  // The event page asks for what players see, so an admin looking at it sees the same
  const full = viewer.isAdmin && request.nextUrl.searchParams.get("view") !== "player";
  return successResponse(full ? toAdminEvent(event, playerId) : toPlayerEvent(event, playerId));
}

export async function PUT(request: NextRequest, { params }: Params) {
  const isAdmin = await validateAdminSession();
  if (!isAdmin) return errorResponse("Unauthorized", 401);

  const { id } = await params;
  const body = await request.json();
  if (body.fee !== undefined) {
    body.fee = cleanFee(body.fee);
    if (body.fee === undefined) return errorResponse("Invalid entry fee");
  }
  if (body.goalkeeperFee !== undefined) {
    body.goalkeeperFee = cleanKeeperFee(body.goalkeeperFee);
    if (body.goalkeeperFee === undefined) return errorResponse("Invalid entry fee");
  }
  if (body.opponent !== undefined) body.opponent = cleanShortText(body.opponent);
  if (body.eventType !== undefined) body.eventType = cleanEventType(body.eventType);
  if (body.status === "closed") {
    const result = parseResult(serializeResult(body.result));
    if (result?.home == null || result.away == null) return errorResponse("scoreRequired");
  }
  if (body.result !== undefined) body.result = serializeResult(body.result);
  if (body.surface !== undefined) body.surface = cleanSurface(body.surface);
  if (body.strategy !== undefined) body.strategy = cleanStrategy(body.strategy);
  if (body.teamOrder !== undefined) body.teamOrder = cleanTeamOrder(body.teamOrder);
  if (body.locationUrl !== undefined) body.locationUrl = cleanLocationUrl(body.locationUrl);
  if (body.eventDate) body.eventDate = new Date(body.eventDate);
  if (body.endDate !== undefined) body.endDate = body.endDate ? new Date(body.endDate) : null;
  if (body.maxPlayers) body.maxPlayers = Number(body.maxPlayers);
  if (body.maxGoalkeepers) body.maxGoalkeepers = Number(body.maxGoalkeepers);
  if (body.matchMode !== undefined) body.matchMode = !!body.matchMode;
  if (body.teamCount !== undefined) body.teamCount = Number(body.teamCount);
  if (Array.isArray(body.matchPositions)) body.matchPositions = JSON.stringify(body.matchPositions);
  try {
    const event = await eventService.update(id, body);
    await rememberBankAccounts([event.bankAccount]);
    return successResponse(event);
  } catch (err: unknown) {
    return errorResponse(err instanceof Error ? err.message : "Update failed");
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const isAdmin = await validateAdminSession();
  if (!isAdmin) return errorResponse("Unauthorized", 401);

  const { id } = await params;
  await eventService.delete(id);
  return successResponse({ message: "Deleted" });
}
