import { rememberBankAccounts } from "@/lib/bank-account-store";
import { cleanSurface } from "@/lib/surface";
import { cleanStrategy } from "@/lib/team-strategy";
import { cleanEventType } from "@/lib/event-type";
import { cleanLocationUrl } from "@/lib/location-url";
import { cleanShortText } from "@/lib/match-result";
import { NextRequest } from "next/server";
import { eventService } from "@/lib/container";
import { validateAdminSession } from "@/lib/auth";
import { getViewer } from "@/lib/player-auth";
import { toAdminEvent, toPlayerEvent } from "@/lib/event-view";
import { cleanFee, cleanKeeperFee } from "@/lib/rupiah";
import { successResponse, errorResponse } from "@/lib/api-utils";

export async function GET() {
  const viewer = await getViewer();
  if (!viewer) return errorResponse("Unauthorized", 401);
  const playerId = viewer.player?.id ?? null;
  if (viewer.isAdmin) {
    const events = await eventService.getAll();
    return successResponse(events.map((e) => toAdminEvent(e, playerId)));
  }
  const events = await eventService.getOpen();
  return successResponse(events.map((e) => toPlayerEvent(e, playerId)));
}

export async function POST(request: NextRequest) {
  const isAdmin = await validateAdminSession();
  if (!isAdmin) return errorResponse("Unauthorized", 401);

  const body = await request.json();
  if (!body.title || !body.location || !body.eventDate || !body.bankAccount || (!body.maxPlayers && !body.matchMode)) {
    return errorResponse("All fields are required");
  }

  const fee = cleanFee(body.fee);
  const goalkeeperFee = cleanKeeperFee(body.goalkeeperFee);
  if (fee === undefined || goalkeeperFee === undefined) return errorResponse("Invalid entry fee");

  const event = await eventService.create({
    ...body,
    fee,
    goalkeeperFee,
    locationUrl: cleanLocationUrl(body.locationUrl) ?? undefined,
    eventType: cleanEventType(body.eventType),
    opponent: cleanShortText(body.opponent),
    eventDate: new Date(body.eventDate),
    endDate: body.endDate ? new Date(body.endDate) : null,
    maxPlayers: Number(body.maxPlayers || 0),
    maxGoalkeepers: Number(body.maxGoalkeepers ?? 3),
    matchMode: !!body.matchMode,
    teamCount: Number(body.teamCount || 2),
    matchPositions: JSON.stringify(body.matchPositions ?? []),
    choiceMode: body.choiceMode,
    gameType: body.gameType ?? null,
    surface: cleanSurface(body.surface),
    strategy: cleanStrategy(body.strategy),
    teamOrder: body.teamOrder,
  });
  await rememberBankAccounts([event.bankAccount]);
  return successResponse(event, 201);
}
