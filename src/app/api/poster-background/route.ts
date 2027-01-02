import { NextRequest } from "next/server";
import { validateAdminSession } from "@/lib/auth";
import { successResponse, errorResponse, readJson } from "@/lib/api-utils";

// Optional poster backgrounds from an open model (FLUX.1 schnell) on Cloudflare
// Workers AI. Works only when both keys are set; only the description is sent.
const MODEL = "@cf/black-forest-labs/flux-1-schnell";
const keys = () => {
  const { CF_ACCOUNT_ID: account, CF_AI_TOKEN: token } = process.env;
  return account && token ? { account, token } : null;
};

export async function GET() {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  return successResponse({ ready: keys() !== null });
}

export async function POST(request: NextRequest) {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const { prompt } = await readJson(request);
  const text = typeof prompt === "string" ? prompt.trim().slice(0, 500) : "";
  if (!text) return errorResponse("aiPromptEmpty");
  const key = keys();
  if (!key) return errorResponse("aiNotSetUp", 503);
  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${key.account}/ai/run/${MODEL}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key.token}`, "Content-Type": "application/json" },
      // The model writes letters badly, so the poster does all the writing
      body: JSON.stringify({ prompt: `${text}. Poster background, no text, no letters, no logos.`.slice(0, 2048), steps: 6 }),
      signal: AbortSignal.timeout(50_000),
    });
    const image = (await res.json().catch(() => null))?.result?.image;
    if (!res.ok || typeof image !== "string") return errorResponse(res.status === 429 ? "aiQuota" : "aiFailed", 502);
    return successResponse({ image: `data:image/jpeg;base64,${image}` });
  } catch {
    return errorResponse("aiFailed", 502);
  }
}
