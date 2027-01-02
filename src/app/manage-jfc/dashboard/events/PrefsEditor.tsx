"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { MatchPosition } from "@/lib/team-split";

/** Shows someone's choices; the admin taps positions in order to change them. */
export default function PrefsEditor({ positions, goalkeeperId, prefs, onSave }: {
  positions: MatchPosition[];
  goalkeeperId?: string;
  prefs: string[];
  onSave: (prefs: string[]) => Promise<boolean>;
}) {
  const { t } = useI18n();
  const [picked, setPicked] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const name = (id: string) => positions.find((p) => p.id === id)?.name ?? "-";

  // The goalkeeper stands alone: picking it, or leaving it, starts over
  function toggle(id: string) {
    setPicked((cur) => {
      const list = cur ?? [];
      if (list.includes(id)) return list.filter((x) => x !== id);
      return id === goalkeeperId ? [id] : [...list.filter((x) => x !== goalkeeperId), id];
    });
  }

  if (!picked) {
    return (
      <>
        {prefs.map((id, n) => (prefs.length > 1 ? `${n + 1}. ` : "") + name(id)).join(", ") || "-"}{" "}
        <button type="button" onClick={() => setPicked(prefs.filter((id) => positions.some((p) => p.id === id)))}
          className="text-blue-400 underline hover:text-blue-300">{t("prefsEdit")}</button>
      </>
    );
  }

  return (
    <div className="space-y-1.5 min-w-[180px]">
      <p className="text-gray-400">{t("prefsHint")}</p>
      <div className="flex flex-wrap gap-1">
        {positions.map((p) => {
          const rank = picked.indexOf(p.id);
          return (
            <button key={p.id} type="button" onClick={() => toggle(p.id)} aria-pressed={rank >= 0}
              className={`px-2 py-1 rounded text-white ${rank >= 0 ? "bg-blue-700" : "bg-gray-600 hover:bg-gray-500"}`}>
              {rank >= 0 ? `${rank + 1}. ` : ""}{p.name}
            </button>
          );
        })}
      </div>
      <div className="flex gap-1">
        <button type="button" disabled={busy || picked.length === 0} className="px-2 py-1 rounded admin-btn-primary disabled:opacity-50"
          onClick={async () => {
            setBusy(true);
            if (await onSave(picked)) setPicked(null);
            setBusy(false);
          }}>{t("save")}</button>
        <button type="button" onClick={() => setPicked(null)} className="px-2 py-1 rounded bg-gray-700 text-white">{t("cancel")}</button>
      </div>
    </div>
  );
}
