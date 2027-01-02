"use client";

import { useMemo, useState } from "react";
import { cutWithMask, editSize, keyColour, PHOTO_PROMPTS, PROMPT_MAX, type PhotoWish } from "@/lib/ai-photo";
import { copyText } from "@/lib/copy-text";
import { useI18n } from "@/lib/i18n";
import { toCanvas } from "@/lib/logo-image";
import type { Picture } from "@/lib/poster-layers";
import { loadImage } from "@/lib/read-image";

const ic = "w-full px-3 py-2 text-sm bg-gray-700 text-white rounded-lg border border-gray-600 admin-input";
const WISH_KEYS = { cutout: "wishCutout", stadium: "wishStadium", bright: "wishBright", cinematic: "wishCinematic", tidy: "wishTidy", own: "wishOwn" } as const;
type Wish = PhotoWish | "own";

function canvasOf(width: number, height: number, image: CanvasImageSource, background?: string) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, width, height); }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, width, height);
  return { canvas, ctx };
}

/**
 * Changes one picture the way the admin writes it. With `cutout` it starts with
 * a wish that only takes the background away; then `onResult` gets true.
 */
export default function PhotoAi({ source, cutout = false, onResult }: { source: Picture; cutout?: boolean; onResult: (result: HTMLCanvasElement, cut: boolean) => void | Promise<void> }) {
  const { t } = useI18n();
  const wishes: Wish[] = [...(cutout ? ["cutout" as const] : []), "own", "stadium", "bright", "cinematic", "tidy"];
  const [ready, setReady] = useState<boolean | null>(null);
  const [wish, setWish] = useState<Wish>(wishes[0]);
  /** The admin's own words; null while the ready-made ones are unchanged. */
  const [written, setWritten] = useState<string | null>(null);
  const [state, setState] = useState<"" | "busy" | "copied">("");
  const [error, setError] = useState("");
  const key = useMemo(() => {
    const small = toCanvas(source, 120);
    return keyColour(small.getContext("2d")!.getImageData(0, 0, small.width, small.height).data);
  }, [source]);
  const prompt = written ?? (wish === "own" ? "" : PHOTO_PROMPTS[wish](`${key.name} (${key.hex})`));

  async function run() {
    setState("busy");
    setError("");
    const { width, height } = source;
    const { input, output } = editSize(width, height);
    const small = canvasOf(input[0], input[1], source, "#ffffff").canvas;
    const data = await fetch("/api/photo-edit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, image: small.toDataURL("image/png"), width: output[0], height: output[1] }),
    }).then((r) => r.json()).catch(() => null);
    const image = data?.success ? await loadImage(data.data.image) : null;
    if (!image) setError(t(data?.error === "aiQuota" ? "aiQuota" : "aiPhotoFailed"));
    else if (wish !== "cutout") {
      const long = Math.max(image.width, image.height);
      const scale = long / Math.max(width, height);
      await onResult(canvasOf(Math.round(width * scale), Math.round(height * scale), image).canvas, false);
    } else {
      const own = canvasOf(width, height, source);
      const pixels = own.ctx.getImageData(0, 0, width, height);
      const painted = canvasOf(width, height, image).ctx.getImageData(0, 0, width, height);
      const cut = cutWithMask(pixels.data, painted.data, width, height, key.rgb);
      if (cut) {
        own.ctx.putImageData(new ImageData(cut, width, height), 0, 0);
        await onResult(own.canvas, true);
      } else setError(t("aiMaskFailed"));
    }
    setState("");
  }

  return (
    <details className="text-white text-xs" onToggle={(e) => {
      if (e.currentTarget.open && ready === null) fetch("/api/poster-background").then((r) => r.json()).then((d) => setReady(Boolean(d.data?.ready))).catch(() => {});
    }}>
      <summary className="inline-block cursor-pointer rounded-lg bg-purple-600 hover:bg-purple-700 px-3 py-2">✨ {t("aiPhoto")}</summary>
      <div className="mt-2 space-y-2 rounded-lg border border-gray-600 p-2">
        <label className="block">{t("aiWish")}
          <select value={wish} onChange={(e) => { setWish(e.target.value as Wish); setWritten(null); }} className={`${ic} mt-1`}>
            {wishes.map((w) => <option key={w} value={w}>{t(WISH_KEYS[w])}</option>)}
          </select>
        </label>
        <label className="block">{t("aiWishText")}
          <textarea value={prompt} onChange={(e) => setWritten(e.target.value)} rows={5} maxLength={PROMPT_MAX} placeholder={t("aiWishExample")} className={`${ic} mt-1`} />
        </label>
        {wish === "cutout" && <p>{t("aiCutoutSafe")}</p>}
        <div className="flex flex-wrap gap-2">
          {ready && (
            <button type="button" onClick={run} disabled={state === "busy" || !prompt.trim()} className="h-10 px-3 rounded-lg bg-purple-600 hover:bg-purple-700 text-sm disabled:opacity-50">
              {t(state === "busy" ? "aiWorking" : "aiPhotoRun")}
            </button>
          )}
          <button type="button" disabled={!prompt.trim()} className="h-10 px-3 rounded-lg bg-gray-600 hover:bg-gray-500 text-sm disabled:opacity-50"
            onClick={async () => {
              if (!(await copyText(prompt))) return setError(t("aiCopyFailed"));
              setState("copied");
              setTimeout(() => setState((s) => (s === "copied" ? "" : s)), 2000);
            }}>
            {state === "copied" ? t("copied") : t("aiCopyPrompt")}
          </button>
        </div>
        {error && <p role="alert" className="text-red-400">{error}</p>}
        <p>{t(ready === false ? "aiPhotoSetUp" : "aiPhotoHint")}</p>
      </div>
    </details>
  );
}
