import { NextRequest } from "next/server";
import { playerService } from "@/lib/container";
import { getCurrentPlayer } from "@/lib/player-auth";
import { asText, errorResponse, playerErrorResponse, readJson, successResponse } from "@/lib/api-utils";

export async function GET() {
  const player = await getCurrentPlayer();
  if (!player) return errorResponse("Unauthorized", 401);
  return successResponse({ id: player.id, username: player.username, nickname: player.nickname });
}

export async function PATCH(request: NextRequest) {
  const player = await getCurrentPlayer();
  if (!player) return errorResponse("Unauthorized", 401);
  const body = await readJson(request);
  try {
    const { id, username, nickname } = await playerService.rename(player.id, asText(body.nickname));
    return successResponse({ id, username, nickname });
  } catch (err) {
    return playerErrorResponse(err);
  }
}
