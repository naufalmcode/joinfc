import { NextRequest } from "next/server";
import { eventService } from "@/lib/container";
import { validateAdminSession } from "@/lib/auth";
import { successResponse, errorResponse, readJson } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

// Takes the teams and positions away again, as before the split
export async function DELETE(_request: NextRequest, { params }: Params) {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const { id } = await params;
  try {
    await eventService.resetTeams(id);
    return successResponse({ message: "Teams removed" });
  } catch (err: unknown) {
    return errorResponse(err instanceof Error ? err.message : "Could not remove the teams");
  }
}

// Assigns positions and (re)shuffles teams for a match-mode event
export async function POST(request: NextRequest, { params }: Params) {
  const isAdmin = await validateAdminSession();
  if (!isAdmin) return errorResponse("Unauthorized", 401);

  const { id } = await params;
  const { order, captains } = await readJson(request);
  try {
    const result = await eventService.splitTeams(id, order === "random" || order === "ordered" ? order : undefined, Array.isArray(captains) ? captains.map((c) => (typeof c === "string" ? c : "")) : captains === "draw" ? "draw" : "none");
    return successResponse(result);
  } catch (err: unknown) {
    return errorResponse(err instanceof Error ? err.message : "Team split failed");
  }
}
