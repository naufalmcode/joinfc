"use client";

import { useEffect, useState } from "react";
import { id as idLocale } from "date-fns/locale";
import { WhenLoaded } from "@/components/LoadingBar";
import { useI18n } from "@/lib/i18n";
import { currentEvent, formatEventTime } from "@/lib/event-time";
import { useRefreshOnReturn } from "@/lib/use-refresh-on-return";
import PosterMaker from "../events/PosterMaker";
import type { EventItem } from "../events/types";

/** The poster maker, opened straight away for the next event. */
export default function PostersPage() {
  const { t } = useI18n();
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [eventId, setEventId] = useState<string | null>(null);

  const load = () => fetch("/api/events").then((r) => r.json()).then((d) => {
    if (!d.data) return;
    setEvents(d.data);
    setEventId((id) => id ?? currentEvent<EventItem>(d.data)?.id ?? null);
  }).catch(() => {});
  useEffect(() => { load(); }, []);
  useRefreshOnReturn(load);

  const ev = events?.find((e) => e.id === eventId);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-white">{t("posterTitle")}</h1>
      <p className="text-sm text-white">{t("posterMenuHint")}</p>
      {!events && <WhenLoaded>{null}</WhenLoaded>}
      {events?.length === 0 && <p className="text-sm text-white">{t("posterNoEvents")}</p>}
      {ev && (
        <PosterMaker key={ev.id} ev={ev} source={
          <label className="block text-white text-sm">{t("posterFromEvent")}
            <select value={ev.id} onChange={(e) => setEventId(e.target.value)} className="mt-1 w-full px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input">
              {events!.map((e) => <option key={e.id} value={e.id}>{e.title} · {formatEventTime(e.eventDate, e.endDate, "yyyy/MM/dd", idLocale)}</option>)}
            </select>
          </label>
        } />
      )}
    </div>
  );
}
