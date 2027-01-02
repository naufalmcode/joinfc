import { NextRequest } from "next/server";
import { formationService } from "@/lib/container";
import { validateAdminSession } from "@/lib/auth";
import { parseSlots } from "@/lib/custom-formation";
import { asText, errorResponse, playerErrorResponse, readJson, successResponse } from "@/lib/api-utils";

export async function GET() {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const formations = await formationService.getAll();
  return successResponse(formations.map((f) => ({ id: f.id, name: f.name, gameType: f.gameType, slots: parseSlots(f.slots) })));
}

export async function POST(request: NextRequest) {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const body = await readJson(request);
  try {
    const made = await formationService.save({ name: asText(body.name), gameType: asText(body.gameType), slots: body.slots });
    return successResponse({ id: made.id, name: made.name }, 201);
  } catch (err) {
    return playerErrorResponse(err);
  }
}
