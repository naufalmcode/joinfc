"use client";

import FeeText from "@/components/FeeText";
import { WhenLoaded } from "@/components/LoadingBar";
import { matchup } from "@/lib/event-type";
import { useRefreshOnReturn } from "@/lib/use-refresh-on-return";
import { cleanLocationUrl } from "@/lib/location-url";
import ResultCard from "@/components/ResultCard";
import CloseEventModal from "./CloseEventModal";
import PosterPack from "./PosterPack";
import { useEffect, useState, type ReactNode } from "react";
import { id as idLocale } from "date-fns/locale";
import { useAdminTheme } from "@/lib/admin-theme";
import ConfirmModal from "@/components/ConfirmModal";
import { apiErrorText, useI18n } from "@/lib/i18n";
import EventForm from "./EventForm";
import MatchDetail from "./MatchDetail";
import PaymentSelect, { type PaymentChoice } from "./PaymentSelect";
import AddPlayer from "./AddPlayer";
import type { EventItem } from "./types";
import { isGameType } from "@/lib/formations";
import { formatBankAccount } from "@/lib/bank-account";
import { cleanSurface } from "@/lib/surface";
import { formatEventTime } from "@/lib/event-time";

export default function EventsPage() {
  const { primary } = useAdminTheme();
  const { t } = useI18n();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [splitting, setSplitting] = useState<string | null>(null);
  const [splitMsg, setSplitMsg] = useState<{ eventId: string; text: string; error?: boolean } | null>(null);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [creating, setCreating] = useState(false);
  // Says the new event was saved, once its pop-up has closed
  const [created, setCreated] = useState(false);
  const [closing, setClosing] = useState<EventItem | null>(null);
  const [packFor, setPackFor] = useState<EventItem | null>(null);
  const [viewEvent, setViewEvent] = useState<EventItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteRegId, setDeleteRegId] = useState<string | null>(null);

  function loadData() {
    return fetch("/api/events").then((r) => r.json()).then((data) => {
      if (data.data) setEvents(data.data);
    });
  }

  useEffect(() => { loadData(); }, []);
  useRefreshOnReturn(loadData);

  async function handleDelete(id: string) {
    await fetch(`/api/events/${id}`, { method: "DELETE" });
    setDeleteId(null);
    loadData();
  }

  async function toggleStatus(ev: EventItem) {
    // Closing asks for the result first
    if (ev.status === "open") return setClosing(ev);
    const newStatus = "open";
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

  async function updateRegPayment(regId: string, choice: PaymentChoice) {
    await fetch(`/api/events/registrations/${regId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(choice === "cancelled" ? { status: "cancelled" } : { paymentStatus: choice }),
    });
    loadData();
  }

  async function handleSplitTeams(eventId: string, captains: "none" | "draw" | string[]) {
    setSplitting(eventId);
    setSplitMsg(null);
    const res = await fetch(`/api/events/${eventId}/split-teams`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ captains }),
    });
    const data = await res.json();
    if (data.success) {
      const { emptySlots, waiting } = data.data as { emptySlots: number; waiting: number };
      const parts = [];
      if (emptySlots > 0) parts.push(`${t("emptySlotsWarning")}: ${emptySlots}`);
      if (waiting > 0) parts.push(`${t("waitingListLabel")}: ${waiting}`);
      setSplitMsg({ eventId, text: parts.join(" · ") || "✓" });
    } else {
      setSplitMsg({ eventId, text: apiErrorText(t, data.error, "splitFailed"), error: true });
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

      <div className="mb-8">
        <button type="button" onClick={() => { setCreated(false); setCreating(true); }}
          className="inline-flex items-center gap-2 px-5 py-3 bg-[#feaa03] hover:brightness-90 text-white rounded-lg font-medium transition">
          <span aria-hidden className="text-2xl leading-none">+</span> {t("createEvent")}
        </button>
        {created && <p role="status" className="mt-2 text-sm text-green-400">{t("eventSaved")}</p>}
      </div>
      {creating && (
        <EventModal title={t("createEvent")} closeLabel={t("cancel")} onClose={() => setCreating(false)}>
          <EventForm onCancel={() => setCreating(false)}
            onSaved={() => { setCreating(false); setCreated(true); loadData(); }} />
        </EventModal>
      )}

      {closing && <CloseEventModal ev={closing} onClose={() => setClosing(null)} onSaved={() => { setClosing(null); loadData(); }} />}
      {packFor && <PosterPack ev={packFor} onClose={() => setPackFor(null)} />}
      {editing && (
        <EventModal title={t("editEvent")} closeLabel={t("cancel")} onClose={() => setEditing(null)}>
          <EventForm key={editing.id} event={editing} onCancel={() => setEditing(null)}
            onSaved={() => { setEditing(null); loadData(); }} />
        </EventModal>
      )}

      <div className="space-y-4">
        {events.map((ev) => {
          const confirmedPlayers = ev.registrations.filter((r) => (r.status === "confirmed" || r.status === "registered") && r.position === "player").length;
          const confirmedGK = ev.registrations.filter((r) => (r.status === "confirmed" || r.status === "registered") && r.position === "goalkeeper").length;
          const waiting = ev.registrations.filter((r) => r.status === "waiting").length;
          const coming = ev.registrations.filter((r) => r.status !== "cancelled");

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
                  <p className="text-white font-semibold">{matchup(ev.opponent, ev.title)}</p>
                  <p className="text-white text-sm mt-1">
                    {formatEventTime(ev.eventDate, ev.endDate, "yyyy/MM/dd", idLocale)}
                  </p>
                  <p className="text-white text-sm">
                    📍 {ev.location}
                    {cleanLocationUrl(ev.locationUrl) && (
                      <a href={cleanLocationUrl(ev.locationUrl)!} target="_blank" rel="noopener noreferrer" className="text-blue-400 ml-2 hover:underline">🔗 Maps</a>
                    )}
                  </p>
                  {cleanSurface(ev.surface) && <p className="text-white text-sm">🌱 {t(`surface_${cleanSurface(ev.surface)!}`)}</p>}
                  <FeeText fee={ev.fee} goalkeeperFee={ev.goalkeeperFee} className="text-white text-sm" icon="💵 " />
                  <p className="text-white text-sm">💳 {formatBankAccount(ev.bankAccount)}</p>
                  <ResultCard result={ev.result} opponent={ev.opponent} eventType={ev.eventType} teamInfo={ev.teamInfo} />
                  <button type="button" onClick={() => setPackFor(ev)} className="mt-2 mr-3 px-3 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-sm">🖼️ {t("posterLineup")}</button>
                  {ev.status !== "open" && (
                    <button type="button" onClick={() => setClosing(ev)} className="mt-2 text-blue-400 text-sm underline">{t("resultEdit")}</button>
                  )}
                  <p className="text-white text-sm mt-2">
                    {ev.matchMode ? (
                      <>
                        🎲 {isGameType(ev.gameType) ? t(ev.gameType) : t("matchMode")} · {t("registeredCount")}: <span className="font-semibold">{coming.length - waiting}/{ev.maxPlayers}</span>
                        {" | "}{t("paid")}: <span className="text-green-400 font-semibold">{coming.filter((r) => r.paymentStatus === "paid").length}</span>
                      </>
                    ) : (
                      <>
                        {t("players")}: <span className="font-semibold">{confirmedPlayers}/{ev.maxPlayers}</span>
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
                  onSplit={(captains) => handleSplitTeams(ev.id, captains)}
                  onPayment={updateRegPayment}
                  onDelete={(regId) => setDeleteRegId(regId)}
                  onChanged={loadData}
                />
              )}

              {viewEvent?.id === ev.id && !ev.matchMode && (
                <div className="mt-4 border-t border-gray-700 pt-4">
                  <h4 className="text-white font-semibold mb-2">{t("participants")}</h4>
                  <div className="mb-3"><AddPlayer ev={ev} onAdded={loadData} /></div>
                  {ev.registrations.length === 0 ? (
                    <p className="text-white text-sm">{t("noRegistrations")}</p>
                  ) : (
                    <div className="overflow-x-auto -mx-6 px-6">
                    <table className="w-full text-sm min-w-[600px] [&_th]:px-2 [&_td]:px-2 [&_th]:whitespace-nowrap">
                      <thead>
                        <tr className="text-white text-left">
                          <th className="py-1">#</th>
                          <th className="py-1">{t("name")}</th>
                          <th className="py-1">{t("phoneCol")}</th>
                          <th className="py-1">{t("position")}</th>
                          <th className="py-1">{t("actions")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ev.registrations.map((r, i) => (
                          <tr key={r.id} className="text-white border-t border-gray-700">
                            <td className="py-1.5">{i + 1}</td>
                            <td className="py-1.5">{r.name}{r.invitedBy && <span className="block text-[11px] text-white">{t("invitedByShort")}: {r.invitedBy}</span>}</td>
                            <td className="py-1.5">{r.phone || "-"}</td>
                            <td className="py-1.5">
                              <span className={`px-2 py-0.5 rounded text-xs ${r.position === "goalkeeper" ? "bg-blue-800 text-blue-300" : "bg-gray-600 text-white"}`}>
                                {r.position === "goalkeeper" ? `🧤 ${t("goalkeeper")}` : `⚽ ${t("player")}`}
                              </span>
                            </td>
                            <td className="py-1.5">
                              <div className="flex gap-1 flex-wrap items-center">
                                <PaymentSelect status={r.status} paymentStatus={r.paymentStatus} onChange={(choice) => updateRegPayment(r.id, choice)} />
                                {r.status !== "cancelled" && <select value={r.status} onChange={(e) => updateRegStatus(r.id, e.target.value)}
                                  className={`px-2 py-0.5 rounded text-xs font-medium border-0 cursor-pointer ${
                                    r.status === "confirmed" ? "bg-green-700 text-white" :
                                    r.status === "registered" ? "bg-blue-700 text-white" :
                                    "bg-yellow-700 text-white"
                                  }`}>
                                  <option value="waiting">⏳ {t("waiting")}</option>
                                  <option value="registered">📋 {t("statusRegistered")}</option>
                                  <option value="confirmed">✓ {t("confirmed")}</option>
                                </select>}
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
        {events.length === 0 && <WhenLoaded><p className="text-white">{t("noEventsYet")}</p></WhenLoaded>}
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
function EventModal({ title, closeLabel, onClose, children }: {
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
            className="w-8 h-8 flex items-center justify-center text-white hover:text-white text-lg">✕</button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
