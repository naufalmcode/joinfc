"use client";

import { useI18n } from "@/lib/i18n";
import { POSTER_FONTS, type PosterFont } from "@/lib/poster-style";
import type { Outline } from "@/lib/poster-layers";
import OutlineControls from "./OutlineControls";

interface Look { font: PosterFont; bold: boolean; italic: boolean; color: string; outline: Outline }

/** Font, bold, italic, colour and outline of a writing on the poster; the size goes in between. */
export default function WritingControls({ value, onChange, children }: { value: Look; onChange: (patch: Partial<Look>) => void; children?: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <label className="block text-white text-xs">{t("posterFont")}
        <select value={value.font} onChange={(e) => onChange({ font: e.target.value as PosterFont })} className="mt-1 w-full px-3 py-2 text-sm bg-gray-700 text-white rounded-lg border border-gray-600 admin-input">
          {POSTER_FONTS.map((f) => <option key={f.id} value={f.id}>{f.id === "default" ? t("posterFontDefault") : f.name}</option>)}
        </select>
      </label>
      {children}
      <div className="flex items-center gap-2">
        {(["bold", "italic"] as const).map((style) => (
          <button key={style} type="button" aria-pressed={value[style]} aria-label={t(style === "bold" ? "layerBold" : "layerItalic")} onClick={() => onChange({ [style]: !value[style] })}
            className={`w-9 h-9 rounded-lg text-white ${style === "bold" ? "font-bold" : "italic"} ${value[style] ? "bg-green-600" : "bg-gray-600"}`}>
            {style === "bold" ? "B" : "I"}
          </button>
        ))}
        <label className="ml-2 flex items-center gap-2 text-white text-xs">{t("writingColor")}
          <input type="color" value={value.color} onChange={(e) => onChange({ color: e.target.value })} className="h-9 w-14 bg-gray-700 rounded cursor-pointer" />
        </label>
      </div>
      <OutlineControls label={t("outline")} value={value.outline} onChange={(outline) => onChange({ outline })} />
      {value.outline.width === 0 && <p className="text-white text-xs">{t("outlineNone")}</p>}
    </div>
  );
}
