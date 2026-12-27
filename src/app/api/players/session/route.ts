import { NextRequest } from "next/server";
import { playerService } from "@/lib/container";
import { createPlayerSession, destroyPlayerSession } from "@/lib/player-auth";
import { asText, playerErrorResponse, readJson, successResponse } from "@/lib/api-utils";

export async function POST(request: NextRequest) {
  const body = await readJson(request);
  try {
    const player = await playerService.findByUsername(asText(body.username));
    await createPlayerSession(player.id);
    return successResponse({ id: player.id, username: player.username, nickname: player.nickname });
  } catch (err) {
    return playerErrorResponse(err);
  }
}

export async function DELETE() {
  await destroyPlayerSession();
  return successResponse({ message: "Logged out" });
}
