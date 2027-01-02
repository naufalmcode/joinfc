"use client";

import { useState } from "react";
import { aiCutout, CUTOUT_SIZE } from "@/lib/ai-cutout";
import { useI18n } from "@/lib/i18n";
import { makeCutout } from "@/lib/logo-image";
import type { Cutout } from "@/lib/poster-layers";
import CutoutEditor from "./CutoutEditor";
import PhotoAi from "./PhotoAi";
import { DEFAULT_CUTOUT, type CutoutOptions } from "@/lib/remove-background";

/** Fine control over removing the background of one picture. */
export default function CutoutControls({ cut, onChange }: { cut: Cutout; onChange: (cut: Cutout) => void }) {
  const { t } = useI18n();
  const { options } = cut;
  const redo = (patch: Partial<CutoutOptions>) => onChange({ ...makeCutout(cut.source, { ...options, ...patch }, cut.hand), original: cut.original });
  const [editing, setEditing] = useState(false);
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
    <div className="space-y-2">
    <PhotoAi source={cut.source} cutout onResult={(result, cleared) => onChange({ ...makeCutout(result, cleared ? { ...DEFAULT_CUTOUT, auto: false } : options), original })} />
    <button type="button" onClick={() => setEditing(true)} className="rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-2 text-white text-xs">🪄 {t("handTitle")}</button>
    {editing && <CutoutEditor cut={cut} onClose={() => setEditing(false)} onDone={(hand) => { setEditing(false); onChange({ ...makeCutout(cut.source, options, hand), original: cut.original }); }} />}
    <details className="text-white text-xs">
      <summary className="cursor-pointer text-blue-400">{t("cutoutTitle")}</summary>
      <div className="space-y-2 mt-2">
        <div className="rounded-lg bg-gray-700 p-2 space-y-2">
          <p>✨ {t("aiCutout")}</p>
          <button type="button" disabled={busy} onClick={runAi} className="px-2 py-1 rounded bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50">
            {busy ? t("aiWorking") : `${t("aiPeople")} (±${CUTOUT_SIZE})`}
          </button>
          {failed && <p role="alert" className="text-red-400">{t("aiCutoutFailed")}</p>}
          <p className="text-white">{t("aiCutoutHint")}</p>
        </div>
        {check(t("cutoutAuto"), "auto")}
        {check(t("cutoutEverywhere"), "everywhere")}
        {slider(t("cutoutTolerance"), "tolerance", 8, 160)}
        {slider(t("cutoutTrim"), "trim", 0, 6)}
        <button type="button" onClick={() => onChange(makeCutout(original, DEFAULT_CUTOUT))} className="h-10 px-3 rounded-lg bg-gray-600 hover:bg-gray-500 text-sm">{t("cutoutReset")}</button>
      </div>
    </details>
    </div>
  );
}
