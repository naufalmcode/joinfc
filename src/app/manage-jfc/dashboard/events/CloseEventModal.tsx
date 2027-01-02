"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { foeName } from "@/lib/event-type";
import { parseResult, sideNames } from "@/lib/match-result";
import { parseTeamInfo } from "@/lib/team-info";
import type { EventItem } from "./types";

const digits = (text: string) => text.replace(/\D/g, "").slice(0, 2);
const ic = "px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input";

/** Closes an event, or changes the result of a closed one. Only the score is required. */
export default function CloseEventModal({ ev, onClose, onSaved }: { ev: EventItem; onClose: () => void; onSaved: () => void }) {
  const { t } = useI18n();
  const saved = parseResult(ev.result);
  const [home, setHome] = useState(String(saved?.home ?? ""));
  const [away, setAway] = useState(String(saved?.away ?? ""));
  const [scorers, setScorers] = useState(() =>
    saved?.scorers.length ? saved.scorers.map((s) => ({ name: s.name, goals: String(s.goals ?? "") })) : [{ name: "", goals: "" }]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const [left, right] = sideNames(foeName(ev.eventType, ev.opponent, t("opponentUnknown")), parseTeamInfo(ev.teamInfo, 2), t("teamLabel"));
  const toNumber = (text: string) => (text === "" ? null : Number(text));
  const change = (index: number, patch: { name?: string; goals?: string }) =>
    setScorers((list) => list.map((s, i) => (i === index ? { ...s, ...patch } : s)));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFailed(false);
    const result = { home: toNumber(home), away: toNumber(away), scorers: scorers.map((s) => ({ name: s.name, goals: toNumber(s.goals) })) };
    const res = await fetch(`/api/events/${ev.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "closed", result }),
    }).catch(() => null);
    if (res?.ok) return onSaved();
    setFailed(true);
    setBusy(false);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 overflow-y-auto p-4" role="dialog" aria-modal="true" aria-label={t("closeTitle")}>
      <form onSubmit={save} className="max-w-md mx-auto mt-10 bg-gray-800 rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-white font-bold text-lg">{t("closeTitle")}</h2>
          <p className="text-white text-sm">{ev.title}</p>
          <p className="text-white text-xs mt-1"><span className="text-red-400 font-bold">*</span> {t("requiredMark")}</p>
        </div>
        <div className="flex items-end gap-3">
          <label className="text-white text-sm">{left} <span className="text-red-400">*</span>
            <input value={home} onChange={(e) => setHome(digits(e.target.value))} inputMode="numeric" required className={`${ic} block w-20 mt-1`} />
          </label>
          <span className="text-white pb-2">:</span>
          <label className="text-white text-sm">{right} <span className="text-red-400">*</span>
            <input value={away} onChange={(e) => setAway(digits(e.target.value))} inputMode="numeric" required className={`${ic} block w-20 mt-1`} />
          </label>
        </div>
        <div className="space-y-2">
          <p className="text-white text-xs">{t("scorerOptional")}</p>
          <div className="flex gap-2 text-white text-sm">
            <span className="flex-1">{t("scorerName")}</span>
            <span className="w-20">{t("scorerGoals")}</span>
          </div>
          {scorers.map((s, i) => (
            <div key={i} className="flex gap-2">
              <input value={s.name} onChange={(e) => change(i, { name: e.target.value })} list="scorer-names" aria-label={t("scorerName")} maxLength={60} className={`${ic} flex-1 min-w-0`} />
              <input value={s.goals} onChange={(e) => change(i, { goals: digits(e.target.value) })} inputMode="numeric" aria-label={t("scorerGoals")} className={`${ic} w-20`} />
            </div>
          ))}
          <datalist id="scorer-names">
            {ev.registrations.filter((r) => r.status !== "cancelled").map((r) => <option key={r.id} value={r.name} />)}
          </datalist>
          <button type="button" onClick={() => setScorers((list) => [...list, { name: "", goals: "" }])} className="w-full px-4 py-2.5 rounded-lg border-2 border-dashed border-gray-500 hover:border-gray-300 text-white text-sm font-medium">+ {t("scorerAdd")}</button>
        </div>
        {failed && <p role="alert" className="text-red-400 text-sm">{t("saveFailed")}</p>}
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-700 text-white text-sm">{t("cancel")}</button>
          <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg admin-btn-primary text-sm font-medium disabled:opacity-50">
            {ev.status === "open" ? t("closeSubmit") : t("save")}
          </button>
        </div>
      </form>
    </div>
  );
}
