import { NextRequest } from "next/server";
import { validateAdminSession } from "@/lib/auth";
import { successResponse, errorResponse, readJson } from "@/lib/api-utils";
import { aiKeys, runImageModel } from "@/lib/cloudflare-ai";

// Optional poster backgrounds from an open model (FLUX.1 schnell); only the
// description is sent.
const MODEL = "@cf/black-forest-labs/flux-1-schnell";

export async function GET() {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  return successResponse({ ready: aiKeys() !== null });
}

export async function POST(request: NextRequest) {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const { prompt } = await readJson(request);
  const text = typeof prompt === "string" ? prompt.trim().slice(0, 500) : "";
  if (!text) return errorResponse("aiPromptEmpty");
  const keys = aiKeys();
  if (!keys) return errorResponse("aiNotSetUp", 503);
  // The model writes letters badly, so the poster does all the writing
  const result = await runImageModel(keys, MODEL, { prompt: `${text}. Poster background, no text, no letters, no logos.`.slice(0, 2048), steps: 6 });
  return "error" in result ? errorResponse(result.error, 502) : successResponse(result);
}
