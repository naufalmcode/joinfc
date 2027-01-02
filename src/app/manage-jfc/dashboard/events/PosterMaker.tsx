"use client";

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { useI18n } from "@/lib/i18n";
import { toWib } from "@/lib/event-time";
import { parseResult, sideNames } from "@/lib/match-result";
import { parseTeamInfo } from "@/lib/team-info";
import { loadLogo } from "@/lib/team-canvas";
import { drawPoster, type PosterPhoto } from "@/lib/poster-canvas";
import { POSTER_SIZES, type PosterLayout, type PosterSizeId } from "@/lib/poster-layout";
import PosterPhotos from "./PosterPhotos";
import PosterSponsors, { MAX_SPONSORS, type SponsorRow } from "./PosterSponsors";
import { loadImage } from "@/lib/read-image";
import { prepareLogo } from "@/lib/logo-image";
import type { EventItem } from "./types";

const ic = "w-full px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input";
const digits = (text: string) => text.replace(/\D/g, "").slice(0, 2);

const TEXT_COLOR = "#ffffff";
const HASHTAG_COLOR = "#4ade80";

const SIZE_KEYS = { feed: "sizeFeed", square: "sizeSquare", story: "sizeStory", landscape: "sizeLandscape" } as const;

export default function PosterMaker({ ev, onClose }: { ev: EventItem; onClose: () => void }) {
  const { t } = useI18n();
  const saved = parseResult(ev.result);
  const [kind, setKind] = useState<"sparring" | "internal">(ev.opponent ? "sparring" : "internal");
  const [opponent, setOpponent] = useState(ev.opponent ?? "");
  const [home, setHome] = useState(String(saved?.home ?? ""));
  const [away, setAway] = useState(String(saved?.away ?? ""));
  const sparring = kind === "sparring";
  const [color, setColor] = useState(TEXT_COLOR);
  const [accent, setAccent] = useState(HASHTAG_COLOR);
  const [library, setLibrary] = useState<{ id: string; name: string; image: string; kind: string }[]>([]);
  const [logoId, setLogoId] = useState("");
  const [defaultLogo, setDefaultLogo] = useState<HTMLImageElement | null>(null);
  const [ownLogo, setOwnLogo] = useState<HTMLImageElement | null>(null);
  const [opponentLogo, setOpponentLogo] = useState<HTMLImageElement | null>(null);
  const [photos, setPhotos] = useState<PosterPhoto[]>([]);
  const [layout, setLayout] = useState<PosterLayout>("big");
  const [sizeId, setSizeId] = useState<PosterSizeId>("feed");
  const [sponsors, setSponsors] = useState<SponsorRow[]>([]);

  useEffect(() => {
    Promise.all([loadLogo(), document.fonts.ready]).then(([image]) => setDefaultLogo(image));
    let open = true;
    async function loadSaved() {
      const d = await (await fetch("/api/logos")).json();
      if (!d.success) return;
      const saved: { id: string; name: string; image: string; kind: string }[] = d.data;
      // Saved sponsors are filled in at once; they can still be changed or removed
      const rows = await Promise.all(saved.filter((l) => l.kind === "sponsor").slice(0, MAX_SPONSORS)
        .map(async (l, i) => ({ id: i + 1, name: l.name, logo: await loadImage(l.image) })));
      if (!open) return;
      setLibrary(saved.filter((l) => l.kind !== "sponsor"));
      setSponsors((list) => [...rows, ...list].slice(0, MAX_SPONSORS));
    }
    loadSaved().catch(() => {});
    return () => { open = false; };
  }, []);

  /** One of Join FC's own logos from the Logo menu; the built-in one otherwise. */
  async function chooseLogo(id: string) {
    setLogoId(id);
    const chosen = library.find((l) => l.id === id);
    setOwnLogo(chosen ? await loadImage(chosen.image) : null);
  }

  // Redrawn whenever something changes; nothing is sent anywhere
  const poster = useMemo(() => {
    const teams = parseTeamInfo(ev.teamInfo, ev.teamCount);
    const { width, height } = POSTER_SIZES.find((x) => x.id === sizeId)!;
    return drawPoster({
      width, height, photos, layout, sponsors, sponsorLabel: t("posterSponsors"),
      title: `${sparring ? "Sparing" : "Internal"} Match`.toUpperCase(),
      subtitle: `${format(toWib(ev.eventDate), "dd MMMM yyyy", { locale: idLocale })} · ${ev.location}`,
      sides: sideNames(sparring ? opponent.trim() || t("opponentUnknown") : null, teams, t("teamLabel")),
      score: [home, away],
      scorers: parseResult(ev.result)?.scorers ?? [],
      logo: ownLogo ?? defaultLogo, opponentLogo: sparring ? opponentLogo : null, sparring, color, accent,
    });
  }, [ev, sparring, opponent, home, away, photos, layout, sizeId, sponsors, ownLogo, defaultLogo, opponentLogo, color, accent, t]);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 overflow-y-auto p-4" role="dialog" aria-modal="true" aria-label={t("posterTitle")}>
      <div className="max-w-md mx-auto mt-6 bg-gray-800 rounded-xl p-5 space-y-3">
        <h2 className="text-white font-bold text-lg">{t("posterTitle")}</h2>
        <div>
          <p className="text-gray-300 text-sm mb-1">{t("posterOwnLogo")}</p>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {[{ id: "", name: t("posterDefaultLogo"), image: "/logo-joinfc.png" }, ...library].map((l) => (
              <button key={l.id} type="button" onClick={() => chooseLogo(l.id)} aria-pressed={logoId === l.id}
                className={`flex flex-col items-center gap-1 p-2 rounded-lg border-2 ${logoId === l.id ? "border-green-500 bg-gray-700" : "border-transparent bg-gray-700/50 hover:bg-gray-700"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a data URL or the built-in logo */}
                <img src={l.image} alt="" className="h-14 w-full object-contain" />
                <span className="text-xs text-white text-center break-words">{l.name}</span>
              </button>
            ))}
          </div>
        </div>
        <label className="block text-gray-300 text-sm">{t("posterKind")}
          <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={`${ic} mt-1`}>
            <option value="sparring">Sparing</option>
            <option value="internal">Internal</option>
          </select>
        </label>
        <label className="block text-gray-300 text-sm">{t("posterSize")}
          <select value={sizeId} onChange={(e) => setSizeId(e.target.value as PosterSizeId)} className={`${ic} mt-1`}>
            {POSTER_SIZES.map((x) => <option key={x.id} value={x.id}>{t(SIZE_KEYS[x.id])} ({x.width}×{x.height})</option>)}
          </select>
        </label>
        {sparring && (
          <>
            <label className="block text-gray-300 text-sm">{t("opponentLabel")}
              <input value={opponent} onChange={(e) => setOpponent(e.target.value)} maxLength={60} className={`${ic} mt-1`} />
            </label>
            <label className="block text-gray-300 text-sm">{t("posterOpponentLogo")}
              <input type="file" accept="image/*" className={`${ic} mt-1`}
                onChange={async (e) => {
                  const url = await prepareLogo(e.target.files?.[0]);
                  setOpponentLogo(url ? await loadImage(url) : null);
                }} />
            </label>
          </>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-gray-300 text-sm">{t("posterScoreLeft")}
            <input value={home} onChange={(e) => setHome(digits(e.target.value))} inputMode="numeric" className={`${ic} mt-1`} />
          </label>
          <label className="block text-gray-300 text-sm">{t("posterScoreRight")}
            <input value={away} onChange={(e) => setAway(digits(e.target.value))} inputMode="numeric" className={`${ic} mt-1`} />
          </label>
        </div>
        <PosterPhotos photos={photos} onChange={setPhotos} layout={layout} onLayout={setLayout} />
        <PosterSponsors sponsors={sponsors} onChange={setSponsors} />
        <div className="flex flex-wrap items-end gap-4">
          <label className="text-gray-300 text-sm">{t("posterTextColor")}
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="block mt-1 h-10 w-16 bg-gray-700 rounded cursor-pointer" />
          </label>
          <label className="text-gray-300 text-sm">{t("posterHashtagColor")}
            <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="block mt-1 h-10 w-16 bg-gray-700 rounded cursor-pointer" />
          </label>
          {(color !== TEXT_COLOR || accent !== HASHTAG_COLOR) && (
            <button type="button" onClick={() => { setColor(TEXT_COLOR); setAccent(HASHTAG_COLOR); }} className="pb-2 text-blue-400 text-sm underline">{t("posterColorReset")}</button>
          )}
        </div>
        <p className="text-gray-400 text-xs">{t("posterHint")}</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- made in the browser */}
        <img src={poster} alt={t("posterTitle")} className="w-full rounded-lg" />
        <a href={poster} download={`poster-${ev.title.replace(/[^\p{L}\p{N}]+/gu, "-")}.png`}
          className="block text-center px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">📥 {t("posterDownload")}</a>
        <button type="button" onClick={onClose} className="w-full px-4 py-2 rounded-lg bg-gray-700 text-white text-sm">{t("close")}</button>
      </div>
    </div>
  );
}
