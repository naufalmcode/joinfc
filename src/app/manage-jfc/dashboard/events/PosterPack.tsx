"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import LoadingBar from "@/components/LoadingBar";
import { eventTypeOf } from "@/lib/event-type";
import { parseResult } from "@/lib/match-result";
import { drawPoster } from "@/lib/poster-canvas";
import { loadFont } from "@/lib/poster-fonts";
import { POSTER_SIZES } from "@/lib/poster-layout";
import { NO_OUTLINE } from "@/lib/poster-layers";
import { NO_STYLES, PARTS } from "@/lib/poster-style";
import { loadLogo } from "@/lib/team-canvas";
import PictureGrid, { pictureFile, type Picture } from "./PictureGrid";
import { posterWords, savedLogos } from "./poster-base";
import { namedTeams, teamPictures } from "./team-pictures";
import type { EventItem } from "./types";

type Translate = ReturnType<typeof useI18n>["t"];

/** The match poster as the poster maker first shows it: no photos, the built-in logo. */
async function matchPoster(ev: EventItem, t: Translate): Promise<Picture> {
  const [logo, { sponsors }] = await Promise.all([
    loadLogo(),
    savedLogos().catch(() => ({ sponsors: [] })),
    ...PARTS.map((part) => loadFont(NO_STYLES[part].font)),
    document.fonts.ready,
  ]);
  const { width, height } = POSTER_SIZES[0];
  const result = parseResult(ev.result);
  const canvas = document.createElement("canvas");
  drawPoster(canvas, {
    width, height, photos: [], layout: "big", sponsors, sponsorLabel: t("posterSponsors"),
    ...posterWords(ev, eventTypeOf(ev.eventType, ev.opponent), ev.opponent ?? "", t),
    score: [String(result?.home ?? ""), String(result?.away ?? "")],
    scorers: result?.scorers ?? [],
    logo, opponentLogo: null, styles: NO_STYLES, logoOutline: NO_OUTLINE, layers: [],
  });
  return { title: t("posterPackMatch"), file: pictureFile("poster", ev.title), url: canvas.toDataURL("image/png") };
}

/** Everything to share for one event, made in one go. */
export default function PosterPack({ ev, onClose }: { ev: EventItem; onClose: () => void }) {
  const { t } = useI18n();
  // Made once, from what was there when it was opened
  const [opened] = useState(() => ({ ev, t }));
  const [images, setImages] = useState<Picture[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let open = true;
    const { ev, t } = opened;
    Promise.all([matchPoster(ev, t), teamPictures(ev, namedTeams(ev, t), t)])
      .then(([poster, teams]) => { if (open) setImages([poster, ...teams]); })
      .catch(() => { if (open) setFailed(true); });
    return () => { open = false; };
  }, [opened]);

  const split = ev.registrations.some((r) => r.status !== "cancelled" && r.teamNumber !== null);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 overflow-y-auto p-4" role="dialog" aria-modal="true" aria-label={t("posterTitle")}>
      <div className="max-w-2xl mx-auto mt-6 bg-gray-800 rounded-xl p-5 space-y-3">
        <h2 className="text-white font-bold text-lg">{t("posterTitle")} · {ev.title}</h2>
        <p className="text-white text-sm">{t("posterPackHint")}</p>
        {ev.matchMode && !split && <p className="text-yellow-300 text-sm">{t("posterPackNoTeams")}</p>}
        {failed ? <p role="alert" className="text-red-400 text-sm">{t("resolutionFailed")}</p>
          : images ? <PictureGrid images={images} /> : <LoadingBar />}
        <button type="button" onClick={onClose} className="w-full px-4 py-2 rounded-lg bg-gray-700 text-white text-sm">{t("close")}</button>
      </div>
    </div>
  );
}
