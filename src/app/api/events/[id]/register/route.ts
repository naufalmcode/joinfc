import { cleanShortText } from "@/lib/match-result";
import { NextRequest } from "next/server";
import { eventService } from "@/lib/container";
import { getCurrentPlayer } from "@/lib/player-auth";
import { isValidPhone } from "@/lib/player-rules";
import { PlayerError } from "@/lib/services/player.service";
import { asText, errorResponse, playerErrorResponse, readJson, successResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const player = await getCurrentPlayer();
  if (!player) return errorResponse("Unauthorized", 401);

  const { id } = await params;
  const body = await readJson(request);
  const phone = asText(body.phone);
  if (!isValidPhone(phone)) return errorResponse("phoneInvalid");

  try {
    const result = await eventService.register(id, {
      player: { id: player.id, nickname: player.nickname },
      phone,
      invitedBy: cleanShortText(body.invitedBy),
      position: asText(body.position) || "player",
      positionPrefs: Array.isArray(body.positionPrefs) ? body.positionPrefs : undefined,
    });
    return successResponse({ status: result.status }, 201);
  } catch (err: unknown) {
    if (err instanceof PlayerError) return playerErrorResponse(err);
    const message = err instanceof Error ? err.message : "Registration failed";
    return errorResponse(message);
  }
}
