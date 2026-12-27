import { NextRequest } from "next/server";
import { eventService } from "@/lib/container";
import { getCurrentPlayer } from "@/lib/player-auth";
import { PlayerError } from "@/lib/services/player.service";
import { asText, errorResponse, playerErrorResponse, readJson, successResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const player = await getCurrentPlayer();
  if (!player) return errorResponse("Unauthorized", 401);

  const { id } = await params;
  const body = await readJson(request);

  // Phone is optional, but must be valid when provided
  if (body.phone && (typeof body.phone !== "string" || !/^\+?[0-9]{8,15}$/.test(body.phone))) {
    return errorResponse("Phone must be 8-15 digits, optionally starting with +");
  }

  try {
    const result = await eventService.register(id, {
      player: { id: player.id, nickname: player.nickname },
      phone: asText(body.phone),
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
