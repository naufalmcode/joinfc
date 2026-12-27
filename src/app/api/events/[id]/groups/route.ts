import { NextRequest } from "next/server";
import { eventService } from "@/lib/container";
import { validateAdminSession } from "@/lib/auth";
import { errorResponse, playerErrorResponse, readJson, successResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

function isGroupList(value: unknown): value is string[][] {
  return Array.isArray(value) && value.every((g) => Array.isArray(g) && g.every((id) => typeof id === "string"));
}

// Replaces the groups of players who want to be on the same team
export async function PUT(request: NextRequest, { params }: Params) {
  const isAdmin = await validateAdminSession();
  if (!isAdmin) return errorResponse("Unauthorized", 401);

  const { id } = await params;
  const { groups } = await readJson(request);
  if (!isGroupList(groups)) return errorResponse("groupUnknown");
  try {
    await eventService.saveGroups(id, groups);
    return successResponse({ groups: groups.length });
  } catch (err) {
    return playerErrorResponse(err);
  }
}
