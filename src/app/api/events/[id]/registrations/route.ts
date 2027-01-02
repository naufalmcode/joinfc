import { NextRequest } from "next/server";
import { eventService } from "@/lib/container";
import { validateAdminSession } from "@/lib/auth";
import { asText, errorResponse, playerErrorResponse, readJson, successResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

/** An admin adds someone without an account, such as a friend of a player. */
export async function POST(request: NextRequest, { params }: Params) {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const { id } = await params;
  const body = await readJson(request);
  try {
    const registration = await eventService.addGuest(id, { name: asText(body.name), position: asText(body.position), paid: body.paid === true });
    return successResponse(registration, 201);
  } catch (err) {
    return playerErrorResponse(err);
  }
}
