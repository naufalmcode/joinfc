"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { loadImage } from "@/lib/read-image";

const ic = "w-full px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input";
// Descriptions the model understands best are in English
const IDEAS = [
  ["aiIdeaStadium", "football stadium at night, bright floodlights, dramatic sky"],
  ["aiIdeaPitch", "close up of a football on green grass, golden evening light, shallow depth of field"],
  ["aiIdeaFutsal", "indoor futsal court, dramatic lighting, cinematic"],
  ["aiIdeaAbstract", "abstract sporty background, dark blue and green, dynamic diagonal light streaks"],
] as const;

/** An optional background made by AI, added to the poster's photos. */
export default function PosterAi({ onImage }: { onImage: (image: HTMLImageElement) => void }) {
  const { t } = useI18n();
  const [ready, setReady] = useState<boolean | null>(null);
  const [prompt, setPrompt] = useState<string>(IDEAS[0][1]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/poster-background").then((r) => r.json()).then((d) => setReady(Boolean(d.data?.ready))).catch(() => {});
  }, []);

  async function generate() {
    setBusy(true);
    setError("");
    const data = await fetch("/api/poster-background", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) })
      .then((r) => r.json()).catch(() => null);
    const image = data?.success ? await loadImage(data.data.image) : null;
    if (image) onImage(image);
    else setError(data?.error === "aiQuota" ? t("aiQuota") : t("aiFailed"));
    setBusy(false);
  }

  return (
    <details className="text-gray-300 text-sm">
      <summary className="cursor-pointer text-blue-400">✨ {t("aiBackground")}</summary>
      {ready === false && <p className="mt-2 text-gray-400 text-xs">{t("aiSetUpHint")}</p>}
      {ready && (
        <div className="mt-2 space-y-2">
          <select value={prompt} onChange={(e) => setPrompt(e.target.value)} className={ic} aria-label={t("aiIdea")}>
            {IDEAS.map(([key, text]) => <option key={key} value={text}>{t(key)}</option>)}
            {!IDEAS.some(([, text]) => text === prompt) && <option value={prompt}>{t("aiIdeaOwn")}</option>}
          </select>
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={2} maxLength={500} className={ic} aria-label={t("aiPrompt")} />
          <button type="button" onClick={generate} disabled={busy || !prompt.trim()} className="px-3 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50">
            {t(busy ? "aiWorking" : "aiGenerate")}
          </button>
          {error && <p role="alert" className="text-red-400 text-xs">{error}</p>}
          <p className="text-gray-400 text-xs">{t("aiBackgroundHint")}</p>
        </div>
      )}
    </details>
  );
}
