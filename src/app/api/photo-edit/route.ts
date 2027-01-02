import { NextRequest } from "next/server";
import { validateAdminSession } from "@/lib/auth";
import { successResponse, errorResponse, readJson } from "@/lib/api-utils";
import { PROMPT_MAX } from "@/lib/ai-photo";
import { aiKeys, runImageModel } from "@/lib/cloudflare-ai";

// Changes a photo the way the admin writes it, with an open model (FLUX.2
// klein 4B). The small copy of the photo is passed on and not stored here.
const MODEL = "@cf/black-forest-labs/flux-2-klein-4b";
const IMAGE = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/;
const side = (n: unknown) => Math.min(1024, Math.max(256, Math.round(Number(n)) || 1024));

export async function POST(request: NextRequest) {
  if (!(await validateAdminSession())) return errorResponse("Unauthorized", 401);
  const { prompt, image, width, height } = await readJson(request);
  const text = typeof prompt === "string" ? prompt.trim().slice(0, PROMPT_MAX) : "";
  if (!text) return errorResponse("aiPromptEmpty");
  const photo = typeof image === "string" && image.length < 2_000_000 ? IMAGE.exec(image) : null;
  if (!photo) return errorResponse("aiFailed");
  const keys = aiKeys();
  if (!keys) return errorResponse("aiNotSetUp", 503);

  const form = new FormData();
  form.append("prompt", text);
  form.append("width", String(side(width)));
  form.append("height", String(side(height)));
  form.append("input_image_0", new Blob([Buffer.from(photo[2], "base64")], { type: `image/${photo[1]}` }), `photo.${photo[1]}`);
  const result = await runImageModel(keys, MODEL, form);
  return "error" in result ? errorResponse(result.error, 502) : successResponse(result);
}
