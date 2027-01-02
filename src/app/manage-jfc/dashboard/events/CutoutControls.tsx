"use client";

import { useState } from "react";
import { aiCutout, CUTOUT_SIZE } from "@/lib/ai-cutout";
import { useI18n } from "@/lib/i18n";
import { makeCutout } from "@/lib/logo-image";
import type { Cutout } from "@/lib/poster-layers";
import { DEFAULT_CUTOUT, type CutoutOptions } from "@/lib/remove-background";

/** Fine control over removing the background of one picture. */
export default function CutoutControls({ cut, onChange }: { cut: Cutout; onChange: (cut: Cutout) => void }) {
  const { t } = useI18n();
  const { options } = cut;
  const redo = (patch: Partial<CutoutOptions>) => onChange({ ...makeCutout(cut.source, { ...options, ...patch }), original: cut.original });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const original = cut.original ?? cut.source;

  async function runAi() {
    setBusy(true);
    setFailed(false);
    try {
      const result = await aiCutout(original);
      onChange({ ...makeCutout(result, { ...DEFAULT_CUTOUT, auto: false }), original });
    } catch (err) {
      console.error(err);
      setFailed(true);
    }
    setBusy(false);
  }
  const slider = (label: string, key: "tolerance" | "trim", min: number, max: number) => (
    <label className="flex items-center gap-2">
      <span className="w-28 shrink-0">{label}</span>
      <input type="range" min={min} max={max} value={options[key]} className="flex-1 min-w-0" onChange={(e) => redo({ [key]: Number(e.target.value) })} />
      <span className="w-7 text-right">{options[key]}</span>
    </label>
  );
  const check = (label: string, key: "auto" | "everywhere") => (
    <label className="flex items-center gap-2 cursor-pointer">
      <input type="checkbox" checked={options[key]} onChange={(e) => redo({ [key]: e.target.checked })} />
      {label}
    </label>
  );

  return (
    <details className="text-gray-300 text-xs">
      <summary className="cursor-pointer text-blue-400">{t("cutoutTitle")}</summary>
      <div className="space-y-2 mt-2">
        <div className="rounded-lg bg-gray-700 p-2 space-y-2">
          <p>✨ {t("aiCutout")}</p>
          <button type="button" disabled={busy} onClick={runAi} className="px-2 py-1 rounded bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50">
            {busy ? t("aiWorking") : `${t("aiPeople")} (±${CUTOUT_SIZE})`}
          </button>
          {failed && <p role="alert" className="text-red-400">{t("aiCutoutFailed")}</p>}
          <p className="text-gray-400">{t("aiCutoutHint")}</p>
        </div>
        {check(t("cutoutAuto"), "auto")}
        {check(t("cutoutEverywhere"), "everywhere")}
        {slider(t("cutoutTolerance"), "tolerance", 8, 160)}
        {slider(t("cutoutTrim"), "trim", 0, 6)}
        <p className="text-gray-400">{t("cutoutTapHint")}</p>
        <button type="button" className="block mx-auto cursor-crosshair rounded bg-[repeating-conic-gradient(#6b7280_0_25%,#9ca3af_0_50%)] bg-[length:16px_16px]"
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            redo({ picks: [...options.picks, { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height }] });
          }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- made in the browser */}
          <img src={cut.image.toDataURL("image/png")} alt={t("cutoutTitle")} className="block max-w-full max-h-64" />
        </button>
        <div className="flex gap-3">
          {options.picks.length > 0 && <button type="button" onClick={() => redo({ picks: options.picks.slice(0, -1) })} className="text-blue-400 underline">{t("cutoutUndo")}</button>}
          <button type="button" onClick={() => onChange(makeCutout(original, DEFAULT_CUTOUT))} className="text-blue-400 underline">{t("cutoutReset")}</button>
        </div>
      </div>
    </details>
  );
}
