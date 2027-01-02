import { NextRequest } from "next/server";
import { prisma, jakartaNow } from "@/lib/db/prisma";
import { validateAdminSession } from "@/lib/auth";
import { LOGO_IMAGE_MAX, LOGO_NAME_MAX, LOGO_PATTERN } from "@/lib/logo-rules";
import { asText, errorResponse, readJson, successResponse } from "@/lib/api-utils";

export async function GET() {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const logos = await prisma.logo.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, kind: true } });
  // The pictures come one by one: together they can be too much for one answer
  return successResponse(logos.map((logo) => ({ ...logo, image: `/api/logos/${logo.id}/image` })));
}

export async function POST(request: NextRequest) {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const body = await readJson(request);
  const name = asText(body.name).trim().slice(0, LOGO_NAME_MAX);
  const image = asText(body.image);
  const kind = body.kind === "sponsor" ? "sponsor" : "joinfc";
  if (!name) return errorResponse("logoName");
  if (image.length > LOGO_IMAGE_MAX || !LOGO_PATTERN.test(image)) return errorResponse("logoImage");
  const made = await prisma.logo.create({ data: { name, image, kind, createdAt: jakartaNow() }, select: { id: true, name: true } });
  return successResponse(made, 201);
}
