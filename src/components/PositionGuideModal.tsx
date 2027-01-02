"use client";

import { useEffect } from "react";
import PositionGuide from "@/components/PositionGuide";
import { useI18n } from "@/lib/i18n";
import type { MatchPosition } from "@/lib/team-split";

export default function PositionGuideModal({ positions, positionId, gameType, strategy, onClose }: {
  positions: MatchPosition[];
  positionId: string;
  gameType: string | null;
  strategy: string | null;
  onClose: () => void;
}) {
  const { t } = useI18n();

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-black/70" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="position-guide-title" className="bg-gray-800 border border-gray-700 rounded-xl p-4 max-w-md w-[calc(100%-2rem)] mx-auto my-4 text-white">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 id="position-guide-title" className="text-lg font-bold">{t("positionGuide")}: {positions.find((p) => p.id === positionId)?.name}</h2>
          <button type="button" autoFocus onClick={onClose} aria-label={t("guideClose")} className="w-9 h-9 shrink-0 rounded-lg bg-gray-700 hover:bg-gray-600">✕</button>
        </div>
        <PositionGuide positions={positions} positionId={positionId} gameType={gameType} strategy={strategy} />
      </div>
    </div>
  );
}
