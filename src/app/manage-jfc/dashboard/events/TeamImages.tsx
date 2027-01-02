"use client";

import { useState } from "react";
import { id as idLocale } from "date-fns/locale";
import { useI18n } from "@/lib/i18n";
import { formatEventTime } from "@/lib/event-time";
import { futsalTurns, paidOrder } from "@/lib/formations";
import { layoutTeam } from "@/lib/pitch-layout";
import { shirtNumbers } from "@/lib/shirt-numbers";
import { drawFormation, drawList, loadLogo } from "@/lib/team-canvas";
import { goalkeeperPosition, parseMatchPositions } from "@/lib/team-split";
import type { TeamInfo } from "@/lib/team-info";
import type { EventItem } from "./types";

const fileName = (...parts: string[]) =>
  parts.map((p) => p.replace(/[\\/:*?"<>|\s]+/g, "-").replace(/^[-.]+|[-.]+$/g, "")).filter(Boolean).join("-") + ".png";

function download(image: { file: string; url: string }) {
  const a = document.createElement("a");
  a.href = image.url;
  a.download = image.file;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Pictures of the teams to share: one per team, plus a list when there are several. */
export default function TeamImages({ ev, teams }: { ev: EventItem; teams: TeamInfo[] }) {
  const { t } = useI18n();
  const [images, setImages] = useState<{ file: string; url: string; title: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const count = teams.length > 1 ? teams.length + 1 : teams.length;

  async function create() {
    const [logo] = await Promise.all([loadLogo(), document.fonts.ready]);
    const positions = parseMatchPositions(ev.matchPositions);
    const goalkeeperId = goalkeeperPosition(positions)?.id;
    const ordered = paidOrder(ev.registrations.filter((r) => r.status !== "cancelled"));
    const subtitle = `${formatEventTime(ev.eventDate, ev.endDate, "EEEE, dd MMMM yyyy", idLocale)} · ${ev.location}`;
    const members = teams.map((team, i) => {
      const own = ordered.filter((r) => r.teamNumber === i + 1);
      const numbers = shirtNumbers(positions, own, team.numbers);
      return own.map((r) => ({ ...r, captain: r.id === team.captain, number: numbers.get(r.id)! }));
    });

    const made = teams.map((team, i) => {
      const { spots, turns } = layoutTeam(positions, members[i], ev.gameType);
      return {
        title: team.name,
        file: fileName(ev.title, String(i + 1), team.name),
        url: drawFormation({
          logo, title: ev.title, subtitle, team: team.name, color: team.color, spots,
          turns: turns.map((name, n) => `${t("turnLabel")} ${n + 1}: ${name}`),
          emptyLabel: t("emptySpot"),
        }),
      };
    });
    if (teams.length > 1) {
      const waiting = ordered.filter((r) => r.status === "waiting").map((r) => r.name);
      made.push({
        title: t("allPlayers"),
        file: fileName(ev.title, t("allPlayers")),
        url: drawList({
          logo,
          title: ev.title,
          subtitle,
          teams: teams.map((team, i) => {
            const { turns } = futsalTurns(members[i].filter((r) => r.assignedPosition !== goalkeeperId));
            const order = (id: string | null) => { const n = positions.findIndex((p) => p.id === id); return n < 0 ? positions.length : n; };
            const rows = [...members[i]].sort((a, b) => order(a.assignedPosition) - order(b.assignedPosition) || a.number - b.number).map((r) => {
              const turn = ev.gameType === "futsal" ? turns.indexOf(r) : -1;
              return {
                number: r.number,
                name: r.name,
                captain: r.captain,
                label: turn >= 0 ? `${t("turnLabel")} ${turn + 1}` : positions.find((p) => p.id === r.assignedPosition)?.name ?? "?",
              };
            });
            return { ...team, rows };
          }),
          waiting: waiting.length > 0 ? `${t("waitingListLabel")}: ${waiting.join(", ")}` : null,
        }),
      });
    }
    setImages(made);
  }

  async function downloadAll() {
    setBusy(true);
    for (const image of images) {
      download(image);
      // Browsers drop downloads that start at the same moment
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    setBusy(false);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {images.length === 0 ? (
          <button type="button" onClick={create} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium">
            🖼️ {t("createImages")} ({count} PNG)
          </button>
        ) : (
          <button type="button" onClick={downloadAll} disabled={busy}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
            📥 {t("downloadAllImages")} ({images.length} PNG)
          </button>
        )}
      </div>
      {images.length > 0 && (
        <>
          <p className="text-gray-400 text-xs mt-2">{t("imagesHint")}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3">
            {images.map((image) => (
              <div key={image.file} className="bg-gray-700/60 rounded-lg p-2 flex flex-col gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- made in the browser */}
                <img src={image.url} alt={image.title} className="w-full rounded" />
                <button type="button" onClick={() => download(image)}
                  className="mt-auto px-2 py-1 bg-gray-600 hover:bg-gray-500 text-white rounded text-xs truncate">📥 {image.title}</button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
