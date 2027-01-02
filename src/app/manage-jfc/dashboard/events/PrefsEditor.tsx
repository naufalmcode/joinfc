"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { MatchPosition } from "@/lib/team-split";
import type { RankMode } from "@/lib/position-ranking";
import PriorityPopup from "@/components/PriorityPopup";

/** Someone's choices, with a button on the left that opens them in a popup. */
export default function PrefsEditor({ name, positions, goalkeeperId, mode, prefs, onSave }: {
  name: string;
  positions: MatchPosition[];
  goalkeeperId?: string;
  mode: RankMode;
  prefs: string[];
  onSave: (prefs: string[]) => Promise<boolean>;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const short = (id: string) => positions.find((p) => p.id === id)?.name ?? "-";

  return (
    <div className="min-w-[220px] flex items-center gap-4">
      <button type="button" onClick={() => setOpen(true)} className="shrink-0 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium">✏️ {t("prefsEdit")}</button>
      <p>{prefs.map((id, n) => (prefs.length > 1 ? `${n + 1}. ` : "") + short(id)).join(", ") || "-"}</p>
      {open && <PriorityPopup title={`${t("positionPriority")}: ${name}`} positions={positions} goalkeeperId={goalkeeperId} mode={mode} value={prefs} onSave={onSave} onClose={() => setOpen(false)} />}
    </div>
  );
}
