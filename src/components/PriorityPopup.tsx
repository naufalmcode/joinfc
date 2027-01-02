"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { MatchPosition } from "@/lib/team-split";
import { fillRest, pickPosition, positionLongName, rankingComplete, type RankMode } from "@/lib/position-ranking";

/**
 * Tap the favourite first, then the next. Chosen positions move up into a
 * numbered list; what is left stays below.
 */
export default function PriorityPopup({ title, positions, goalkeeperId, mode, value, onSave, onClose, onGuide }: {
  title: string;
  /** Include the goalkeeper only when it may be chosen here. */
  positions: MatchPosition[];
  goalkeeperId?: string;
  mode: RankMode;
  value: string[];
  /** Resolves to false when saving failed, which keeps the popup open. */
  onSave: (list: string[]) => void | Promise<boolean>;
  onClose: () => void;
  onGuide?: (positionId: string) => void;
}) {
  const { t, locale } = useI18n();
  const [list, setList] = useState(() => value.filter((id) => positions.some((p) => p.id === id)));
  const [busy, setBusy] = useState(false);
  const outfield = positions.filter((p) => p.id !== goalkeeperId).map((p) => p.id);
  const pick = (id: string) => setList((cur) => pickPosition(cur, id, { single: mode === "single", goalkeeperId }));
  const position = (id: string) => positions.find((p) => p.id === id)!;
  const longName = (p: MatchPosition) => positionLongName(p.role, locale);
  const keeperChosen = list[0] === goalkeeperId && goalkeeperId !== undefined;
  const left = positions.filter((p) => !list.includes(p.id));

  async function done() {
    setBusy(true);
    if ((await onSave(list)) !== false) onClose();
    setBusy(false);
  }

  const guide = (id: string) => onGuide && (
    <button type="button" onClick={() => onGuide(id)} aria-label={`${t("guideOpen")}: ${position(id).name}`} title={t("guideOpen")}
      className="px-3 self-stretch rounded-lg bg-gray-700 hover:bg-gray-600">👀</button>
  );

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-md max-h-[92vh] flex flex-col bg-gray-800 rounded-t-2xl sm:rounded-2xl text-left">
        <div className="p-4 pb-2">
          <h2 className="text-white font-bold text-lg">{title}</h2>
          <p className="text-gray-400 text-sm">{t(mode === "single" ? "rankHelpSingle" : mode === "rankAll" ? "rankHelpAll" : "rankHelpSome")}</p>
        </div>

        <div className="flex-1 overflow-y-auto px-4 space-y-3">
          {list.length > 0 && (
            <ol className="space-y-1.5">
              {list.map((id, i) => (
                <li key={id} className="flex items-center gap-3 rounded-lg border-2 border-green-500 bg-green-900/30 px-3 py-2">
                  <span className="w-7 h-7 shrink-0 flex items-center justify-center rounded-full bg-green-600 text-white text-sm font-bold">{i + 1}</span>
                  <span className="flex-1 min-w-0 text-white">
                    <span className="font-semibold">{position(id).name}</span>
                    <span className="text-gray-300 text-xs ml-2">{longName(position(id))}</span>
                  </span>
                  <button type="button" onClick={() => pick(id)} aria-label={`${t("delete")} ${position(id).name}`} className="w-8 h-8 shrink-0 rounded-full bg-gray-700 text-gray-200">✕</button>
                </li>
              ))}
            </ol>
          )}

          {left.length > 0 && !(keeperChosen && mode !== "single") && (
            <div className="space-y-1.5 pb-2">
              {list.length > 0 && <p className="text-gray-400 text-xs">{t(mode === "single" ? "rankOrReplace" : "rankNext")}</p>}
              {left.map((p) => (
                <div key={p.id} className="flex gap-2">
                  <button type="button" onClick={() => pick(p.id)} className="flex-1 min-w-0 flex items-center gap-3 rounded-lg border-2 border-gray-600 bg-gray-700 hover:border-gray-400 px-3 py-2.5 text-left">
                    <span className="w-12 shrink-0 font-semibold text-white">{p.name}</span>
                    <span className="text-gray-300 text-sm">{longName(p)}</span>
                  </button>
                  {guide(p.id)}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 pt-2 space-y-2 border-t border-gray-700">
          {mode === "rankAll" && !keeperChosen && list.length > 0 && list.length < outfield.length && (
            <button type="button" onClick={() => setList((cur) => fillRest(cur, outfield))} className="w-full px-4 py-2 rounded-lg bg-gray-700 text-white text-sm">
              ⚡ {t("rankFillRest")} ({outfield.length - list.length})
            </button>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-lg bg-gray-700 text-white text-sm">{t("cancel")}</button>
            <button type="button" onClick={done} disabled={busy || !rankingComplete(list, mode, outfield.length, goalkeeperId)}
              className="flex-1 px-4 py-2.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-semibold disabled:opacity-40">
              {busy ? t("loading") : t("save")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
