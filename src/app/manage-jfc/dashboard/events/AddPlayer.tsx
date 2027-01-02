"use client";

import { useState } from "react";
import { apiErrorText, useI18n } from "@/lib/i18n";
import { goalkeeperPosition, parseMatchPositions } from "@/lib/team-split";
import type { EventItem } from "./types";

const ic = "px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 text-sm admin-input";

/** A button that opens a popup to add someone without an account. */
export default function AddPlayer({ ev, onAdded }: { ev: EventItem; onAdded: () => void }) {
  const { t } = useI18n();
  const positions = ev.matchMode ? parseMatchPositions(ev.matchPositions) : [];
  const goalkeeper = goalkeeperPosition(positions);
  const empty = { name: "", position: ev.matchMode ? "" : "player", paid: false };
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/events/${ev.id}/registrations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ error: false, text: `${form.name.trim()}: ${t(data.data.status === "waiting" ? "guestWaiting" : "guestAdded")}` });
        setForm(empty);
        onAdded();
      } else {
        setMessage({ error: true, text: apiErrorText(t, data.error, "somethingWrong") });
      }
    } catch {
      setMessage({ error: true, text: t("somethingWrong") });
    }
    setSaving(false);
  }

  function close() {
    setOpen(false);
    setForm(empty);
    setMessage(null);
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm font-medium">
        {t("guestTitle")}
      </button>
    );
  }

  // Stays open after adding, for an admin who brings in several friends
  return (
    <div className="fixed inset-0 z-50 bg-black/70 overflow-y-auto p-4" role="dialog" aria-modal="true" aria-label={t("guestTitle")}
      onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
    <form onSubmit={submit} className="max-w-md mx-auto mt-10 bg-gray-800 rounded-xl p-5 space-y-3">
      <h2 className="text-white font-bold text-lg">{t("guestTitle")}</h2>
      <p className="text-gray-400 text-xs">{t("guestHint")}</p>
      <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} maxLength={30} required autoFocus
        placeholder={t("name")} aria-label={t("name")} className={`${ic} w-full`} />
      <select value={form.position} onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))} aria-label={t("position")} className={`${ic} w-full`}>
          {ev.matchMode ? (
            <>
              <option value="">{t("guestAnyPosition")}</option>
              {positions.map((p) => <option key={p.id} value={p.id}>{p.id === goalkeeper?.id ? `🧤 ${p.name}` : p.name}</option>)}
            </>
          ) : (
            <>
              <option value="player">{t("player")}</option>
              <option value="goalkeeper">{t("goalkeeper")}</option>
            </>
          )}
      </select>
      <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
        <input type="checkbox" checked={form.paid} onChange={(e) => setForm((f) => ({ ...f, paid: e.target.checked }))} className="w-4 h-4" />
        {t("paid")}
      </label>
      {message && <p role="status" className={`text-sm ${message.error ? "text-red-400" : "text-green-400"}`}>{message.text}</p>}
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={close} className="px-4 py-2 rounded-lg bg-gray-700 text-white text-sm">{t("close")}</button>
        <button type="submit" disabled={saving} className="px-4 py-2 admin-btn-primary rounded-lg text-sm font-medium disabled:opacity-50">
          {saving ? t("loading") : t("guestAdd")}
        </button>
      </div>
    </form>
    </div>
  );
}
