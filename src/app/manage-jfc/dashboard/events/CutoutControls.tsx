"use client";

import { useI18n } from "@/lib/i18n";
import { makeCutout } from "@/lib/logo-image";
import type { Cutout } from "@/lib/poster-layers";
import { DEFAULT_CUTOUT, type CutoutOptions } from "@/lib/remove-background";

/** Fine control over removing the background of one picture. */
export default function CutoutControls({ cut, onChange }: { cut: Cutout; onChange: (cut: Cutout) => void }) {
  const { t } = useI18n();
  const { options } = cut;
  const redo = (patch: Partial<CutoutOptions>) => onChange(makeCutout(cut.source, { ...options, ...patch }));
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
          <button type="button" onClick={() => redo(DEFAULT_CUTOUT)} className="text-blue-400 underline">{t("cutoutReset")}</button>
        </div>
      </div>
    </details>
  );
}
