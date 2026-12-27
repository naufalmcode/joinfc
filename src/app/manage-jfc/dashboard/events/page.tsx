"use client";

import { useEffect, useState, type ReactNode } from "react";
import { id as idLocale } from "date-fns/locale";
import { useAdminTheme } from "@/lib/admin-theme";
import ConfirmModal from "@/components/ConfirmModal";
import { useI18n } from "@/lib/i18n";
import MatchGuide from "@/components/MatchGuide";
import EventForm from "./EventForm";
import { parseMatchPositions, parsePrefs } from "@/lib/team-split";
import { formatBankAccount } from "@/lib/bank-account";
import { formatEventTime } from "@/lib/event-time";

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
  endDate: string | null;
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

export default function EventsPage() {
  const { primary } = useAdminTheme();
  const { t } = useI18n();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [splitting, setSplitting] = useState<string | null>(null);
  const [splitMsg, setSplitMsg] = useState<{ eventId: string; text: string; error?: boolean } | null>(null);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [viewEvent, setViewEvent] = useState<EventItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteRegId, setDeleteRegId] = useState<string | null>(null);

  function loadData() {
    return fetch("/api/events").then((r) => r.json()).then((data) => {
      if (data.data) setEvents(data.data);
    });
  }

  useEffect(() => { loadData(); }, []);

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

  async function deleteReg(regId: string) {
    await fetch(`/api/events/registrations/${regId}`, { method: "DELETE" });
    setDeleteRegId(null);
    loadData();
  }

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

      <div className="bg-gray-800 rounded-xl p-6 mb-8 max-w-2xl">
        <h2 className="text-lg font-semibold text-white mb-4">{t("createEvent")}</h2>
        <EventForm onSaved={loadData} />
      </div>

      {editing && (
        <EditEventModal title={t("editEvent")} closeLabel={t("cancel")} onClose={() => setEditing(null)}>
          <EventForm key={editing.id} event={editing} onCancel={() => setEditing(null)}
            onSaved={() => { setEditing(null); loadData(); }} />
        </EditEventModal>
      )}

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
                    {formatEventTime(ev.eventDate, ev.endDate, "EEEE, dd MMMM yyyy", idLocale)}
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
                  <button onClick={() => setEditing(ev)} className="px-3 py-1 bg-blue-600 text-white rounded text-sm">{t("editEvent")}</button>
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

// Clicking outside does not close it, so typed changes are not lost by accident
function EditEventModal({ title, closeLabel, onClose, children }: {
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label={title}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-gray-800 rounded-xl shadow-2xl border border-gray-700 max-w-2xl w-full max-h-full flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label={closeLabel}
            className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white text-lg">✕</button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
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
