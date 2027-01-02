import { NextRequest } from "next/server";
import { formationService } from "@/lib/container";
import { validateAdminSession } from "@/lib/auth";
import { asText, errorResponse, playerErrorResponse, readJson, successResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: Params) {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const { id } = await params;
  const body = await readJson(request);
  try {
    const saved = await formationService.save({ name: asText(body.name), gameType: asText(body.gameType), slots: body.slots }, id);
    return successResponse({ id: saved.id, name: saved.name });
  } catch (err) {
    return playerErrorResponse(err);
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const { id } = await params;
  try {
    await formationService.delete(id);
    return successResponse({ message: "Deleted" });
  } catch (err) {
    return playerErrorResponse(err);
  }
}
