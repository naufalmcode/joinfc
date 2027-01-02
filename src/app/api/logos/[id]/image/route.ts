import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { validateAdminSession } from "@/lib/auth";
import { LOGO_PATTERN } from "@/lib/logo-rules";
import { errorResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

/** The picture of one saved logo. It never changes, so the browser may keep it. */
export async function GET(_request: NextRequest, { params }: Params) {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const { id } = await params;
  const logo = await prisma.logo.findUnique({ where: { id }, select: { image: true } });
  const type = logo && LOGO_PATTERN.exec(logo.image)?.[1];
  if (!type) return errorResponse("Not found", 404);
  return new Response(Buffer.from(logo.image.slice(logo.image.indexOf(",") + 1), "base64"), {
    headers: { "Content-Type": `image/${type}`, "Cache-Control": "private, max-age=86400, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
