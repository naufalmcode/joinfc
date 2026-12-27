"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import MatchGuide from "@/components/MatchGuide";
import { DateInput, TimeInput } from "@/components/DateTimeInputs";
import { goalkeeperPosition, parseMatchPositions, totalSlots, type MatchPosition, type ChoiceMode } from "@/lib/team-split";
import { EMPTY_BANK_ACCOUNT, parseBankAccount, serializeBankAccount, type BankAccount } from "@/lib/bank-account";
import { fromTimeInputs, toTimeInputs } from "@/lib/event-time";

export interface EditableEvent {
  id: string;
  title: string;
  description: string | null;
  location: string;
  locationUrl: string | null;
  eventDate: string;
  endDate: string | null;
  bankAccount: string;
  maxPlayers: number;
  maxGoalkeepers: number;
  matchMode: boolean;
  teamCount: number;
  matchPositions: string;
  choiceMode: string;
}

const EMPTY_FORM = {
  title: "", description: "", location: "", locationUrl: "", date: "", startTime: "", endTime: "",
  bank: EMPTY_BANK_ACCOUNT, maxPlayers: 22, maxGoalkeepers: 3,
  matchMode: false, teamCount: 2, choiceMode: "rankAll" as ChoiceMode,
  matchPositions: [] as MatchPosition[],
};

// An emptied number input is kept as NaN (not 0) so it can be cleared and retyped.
function numberInputValue(n: number) {
  return Number.isNaN(n) ? "" : n;
}

function newPositionId() {
  return "p" + Math.random().toString(36).slice(2, 9);
}

function toForm(ev: EditableEvent): typeof EMPTY_FORM {
  return {
    title: ev.title,
    description: ev.description || "",
    location: ev.location,
    locationUrl: ev.locationUrl || "",
    ...toTimeInputs(ev.eventDate, ev.endDate),
    // Unreadable old text goes to the bank name so the admin can sort it out
    bank: parseBankAccount(ev.bankAccount) ?? { ...EMPTY_BANK_ACCOUNT, bankName: ev.bankAccount },
    maxPlayers: ev.maxPlayers,
    maxGoalkeepers: ev.maxGoalkeepers,
    matchMode: ev.matchMode,
    teamCount: ev.teamCount,
    choiceMode: (ev.choiceMode as ChoiceMode) || "rankAll",
    matchPositions: parseMatchPositions(ev.matchPositions),
  };
}

/** Creates an event, or edits the given one. */
export default function EventForm({ event, onSaved, onCancel }: {
  event?: EditableEvent;
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState(() => (event ? toForm(event) : EMPTY_FORM));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { bank, date, startTime, endTime, ...rest } = form;
    const payload = {
      ...rest,
      ...fromTimeInputs(date, startTime, endTime),
      bankAccount: serializeBankAccount(bank),
      maxPlayers: Number(form.maxPlayers) || 0,
      maxGoalkeepers: Number(form.maxGoalkeepers) || 0,
      teamCount: Number(form.teamCount) || 0,
      matchPositions: form.matchPositions
        .filter((p) => p.name.trim())
        .map((p) => ({ ...p, name: p.name.trim(), perTeam: Number(p.perTeam) || 0 })),
    };

    try {
      const res = await fetch(event ? `/api/events/${event.id}` : "/api/events", {
        method: event ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      if (!event) setForm(EMPTY_FORM);
      onSaved();
    } catch (err) {
      // Keep what was typed so the admin can try again
      setError(t("saveFailed") + ((err instanceof Error && err.message) || "Error"));
    } finally {
      setLoading(false);
    }
  }

  function updateBank(patch: Partial<BankAccount>) {
    setForm((f) => ({ ...f, bank: { ...f.bank, ...patch } }));
  }

  function updatePosition(index: number, patch: Partial<MatchPosition>) {
    setForm((f) => ({
      ...f,
      matchPositions: f.matchPositions.map((p, i) => (i === index ? { ...p, ...patch } : p)),
    }));
  }

  // Only one position can be the goalkeeper
  function toggleGoalkeeper(index: number, checked: boolean) {
    setForm((f) => ({
      ...f,
      matchPositions: f.matchPositions.map((p, i) => ({ ...p, isGoalkeeper: checked && i === index })),
    }));
  }

  const ic = "w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
        placeholder={t("eventTitle")} className={ic} required />
      <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
        placeholder={t("descOptional")} rows={2} className={ic} />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="col-span-2 sm:col-span-1">
          <label className="block text-gray-300 text-sm mb-1">{t("eventDay")}</label>
          <DateInput value={form.date} onChange={(date) => setForm((f) => ({ ...f, date }))}
            label={t("eventDay")} className={ic} />
        </div>
        <div>
          <label className="block text-gray-300 text-sm mb-1">{t("startTime")}</label>
          <TimeInput value={form.startTime} onChange={(startTime) => setForm((f) => ({ ...f, startTime }))}
            label={t("startTime")} className={ic} required />
        </div>
        <div>
          <label className="block text-gray-300 text-sm mb-1">{t("endTime")}</label>
          {/* Events made before end times existed can still be edited without one */}
          <TimeInput value={form.endTime} onChange={(endTime) => setForm((f) => ({ ...f, endTime }))}
            label={t("endTime")} className={ic} required={!event || !!event.endDate} />
        </div>
      </div>
      {form.startTime && form.endTime && form.endTime <= form.startTime && (
        <p className="text-yellow-400 text-xs">{t("endsNextDay")}</p>
      )}
      <div>
        <label className="block text-gray-300 text-sm mb-1">{t("location")}</label>
        <input value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
          placeholder="Lapangan ABC" className={ic} required />
      </div>
      <div>
        <label className="block text-gray-300 text-sm mb-1">{t("locationLinkLabel")}</label>
        <input value={form.locationUrl} onChange={(e) => setForm((f) => ({ ...f, locationUrl: e.target.value }))}
          placeholder={t("locationLinkPlaceholder")} className={ic} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-gray-300 text-sm mb-1">{t("bankName")}</label>
          <input value={form.bank.bankName} onChange={(e) => updateBank({ bankName: e.target.value })}
            placeholder="BCA" className={ic} required />
        </div>
        <div>
          <label className="block text-gray-300 text-sm mb-1">{t("bankAccount")}</label>
          <input value={form.bank.accountNumber} onChange={(e) => updateBank({ accountNumber: e.target.value.replace(/\D/g, "") })}
            placeholder="123456789" inputMode="numeric" className={ic} required />
        </div>
        <div>
          <label className="block text-gray-300 text-sm mb-1">{t("accountName")}</label>
          <input value={form.bank.accountName} onChange={(e) => updateBank({ accountName: e.target.value })}
            placeholder="John" className={ic} required />
        </div>
      </div>
      {!form.matchMode && (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-gray-300 text-sm mb-1">{t("maxPlayers")}</label>
          <input type="number" min={1} value={numberInputValue(form.maxPlayers)} onChange={(e) => setForm((f) => ({ ...f, maxPlayers: e.target.valueAsNumber }))}
            className={ic} required />
        </div>
        <div>
          <label className="block text-gray-300 text-sm mb-1">{t("maxGoalkeepers")}</label>
          <input type="number" min={0} value={numberInputValue(form.maxGoalkeepers)} onChange={(e) => setForm((f) => ({ ...f, maxGoalkeepers: e.target.valueAsNumber }))}
            className={ic} required />
        </div>
      </div>
      )}

      {/* Match mode */}
      <div className="border border-gray-700 rounded-lg p-4 space-y-4">
        <label className="flex items-start gap-3 cursor-pointer">
          <input type="checkbox" checked={form.matchMode}
            onChange={(e) => setForm((f) => ({
              ...f,
              matchMode: e.target.checked,
              matchPositions: e.target.checked && f.matchPositions.length === 0
                ? [{ id: newPositionId(), name: "", perTeam: 1 }]
                : f.matchPositions,
            }))}
            className="mt-1" />
          <span>
            <span className="block text-white font-medium">{t("matchMode")}</span>
            <span className="block text-gray-400 text-sm">{t("matchModeHint")}</span>
          </span>
        </label>

        {form.matchMode && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-300 text-sm mb-1">{t("teamCount")}</label>
                <input type="number" min={1} value={numberInputValue(form.teamCount)}
                  onChange={(e) => setForm((f) => ({ ...f, teamCount: e.target.valueAsNumber }))}
                  className={ic} required />
              </div>
              <div>
                <label className="block text-gray-300 text-sm mb-1">{t("choiceModeLabel")}</label>
                <select value={form.choiceMode}
                  onChange={(e) => setForm((f) => ({ ...f, choiceMode: e.target.value as ChoiceMode }))}
                  className={ic}>
                  <option value="rankAll">{t("choiceRankAll")}</option>
                  <option value="rankSome">{t("choiceRankSome")}</option>
                  <option value="single">{t("choiceSingle")}</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-gray-300 text-sm mb-2">{t("positionsPerTeam")}</label>
              <div className="space-y-2">
                {form.matchPositions.map((p, i) => (
                  <div key={p.id} className="flex gap-2 items-center">
                    <input value={p.name} onChange={(e) => updatePosition(i, { name: e.target.value })}
                      placeholder={t("positionName")} className={ic} required />
                    <input type="number" min={1} value={numberInputValue(p.perTeam)} title={t("perTeam")}
                      onChange={(e) => updatePosition(i, { perTeam: e.target.valueAsNumber })}
                      className={`${ic} !w-24`} required />
                    <label className="flex items-center gap-1 text-sm text-gray-300 whitespace-nowrap cursor-pointer">
                      <input type="checkbox" checked={goalkeeperPosition(form.matchPositions)?.id === p.id}
                        onChange={(e) => toggleGoalkeeper(i, e.target.checked)} />
                      🧤 {t("goalkeeper")}
                    </label>
                    <button type="button"
                      onClick={() => setForm((f) => ({ ...f, matchPositions: f.matchPositions.filter((_, j) => j !== i) }))}
                      className="px-3 py-2 bg-red-700 hover:bg-red-600 text-white rounded-lg text-sm">✕</button>
                  </div>
                ))}
              </div>
              <button type="button"
                onClick={() => setForm((f) => ({ ...f, matchPositions: [...f.matchPositions, { id: newPositionId(), name: "", perTeam: 1 }] }))}
                className="mt-2 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm">{t("addPosition")}</button>
              <p className="text-gray-400 text-xs mt-2">{t("goalkeeperFlagHint")}</p>
              <p className="text-gray-400 text-sm mt-2">
                {t("totalSlotsLabel")}: <span className="text-white font-semibold">
                  {totalSlots(form.matchPositions, Number(form.teamCount) || 0)}
                </span> ({Number(form.teamCount) || 0} {t("teamLabel").toLowerCase()} × {form.matchPositions.reduce((n, p) => n + (Number(p.perTeam) || 0), 0)})
              </p>
            </div>
            <MatchGuide />
          </>
        )}
      </div>
      {error && <p className="p-3 rounded-lg bg-red-900/50 text-red-300 text-sm">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={loading} className="px-6 py-2 admin-btn-primary rounded-lg transition disabled:opacity-50">
          {loading ? t("loading") : t("save")}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}
            className="px-6 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition">{t("cancel")}</button>
        )}
      </div>
    </form>
  );
}
