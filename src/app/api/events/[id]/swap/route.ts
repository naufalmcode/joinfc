import { NextRequest } from "next/server";
import { eventService } from "@/lib/container";
import { validateAdminSession } from "@/lib/auth";
import { successResponse, errorResponse, playerErrorResponse, readJson } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

/** Swaps two players (`withId`), or moves one to an empty place. */
export async function POST(request: NextRequest, { params }: Params) {
  const isAdmin = await validateAdminSession();
  if (!isAdmin) return errorResponse("Unauthorized", 401);

  const { id } = await params;
  const body = await readJson(request);
  try {
    await eventService.movePlayer(id, {
      id: String(body.id ?? ""),
      withId: body.withId ? String(body.withId) : undefined,
      teamNumber: Number(body.teamNumber),
      positionId: String(body.positionId ?? ""),
    });
    return successResponse({ message: "Moved" });
  } catch (err) {
    return playerErrorResponse(err);
  }
}
