import { NextRequest } from "next/server";
import { playerService } from "@/lib/container";
import { validateAdminSession } from "@/lib/auth";
import { createPlayerSession } from "@/lib/player-auth";
import { ageFromBirth } from "@/lib/player-rules";
import { asText, errorResponse, playerErrorResponse, readJson, successResponse } from "@/lib/api-utils";

export async function GET() {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const players = await playerService.list();
  return successResponse(
    players.map((p) => ({
      id: p.id,
      username: p.username,
      nickname: p.nickname,
      birthMonth: p.birthMonth,
      birthYear: p.birthYear,
      age: ageFromBirth(p.birthMonth, p.birthYear),
      createdAt: p.createdAt,
    }))
  );
}

export async function POST(request: NextRequest) {
  const body = await readJson(request);
  try {
    const player = await playerService.register({
      username: asText(body.username),
      nickname: asText(body.nickname),
      birthMonth: typeof body.birthMonth === "number" ? body.birthMonth : NaN,
      birthYear: typeof body.birthYear === "number" ? body.birthYear : NaN,
    });
    await createPlayerSession(player.id);
    return successResponse({ id: player.id, username: player.username, nickname: player.nickname }, 201);
  } catch (err) {
    return playerErrorResponse(err);
  }
}
