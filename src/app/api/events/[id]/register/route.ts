import { NextRequest } from "next/server";
import { eventService } from "@/lib/container";
import { successResponse, errorResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();

  if (!body.name) {
    return errorResponse("Name is required");
  }

  // Phone is optional, but must be valid when provided
  if (body.phone && (typeof body.phone !== "string" || !/^\+?[0-9]{8,15}$/.test(body.phone))) {
    return errorResponse("Phone must be 8-15 digits, optionally starting with +");
  }

  try {
    const result = await eventService.register(id, {
      name: body.name,
      phone: body.phone || "",
      position: body.position || "player",
      positionPrefs: Array.isArray(body.positionPrefs) ? body.positionPrefs : undefined,
    });
    return successResponse(result, 201);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Registration failed";
    return errorResponse(message);
  }
}
