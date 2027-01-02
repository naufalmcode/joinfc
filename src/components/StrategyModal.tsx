"use client";

import { useEffect } from "react";
import StrategyGuide from "@/components/StrategyGuide";
import StrategySelect from "@/components/StrategySelect";
import { useI18n } from "@/lib/i18n";
import type { MatchPosition } from "@/lib/team-split";

/** Watch the strategies of a formation and switch between them. */
export default function StrategyModal({ title, gameType, positions, strategy, onChange, onClose }: {
  title: string; gameType: string | null; positions: MatchPosition[]; strategy: string;
  onChange: (strategy: string) => void; onClose: () => void;
}) {
  const { t } = useI18n();
  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 overflow-y-auto" role="dialog" aria-modal="true" aria-label={`${t("strategyLabel")} ${title}`}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-md mx-auto my-4 bg-gray-800 border border-gray-700 rounded-xl p-4 text-white">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h3 className="font-bold break-words min-w-0">{title}</h3>
          <button type="button" autoFocus onClick={onClose} className="shrink-0 px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-sm">{t("close")}</button>
        </div>
        <StrategySelect value={strategy} gameType={gameType} positions={positions} onChange={onChange}
          className="w-full mb-4 px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input" />
        <StrategyGuide gameType={gameType} positions={positions} strategy={strategy} heading={false} tools />
      </div>
    </div>
  );
}
