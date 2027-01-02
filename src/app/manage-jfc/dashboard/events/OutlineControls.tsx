"use client";

import { useI18n } from "@/lib/i18n";
import { MAX_OUTLINE, type Outline } from "@/lib/poster-layers";

/** Thickness and colour of a line around something on the poster. */
export default function OutlineControls({ label, value, onChange }: { label: string; value: Outline; onChange: (outline: Outline) => void }) {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-2 text-gray-300 text-xs">
      <span className="w-28 shrink-0">{label}</span>
      <input type="range" min={0} max={MAX_OUTLINE} value={value.width} aria-label={`${label}: ${t("outlineWidth")}`} className="flex-1 min-w-0"
        onChange={(e) => onChange({ ...value, width: Number(e.target.value) })} />
      <span className="w-5 text-right">{value.width}</span>
      <input type="color" value={value.color} aria-label={`${label}: ${t("outlineColor")}`} className="h-7 w-9 shrink-0 bg-gray-700 rounded cursor-pointer"
        onChange={(e) => onChange({ ...value, color: e.target.value })} />
    </div>
  );
}
