import { NextRequest } from "next/server";
import { playerService } from "@/lib/container";
import { validateAdminSession } from "@/lib/auth";
import { asText, errorResponse, playerErrorResponse, readJson, successResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const { id } = await params;
  const body = await readJson(request);
  try {
    const player = await playerService.rename(id, asText(body.nickname));
    return successResponse({ id: player.id, username: player.username, nickname: player.nickname });
  } catch (err) {
    return playerErrorResponse(err);
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const { id } = await params;
  try {
    await playerService.remove(id);
    return successResponse({ message: "Deleted" });
  } catch (err) {
    return playerErrorResponse(err);
  }
}
