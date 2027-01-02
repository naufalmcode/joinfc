"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { eventHelp, type EventHelpKey } from "@/lib/event-help";

/** A circled "i" next to a field that explains it in a popup. */
export default function InfoTip({ field, label }: { field: EventHelpKey; label: string }) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [purpose, how] = eventHelp[locale][field];
  const about = `${t("fieldHelp")}: ${label}`;

  return (
    <>
      {/* type="button" keeps these from submitting the form around them */}
      <button type="button" onClick={() => setOpen(true)} aria-label={about} title={about}
        className="shrink-0 w-5 h-5 rounded-full border border-blue-400 text-blue-300 bg-blue-500/10 hover:bg-blue-500 hover:text-white text-xs font-bold leading-none cursor-pointer transition">
        i
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={about}
          onClick={(e) => e.target === e.currentTarget && setOpen(false)} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
          <div className="w-full max-w-sm bg-gray-800 border border-gray-700 rounded-xl p-5 space-y-3 text-left">
            <h3 className="text-white font-bold">{label}</h3>
            <p className="text-gray-300 text-sm">{purpose}</p>
            <div>
              <p className="text-blue-300 text-xs font-semibold mb-1">{t("fieldHelpHow")}</p>
              <p className="text-gray-300 text-sm">{how}</p>
            </div>
            <div className="text-right">
              <button type="button" autoFocus onClick={() => setOpen(false)} className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm">{t("close")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
