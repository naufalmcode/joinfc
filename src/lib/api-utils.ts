import { NextResponse } from "next/server";
import { PlayerError } from "@/lib/services/player.service";

export function successResponse<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function errorResponse(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status });
}

export function parseBody<T>(body: unknown): T {
  return body as T;
}

/** The JSON object in the request body, or {} when there is none. */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body = await request.json().catch(() => null);
  return body && typeof body === "object" ? body : {};
}

export function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function playerErrorResponse(err: unknown) {
  if (err instanceof PlayerError) return errorResponse(err.code, err.status);
  throw err;
}
