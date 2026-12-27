import { NextRequest } from "next/server";
import { playerService } from "@/lib/container";
import { getCurrentPlayer } from "@/lib/player-auth";
import { successResponse } from "@/lib/api-utils";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const player = await getCurrentPlayer();
  return successResponse(
    await playerService.isAvailable({
      username: params.get("username") ?? undefined,
      nickname: params.get("nickname") ?? undefined,
      exceptId: player?.id,
    })
  );
}
