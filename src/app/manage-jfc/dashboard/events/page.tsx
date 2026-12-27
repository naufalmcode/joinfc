"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { useAdminTheme } from "@/lib/admin-theme";
import ConfirmModal from "@/components/ConfirmModal";
import { useI18n } from "@/lib/i18n";
import MatchGuide from "@/components/MatchGuide";
import { goalkeeperPosition, parseMatchPositions, parsePrefs, totalSlots, type MatchPosition, type ChoiceMode } from "@/lib/team-split";
import { EMPTY_BANK_ACCOUNT, formatBankAccount, parseBankAccount, serializeBankAccount, type BankAccount } from "@/lib/bank-account";

interface EventReg {
  id: string;
  name: string;
  phone: string;
  position: string;
  status: string;
  createdAt: string;
  paymentStatus: string;
  paidAt: string | null;
  positionPrefs: string;
  assignedPosition: string | null;
  teamNumber: number | null;
}

interface EventItem {
  id: string;
  title: string;
  description: string | null;
  location: string;
  locationUrl: string | null;
  eventDate: string;
  bankAccount: string;
  maxPlayers: number;
  maxGoalkeepers: number;
  status: string;
  matchMode: boolean;
  teamCount: number;
  matchPositions: string;
  choiceMode: string;
  registrations: EventReg[];
}

const EMPTY_FORM = {
  title: "", description: "", location: "", locationUrl: "", eventDate: "",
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

export default function EventsPage() {
  const { primary } = useAdminTheme();
  const { t } = useI18n();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [splitting, setSplitting] = useState<string | null>(null);
  const [splitMsg, setSplitMsg] = useState<{ eventId: string; text: string; error?: boolean } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [viewEvent, setViewEvent] = useState<EventItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteRegId, setDeleteRegId] = useState<string | null>(null);

  function loadData() {
    return fetch("/api/events").then((r) => r.json()).then((data) => {
      if (data.data) setEvents(data.data);
    });
  }

  useEffect(() => { loadData(); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const { bank, ...rest } = form;
    const payload = {
      ...rest,
      bankAccount: serializeBankAccount(bank),
      maxPlayers: Number(form.maxPlayers) || 0,
      maxGoalkeepers: Number(form.maxGoalkeepers) || 0,
      teamCount: Number(form.teamCount) || 0,
      matchPositions: form.matchPositions
        .filter((p) => p.name.trim())
        .map((p) => ({ ...p, name: p.name.trim(), perTeam: Number(p.perTeam) || 0 })),
    };

    if (editing) {
      await fetch(`/api/events/${editing}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } else {
      await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }

    setForm(EMPTY_FORM);
    setEditing(null);
    setLoading(false);
    loadData();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/events/${id}`, { method: "DELETE" });
    setDeleteId(null);
    loadData();
  }

  async function toggleStatus(ev: EventItem) {
    const newStatus = ev.status === "open" ? "closed" : "open";
    await fetch(`/api/events/${ev.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    loadData();
  }

  async function updateRegStatus(regId: string, status: string) {
    await fetch(`/api/events/registrations/${regId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadData();
  }

  async function updateRegPosition(regId: string, position: string) {
    await fetch(`/api/events/registrations/${regId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ position }),
    });
    loadData();
  }

  async function updateRegPayment(regId: string, paymentStatus: "paid" | "unpaid") {
    await fetch(`/api/events/registrations/${regId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentStatus }),
    });
    loadData();
  }

  async function handleSplitTeams(eventId: string) {
    setSplitting(eventId);
    setSplitMsg(null);
    const res = await fetch(`/api/events/${eventId}/split-teams`, { method: "POST" });
    const data = await res.json();
    if (data.success) {
      const { emptySlots, bench } = data.data as { emptySlots: number; bench: number };
      const parts = [];
      if (emptySlots > 0) parts.push(`${t("emptySlotsWarning")}: ${emptySlots}`);
      if (bench > 0) parts.push(`${t("benchLabel")}: ${bench}`);
      setSplitMsg({ eventId, text: parts.join(" · ") || "✓" });
    } else {
      setSplitMsg({ eventId, text: data.error || "Error", error: true });
    }
    setSplitting(null);
    loadData();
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

  async function deleteReg(regId: string) {
    await fetch(`/api/events/registrations/${regId}`, { method: "DELETE" });
    setDeleteRegId(null);
    loadData();
  }

  function handleEdit(ev: EventItem) {
    setEditing(ev.id);
    setForm({
      title: ev.title,
      description: ev.description || "",
      location: ev.location,
      locationUrl: ev.locationUrl || "",
      eventDate: new Date(ev.eventDate).toISOString().slice(0, 16),
      // Unreadable old text goes to the bank name so the admin can sort it out
      bank: parseBankAccount(ev.bankAccount) ?? { ...EMPTY_BANK_ACCOUNT, bankName: ev.bankAccount },
      maxPlayers: ev.maxPlayers,
      maxGoalkeepers: ev.maxGoalkeepers,
      matchMode: ev.matchMode,
      teamCount: ev.teamCount,
      choiceMode: (ev.choiceMode as ChoiceMode) || "rankAll",
      matchPositions: parseMatchPositions(ev.matchPositions),
    });
  }

  const ic = "w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input";

  function downloadReport(url: string) {
    window.open(url, "_blank");
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <h1 className="text-3xl font-bold text-white">{t("events")}</h1>
        <button
          onClick={() => downloadReport("/api/reports?type=all-events")}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition flex items-center gap-2"
        >
          📥 {t("downloadAllEvents")}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="bg-gray-800 rounded-xl p-6 mb-8 space-y-4 max-w-2xl">
        <h2 className="text-lg font-semibold text-white">{editing ? t("editEvent") : t("createEvent")}</h2>
        <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          placeholder={t("eventTitle")} className={ic} required />
        <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          placeholder={t("descOptional")} rows={2} className={ic} />
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-gray-300 text-sm mb-1">{t("location")}</label>
            <input value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              placeholder="Lapangan ABC" className={ic} required />
          </div>
          <div>
            <label className="block text-gray-300 text-sm mb-1">{t("dateTime")}</label>
            <input type="datetime-local" value={form.eventDate} onChange={(e) => setForm((f) => ({ ...f, eventDate: e.target.value }))}
              className={ic} required />
          </div>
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
        <div className="flex gap-2">
          <button type="submit" disabled={loading} className="px-6 py-2 admin-btn-primary rounded-lg transition disabled:opacity-50">
            {loading ? t("loading") : t("save")}
          </button>
          {editing && (
            <button type="button" onClick={() => { setEditing(null); setForm(EMPTY_FORM); }}
              className="px-6 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition">{t("cancel")}</button>
          )}
        </div>
      </form>

      <div className="space-y-4">
        {events.map((ev) => {
          const confirmedPlayers = ev.registrations.filter((r) => (r.status === "confirmed" || r.status === "registered") && r.position === "player").length;
          const confirmedGK = ev.registrations.filter((r) => (r.status === "confirmed" || r.status === "registered") && r.position === "goalkeeper").length;
          const waiting = ev.registrations.filter((r) => r.status === "waiting").length;

          return (
            <div key={ev.id} className="bg-gray-800 rounded-xl p-6">
              <div className="flex items-start flex-col sm:flex-row sm:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="text-white font-bold text-lg">{ev.title}</h3>
                    {ev.status === "open" ? (
                      <span className="px-2 py-0.5 rounded text-xs font-medium text-white" style={{ backgroundColor: primary }}>{t("statusOpen")}</span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-600 text-white">{t("statusClosed")}</span>
                    )}
                  </div>
                  <p className="text-sm mt-1" style={{ color: primary }}>
                    {format(new Date(ev.eventDate), "EEEE, dd MMMM yyyy - HH:mm", { locale: idLocale })}
                  </p>
                  <p className="text-gray-400 text-sm">
                    📍 {ev.location}
                    {ev.locationUrl && (
                      <a href={ev.locationUrl} target="_blank" rel="noopener noreferrer" className="text-blue-400 ml-2 hover:underline">🔗 Maps</a>
                    )}
                  </p>
                  <p className="text-gray-400 text-sm">💳 {formatBankAccount(ev.bankAccount)}</p>
                  <p className="text-gray-300 text-sm mt-2">
                    {ev.matchMode ? (
                      <>
                        🎲 {t("matchMode")} · {t("registeredCount")}: <span className="font-semibold" style={{ color: primary }}>{ev.registrations.length}/{ev.maxPlayers}</span>
                        {" | "}{t("paid")}: <span className="text-green-400 font-semibold">{ev.registrations.filter((r) => r.paymentStatus === "paid").length}</span>
                      </>
                    ) : (
                      <>
                        {t("players")}: <span className="font-semibold" style={{ color: primary }}>{confirmedPlayers}/{ev.maxPlayers}</span>
                        {" | "}{t("goalkeepers")}: <span className="text-blue-400 font-semibold">{confirmedGK}/{ev.maxGoalkeepers}</span>
                      </>
                    )}
                    {waiting > 0 && <span className="text-yellow-400 ml-2">+ {waiting} {t("waitingList")}</span>}
                  </p>
                </div>
                <div className="flex gap-2 flex-shrink-0 flex-wrap">
                  <button onClick={() => setViewEvent(viewEvent?.id === ev.id ? null : ev)}
                    className="px-3 py-1 bg-gray-600 text-white rounded text-sm">{viewEvent?.id === ev.id ? t("closeView") : t("viewDetail")}</button>
                  <button onClick={() => downloadReport(`/api/reports?type=event&id=${ev.id}`)}
                    className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm transition">📥 Report</button>
                  <button onClick={() => toggleStatus(ev)}
                    className={`px-3 py-1 rounded text-sm text-white ${ev.status === "open" ? "bg-yellow-600" : ""}`}
                    style={ev.status !== "open" ? { backgroundColor: primary } : undefined}>
                    {ev.status === "open" ? t("closeStatus") : t("openStatus")}
                  </button>
                  <button onClick={() => handleEdit(ev)} className="px-3 py-1 bg-blue-600 text-white rounded text-sm">{t("editEvent")}</button>
                  <button onClick={() => setDeleteId(ev.id)} className="px-3 py-1 bg-red-600 text-white rounded text-sm">{t("delete")}</button>
                </div>
              </div>

              {viewEvent?.id === ev.id && ev.matchMode && (
                <MatchDetail
                  ev={ev}
                  splitting={splitting === ev.id}
                  splitMsg={splitMsg?.eventId === ev.id ? splitMsg : null}
                  onSplit={() => handleSplitTeams(ev.id)}
                  onPayment={updateRegPayment}
                  onDelete={(regId) => setDeleteRegId(regId)}
                />
              )}

              {viewEvent?.id === ev.id && !ev.matchMode && (
                <div className="mt-4 border-t border-gray-700 pt-4">
                  <h4 className="text-white font-semibold mb-2">{t("participants")}</h4>
                  {ev.registrations.length === 0 ? (
                    <p className="text-gray-500 text-sm">{t("noRegistrations")}</p>
                  ) : (
                    <div className="overflow-x-auto -mx-6 px-6">
                    <table className="w-full text-sm min-w-[600px]">
                      <thead>
                        <tr className="text-gray-400 text-left">
                          <th className="py-1">#</th>
                          <th className="py-1">{t("name")}</th>
                          <th className="py-1">{t("phoneCol")}</th>
                          <th className="py-1">{t("position")}</th>
                          <th className="py-1">{t("actions")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ev.registrations.map((r, i) => (
                          <tr key={r.id} className="text-gray-300 border-t border-gray-700">
                            <td className="py-1.5">{i + 1}</td>
                            <td className="py-1.5">{r.name}</td>
                            <td className="py-1.5">{r.phone || "-"}</td>
                            <td className="py-1.5">
                              <span className={`px-2 py-0.5 rounded text-xs ${r.position === "goalkeeper" ? "bg-blue-800 text-blue-300" : "bg-gray-600 text-gray-300"}`}>
                                {r.position === "goalkeeper" ? `🧤 ${t("goalkeeper")}` : `⚽ ${t("player")}`}
                              </span>
                            </td>
                            <td className="py-1.5">
                              <div className="flex gap-1 flex-wrap items-center">
                                <select value={r.status} onChange={(e) => updateRegStatus(r.id, e.target.value)}
                                  className={`px-2 py-0.5 rounded text-xs font-medium border-0 cursor-pointer ${
                                    r.status === "confirmed" ? "bg-green-700 text-white" :
                                    r.status === "registered" ? "bg-blue-700 text-white" :
                                    "bg-yellow-700 text-white"
                                  }`}>
                                  <option value="waiting">⏳ {t("waiting")}</option>
                                  <option value="registered">📋 {t("statusRegistered")}</option>
                                  <option value="confirmed">✓ {t("confirmed")}</option>
                                </select>
                                <button onClick={() => updateRegPosition(r.id, r.position === "player" ? "goalkeeper" : "player")}
                                  className="px-2 py-0.5 bg-purple-700 hover:bg-purple-600 text-white rounded text-xs transition">
                                  → {r.position === "player" ? t("goalkeeper") : t("player")}
                                </button>
                                <button onClick={() => setDeleteRegId(r.id)}
                                  className="px-2 py-0.5 bg-red-700 hover:bg-red-600 text-white rounded text-xs transition">{t("delete")}</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {events.length === 0 && <p className="text-gray-500">{t("noEventsYet")}</p>}
      </div>

      <ConfirmModal
        open={!!deleteId}
        title={t("deleteEventTitle")}
        message={t("deleteEventMessage")}
        confirmText={t("delete")}
        cancelText={t("cancel")}
        onConfirm={() => deleteId && handleDelete(deleteId)}
        onCancel={() => setDeleteId(null)}
      />

      <ConfirmModal
        open={!!deleteRegId}
        title={t("deleteParticipantTitle")}
        message={t("deleteParticipantMessage")}
        confirmText={t("delete")}
        cancelText={t("cancel")}
        onConfirm={() => deleteRegId && deleteReg(deleteRegId)}
        onCancel={() => setDeleteRegId(null)}
      />
    </div>
  );
}

function MatchDetail({
  ev, splitting, splitMsg, onSplit, onPayment, onDelete,
}: {
  ev: EventItem;
  splitting: boolean;
  splitMsg: { text: string; error?: boolean } | null;
  onSplit: () => void;
  onPayment: (regId: string, status: "paid" | "unpaid") => void;
  onDelete: (regId: string) => void;
}) {
  const { t } = useI18n();
  const positions = parseMatchPositions(ev.matchPositions);
  const posName = (id: string | null) => positions.find((p) => p.id === id)?.name ?? "-";
  const hasTeams = ev.registrations.some((r) => r.teamNumber !== null);
  const bench = ev.registrations.filter((r) => hasTeams && r.teamNumber === null);
  const fmt = (d: string) => new Date(d).toLocaleString("sv-SE", { timeZone: "UTC" }).slice(0, 16);

  return (
    <div className="mt-4 border-t border-gray-700 pt-4 space-y-6">
      <div>
        <h4 className="text-white font-semibold mb-2">{t("participants")}</h4>
        {ev.registrations.length === 0 ? (
          <p className="text-gray-500 text-sm">{t("noRegistrations")}</p>
        ) : (
          <div className="overflow-x-auto -mx-6 px-6">
            <table className="w-full text-sm min-w-[760px]">
              <thead>
                <tr className="text-gray-400 text-left">
                  <th className="py-1">#</th>
                  <th className="py-1">{t("name")}</th>
                  <th className="py-1">{t("phoneCol")}</th>
                  <th className="py-1">{t("prioritiesCol")}</th>
                  <th className="py-1">{t("paymentCol")}</th>
                  <th className="py-1">{t("resultCol")}</th>
                  <th className="py-1">{t("actions")}</th>
                </tr>
              </thead>
              <tbody>
                {ev.registrations.map((r, i) => {
                  const prefs = parsePrefs(r.positionPrefs);
                  const rank = r.assignedPosition ? prefs.indexOf(r.assignedPosition) : -1;
                  return (
                    <tr key={r.id} className="text-gray-300 border-t border-gray-700 align-top">
                      <td className="py-1.5">{i + 1}</td>
                      <td className="py-1.5">{r.name}</td>
                      <td className="py-1.5">{r.phone || "-"}</td>
                      <td className="py-1.5 text-xs">{prefs.map((id, n) => `${n + 1}. ${posName(id)}`).join(", ") || "-"}</td>
                      <td className="py-1.5">
                        <button
                          onClick={() => onPayment(r.id, r.paymentStatus === "paid" ? "unpaid" : "paid")}
                          className={`px-2 py-0.5 rounded text-xs font-medium text-white ${r.paymentStatus === "paid" ? "bg-green-700 hover:bg-green-600" : "bg-gray-600 hover:bg-gray-500"}`}
                        >
                          {r.paymentStatus === "paid" ? `✓ ${t("paid")}` : t("unpaid")}
                        </button>
                        {r.paidAt && <div className="text-[10px] text-gray-400 mt-0.5">{fmt(r.paidAt)}</div>}
                      </td>
                      <td className="py-1.5 text-xs">
                        {r.teamNumber !== null ? (
                          <>
                            {t("teamLabel")} {r.teamNumber} · {posName(r.assignedPosition)}
                            {rank < 0 && <span className="text-yellow-400"> ({t("outsideChoices")})</span>}
                          </>
                        ) : hasTeams ? <span className="text-yellow-400">{t("benchLabel")}</span> : "-"}
                      </td>
                      <td className="py-1.5">
                        <button onClick={() => onDelete(r.id)}
                          className="px-2 py-0.5 bg-red-700 hover:bg-red-600 text-white rounded text-xs transition">{t("delete")}</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <button onClick={onSplit} disabled={splitting || ev.registrations.length === 0}
            className="px-4 py-2 admin-btn-primary rounded-lg text-sm font-medium disabled:opacity-50">
            {splitting ? t("loading") : hasTeams ? t("reshuffleTeams") : t("splitTeams")}
          </button>
          {splitMsg && (
            <span className={`text-sm ${splitMsg.error ? "text-red-400" : "text-yellow-300"}`}>{splitMsg.text}</span>
          )}
        </div>

        {!hasTeams ? (
          <p className="text-gray-500 text-sm">{t("notSplitYet")}</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: ev.teamCount }, (_, i) => i + 1).map((team) => (
              <div key={team} className="bg-gray-700/60 rounded-lg p-3">
                <h5 className="text-white font-semibold mb-2">{t("teamLabel")} {team}</h5>
                {positions.map((p) => {
                  const members = ev.registrations.filter((r) => r.teamNumber === team && r.assignedPosition === p.id);
                  return (
                    <div key={p.id} className="text-sm mb-1">
                      <span className="text-gray-400">{p.name}:</span>{" "}
                      <span className="text-gray-200">{members.map((m) => m.name).join(", ") || "—"}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
        {bench.length > 0 && (
          <p className="text-sm text-yellow-300 mt-3">{t("benchLabel")}: {bench.map((r) => r.name).join(", ")}</p>
        )}
      </div>

      <MatchGuide />
    </div>
  );
}
