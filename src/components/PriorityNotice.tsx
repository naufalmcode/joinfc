"use client";

import { useI18n } from "@/lib/i18n";

/** The one rule nobody should miss: the first choice is not guaranteed. */
export default function PriorityNotice() {
  const { t } = useI18n();
  return (
    <div className="mb-4 rounded-lg border-2 border-yellow-400 bg-yellow-900/30 p-3 text-left">
      <p className="font-bold text-yellow-300">⚠️ {t("priorityTitle")}</p>
      <ul className="mt-2 space-y-1.5 text-sm text-white">
        <li>💰 {t("priorityPaid")}</li>
        <li>➡️ {t("priorityNext")}</li>
        <li>🧩 {t("priorityRest")}</li>
      </ul>
    </div>
  );
}
