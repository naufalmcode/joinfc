"use client";

import { useEffect, useState } from "react";
import MatchRules from "@/components/MatchRules";
import PriorityNotice from "@/components/PriorityNotice";
import { useI18n } from "@/lib/i18n";

/** Shows the rules the first time this browser opens the event. */
export default function RulesPopup({ eventId }: { eventId: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const key = `jfc_rules_${eventId}`;

  useEffect(() => {
    let seen = false;
    // Storage can be blocked; then the rules simply show again
    try { seen = localStorage.getItem(key) !== null; } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage only exists in the browser
    setOpen(!seen);
  }, [key]);

  function close() {
    try { localStorage.setItem(key, "1"); } catch {}
    setOpen(false);
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="rules-title" onKeyDown={(e) => { if (e.key === "Escape") close(); }}
        className="w-full max-w-md max-h-full flex flex-col bg-gray-800 border border-gray-700 rounded-xl p-4 text-white">
        <h2 id="rules-title" className="text-lg font-bold mb-3">{t("guideTitle")}</h2>
        <div className="overflow-y-auto">
          <PriorityNotice />
          <MatchRules />
          <p className="text-xs text-gray-400 mt-3">{t("rulesAgainHint")}</p>
        </div>
        <button type="button" autoFocus onClick={close} className="mt-4 w-full py-2.5 rounded-lg bg-green-600 hover:bg-green-700 font-semibold">
          {t("rulesUnderstood")}
        </button>
      </div>
    </div>
  );
}
