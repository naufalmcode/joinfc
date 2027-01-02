import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { validateAdminSession } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(_request: NextRequest, { params }: Params) {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const { id } = await params;
  await prisma.logo.deleteMany({ where: { id } });
  return successResponse({ message: "Deleted" });
}
