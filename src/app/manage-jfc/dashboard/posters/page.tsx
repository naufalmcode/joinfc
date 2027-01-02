"use client";

import { useEffect, useState } from "react";
import { id as idLocale } from "date-fns/locale";
import { WhenLoaded } from "@/components/LoadingBar";
import { useI18n } from "@/lib/i18n";
import { formatEventTime } from "@/lib/event-time";
import { matchup } from "@/lib/event-type";
import { useRefreshOnReturn } from "@/lib/use-refresh-on-return";
import PosterMaker from "../events/PosterMaker";
import type { EventItem } from "../events/types";

/** The poster maker, for whichever event is chosen here. */
export default function PostersPage() {
  const { t } = useI18n();
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [posterFor, setPosterFor] = useState<EventItem | null>(null);

  const load = () => fetch("/api/events").then((r) => r.json()).then((d) => d.data && setEvents(d.data)).catch(() => {});
  useEffect(() => { load(); }, []);
  useRefreshOnReturn(load);

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold text-white">{t("posterTitle")}</h1>
      <p className="text-sm text-white">{t("posterMenuHint")}</p>
      {!events && <WhenLoaded>{null}</WhenLoaded>}
      {events?.length === 0 && <p className="text-sm text-white">{t("posterNoEvents")}</p>}
      {posterFor && <PosterMaker ev={posterFor} onClose={() => setPosterFor(null)} />}
      <ul className="space-y-3">
        {events?.map((ev) => (
          <li key={ev.id} className="flex flex-wrap items-center gap-4 rounded-xl bg-gray-800 p-4">
            <div className="flex-1 min-w-[180px]">
              <p className="text-white font-semibold">{ev.title}</p>
              <p className="text-sm text-white">{matchup(ev.opponent, ev.title)}</p>
              <p className="text-sm text-white">{formatEventTime(ev.eventDate, ev.endDate, "yyyy/MM/dd", idLocale)}</p>
            </div>
            <button type="button" onClick={() => setPosterFor(ev)} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm">🖼️ {t("posterTitle")}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
