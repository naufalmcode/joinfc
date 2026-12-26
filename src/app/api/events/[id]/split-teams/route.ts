import { NextRequest } from "next/server";
import { eventService } from "@/lib/container";
import { validateAdminSession } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

// Assigns positions and (re)shuffles teams for a match-mode event
export async function POST(_request: NextRequest, { params }: Params) {
  const isAdmin = await validateAdminSession();
  if (!isAdmin) return errorResponse("Unauthorized", 401);

  const { id } = await params;
  try {
    const result = await eventService.splitTeams(id);
    return successResponse(result);
  } catch (err: unknown) {
    return errorResponse(err instanceof Error ? err.message : "Team split failed");
  }
}
