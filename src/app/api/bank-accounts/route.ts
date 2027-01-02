import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { validateAdminSession } from "@/lib/auth";
import { rememberBankAccounts } from "@/lib/bank-account-store";
import { asText, errorResponse, readJson, successResponse } from "@/lib/api-utils";

export async function GET() {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  // Events made before the list existed are picked up here
  const events = await prisma.event.findMany({ orderBy: { createdAt: "desc" }, select: { bankAccount: true } });
  await rememberBankAccounts(events.map((e) => e.bankAccount));
  return successResponse(await prisma.savedBankAccount.findMany({ orderBy: [{ active: "desc" }, { bankName: "asc" }, { accountNumber: "asc" }] }));
}

export async function PUT(request: NextRequest) {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const body = await readJson(request);
  const changed = await prisma.savedBankAccount.updateMany({ where: { key: asText(body.key) }, data: { active: body.active !== false } });
  return changed.count > 0 ? successResponse({ message: "Saved" }) : errorResponse("Unknown account", 404);
}
