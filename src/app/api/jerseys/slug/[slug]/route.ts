import { NextRequest } from "next/server";
import { jerseyService } from "@/lib/container";
import { getViewer } from "@/lib/player-auth";
import { toPlayerJersey } from "@/lib/jersey-view";
import { successResponse, errorResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ slug: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const viewer = await getViewer();
  if (!viewer) return errorResponse("Unauthorized", 401);
  const { slug } = await params;
  const launch = await jerseyService.getBySlug(slug);
  if (!launch) return errorResponse("Jersey launch not found", 404);
  if (!viewer.isAdmin && !launch.isVisible) return errorResponse("Jersey launch not found", 404);
  return successResponse(viewer.isAdmin ? launch : toPlayerJersey(launch));
}
