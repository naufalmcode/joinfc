import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { validateAdminSession } from "@/lib/auth";
import { LOGO_NAME_MAX } from "@/lib/logo-rules";
import { asText, errorResponse, readJson, successResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

/** Changes the name; the picture stays. */
export async function PATCH(request: NextRequest, { params }: Params) {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const { id } = await params;
  const name = asText((await readJson(request)).name).trim().slice(0, LOGO_NAME_MAX);
  if (!name) return errorResponse("logoName");
  const { count } = await prisma.logo.updateMany({ where: { id }, data: { name } });
  return count ? successResponse({ id, name }) : errorResponse("Not found", 404);
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const { id } = await params;
  await prisma.logo.deleteMany({ where: { id } });
  return successResponse({ message: "Deleted" });
}
