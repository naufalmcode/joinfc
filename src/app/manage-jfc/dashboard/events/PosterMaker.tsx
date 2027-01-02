"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { useI18n } from "@/lib/i18n";
import { toWib } from "@/lib/event-time";
import { parseResult, sideNames } from "@/lib/match-result";
import { parseTeamInfo } from "@/lib/team-info";
import { loadLogo } from "@/lib/team-canvas";
import { eventTypeName, eventTypeOf, INTERNAL, SPARRING } from "@/lib/event-type";
import { drawPoster, type Poster, type PosterPhoto } from "@/lib/poster-canvas";
import { POSTER_RESOLUTIONS, POSTER_SIZES, posterScale, type PosterLayout, type PosterResolution, type PosterSizeId } from "@/lib/poster-layout";
import PosterPhotos from "./PosterPhotos";
import PosterSponsors, { MAX_SPONSORS, type SponsorRow } from "./PosterSponsors";
import { loadImage } from "@/lib/read-image";
import { makeCutout, readCutout, toCanvas } from "@/lib/logo-image";
import { DEFAULT_CUTOUT } from "@/lib/remove-background";
import { loadFont } from "@/lib/poster-fonts";
import { NO_STYLES, PARTS, restyle, type Part, type PosterFont, type Writing, type Writings } from "@/lib/poster-style";
import { NO_OUTLINE, type Cutout, type Layer, type Outline } from "@/lib/poster-layers";
import CutoutControls from "./CutoutControls";
import OutlineControls from "./OutlineControls";
import WritingControls from "./WritingControls";
import PosterLayers from "./PosterLayers";
import type { EventItem } from "./types";

const ic = "w-full px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input";
const digits = (text: string) => text.replace(/\D/g, "").slice(0, 2);

const PART_KEYS = { title: "writingTitle", subtitle: "writingSubtitle", score: "writingScore", sides: "writingSides", scorers: "writingScorers", sponsors: "posterSponsors", hashtag: "writingHashtag" } as const;

const RESOLUTION_KEYS = { photo: "resolutionPhoto", "0.5": "resolutionSmall", "1": "resolutionNormal", "1.5": "resolutionLarge", "2": "resolutionLargest" } as const;
const SIZE_KEYS = { feed: "sizeFeed", square: "sizeSquare", story: "sizeStory", landscape: "sizeLandscape" } as const;

export default function PosterMaker({ ev, onClose }: { ev: EventItem; onClose: () => void }) {
  const { t } = useI18n();
  const saved = parseResult(ev.result);
  const eventType = eventTypeOf(ev.eventType, ev.opponent);
  const [kind, setKind] = useState(eventType);
  const [opponent, setOpponent] = useState(ev.opponent ?? "");
  const [home, setHome] = useState(String(saved?.home ?? ""));
  const [away, setAway] = useState(String(saved?.away ?? ""));
  const sparring = kind === "sparring" || !!ev.opponent;
  const [styles, setStyles] = useState<Writings>(NO_STYLES);
  /** The writing that is being changed. */
  const [part, setPart] = useState<Part | "all">("all");
  /** Goes up when a font has arrived, to draw the poster again with it. */
  const [fontsLoaded, setFontsLoaded] = useState(0);
  const [library, setLibrary] = useState<{ id: string; name: string; image: string; kind: string }[]>([]);
  const [logoId, setLogoId] = useState("");
  const [defaultLogo, setDefaultLogo] = useState<HTMLImageElement | null>(null);
  const [ownLogo, setOwnLogo] = useState<HTMLImageElement | null>(null);
  const [opponentLogo, setOpponentLogo] = useState<Cutout | null>(null);
  const [logoOutline, setLogoOutline] = useState<Outline>(NO_OUTLINE);
  const [layers, setLayers] = useState<Layer[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  /** Where in the dragged layer the pointer took hold. */
  const grab = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const [photos, setPhotos] = useState<PosterPhoto[]>([]);
  const [layout, setLayout] = useState<PosterLayout>("big");
  const [sizeId, setSizeId] = useState<PosterSizeId>("feed");
  const [resolution, setResolution] = useState<PosterResolution>("photo");
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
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
        .map(async (l, i) => {
          const logo = await loadImage(l.image);
          const cut = logo ? makeCutout(toCanvas(logo), { ...DEFAULT_CUTOUT, auto: false }) : undefined;
          return { id: i + 1, name: l.name, logo, cut };
        }));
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

  const writing = styles[part === "all" ? "title" : part];
  const changeWriting = (patch: Partial<Writing>) => setStyles((all) => restyle(all, part, patch));
  const fonts = [...new Set([...PARTS.map((x) => styles[x].font), ...layers.flatMap((l) => (l.type === "text" ? [l.font] : []))])].sort().join();
  useEffect(() => {
    let open = true;
    Promise.all(fonts.split(",").map((font) => loadFont(font as PosterFont))).then(() => { if (open) setFontsLoaded((n) => n + 1); });
    return () => { open = false; };
  }, [fonts]);

  // Redrawn whenever something changes; nothing is sent anywhere
  const poster = useMemo(() => {
    const teams = parseTeamInfo(ev.teamInfo, ev.teamCount);
    const { width, height } = POSTER_SIZES.find((x) => x.id === sizeId)!;
    const canvas = document.createElement("canvas");
    const content: Poster = {
      width, height, photos, layout, sponsors, sponsorLabel: t("posterSponsors"),
      title: `${eventTypeName(kind)} Match`.toUpperCase(),
      subtitle: `${format(toWib(ev.eventDate), "dd MMMM yyyy", { locale: idLocale })} · ${ev.location}`,
      sides: sideNames(sparring ? opponent.trim() || t("opponentUnknown") : null, teams, t("teamLabel")),
      score: [home, away],
      scorers: parseResult(ev.result)?.scorers ?? [],
      logo: ownLogo ?? defaultLogo, opponentLogo: sparring ? opponentLogo?.image ?? null : null, sparring, styles, logoOutline, layers,
    };
    return { canvas, boxes: drawPoster(canvas, content), content };
  }, [ev, kind, sparring, opponent, home, away, photos, layout, sizeId, sponsors, ownLogo, defaultLogo, opponentLogo, styles, logoOutline, layers, fontsLoaded, t]);

  useEffect(() => {
    const shown = preview.current!;
    shown.width = poster.canvas.width;
    shown.height = poster.canvas.height;
    shown.getContext("2d")!.drawImage(poster.canvas, 0, 0);
  }, [poster]);

  /** The pointer as a part of the poster. */
  function at(e: React.PointerEvent) {
    const box = preview.current!.getBoundingClientRect();
    return { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
  }
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  const moveLayer = (id: number, to: (l: Layer) => { x: number; y: number }) =>
    setLayers((list) => list.map((l) => (l.id === id ? { ...l, ...to(l) } : l)));

  const scaleOf = (choice: PosterResolution) => posterScale(choice, layout,
    photos.map(({ image, zoom, x, y }) => ({ width: image.width, height: image.height, zoom, x, y })), poster.content.width, poster.content.height);

  /** The preview has the usual size; the file is drawn again in the chosen one. */
  async function download() {
    setSaving(true);
    setFailed(false);
    const canvas = document.createElement("canvas");
    drawPoster(canvas, poster.content, scaleOf(resolution));
    const file = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
    if (file) {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = `poster-${ev.title.replace(/[^\p{L}\p{N}]+/gu, "-")}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    }
    setFailed(!file);
    setSaving(false);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 overflow-y-auto p-4" role="dialog" aria-modal="true" aria-label={t("posterTitle")}>
      <div className="max-w-md mx-auto mt-6 bg-gray-800 rounded-xl p-5 space-y-3">
        <h2 className="text-white font-bold text-lg">{t("posterTitle")}</h2>
        <div>
          <p className="text-white text-sm mb-1">{t("posterOwnLogo")}</p>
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
        <label className="block text-white text-sm">{t("posterKind")}
          <select value={kind} onChange={(e) => setKind(e.target.value)} className={`${ic} mt-1`}>
            {[...new Set([SPARRING, INTERNAL, eventType])].map((type) => <option key={type} value={type}>{eventTypeName(type)}</option>)}
          </select>
        </label>
        <label className="block text-white text-sm">{t("posterSize")}
          <select value={sizeId} onChange={(e) => setSizeId(e.target.value as PosterSizeId)} className={`${ic} mt-1`}>
            {POSTER_SIZES.map((x) => <option key={x.id} value={x.id}>{t(SIZE_KEYS[x.id])} ({x.width}×{x.height})</option>)}
          </select>
        </label>
        <label className="block text-white text-sm">{t("resolution")}
          <select value={resolution} onChange={(e) => setResolution(e.target.value as PosterResolution)} className={`${ic} mt-1`}>
            {POSTER_RESOLUTIONS.map((r) => {
              const scale = scaleOf(r);
              return <option key={r} value={r}>{t(RESOLUTION_KEYS[r])} ({Math.round(poster.content.width * scale)}×{Math.round(poster.content.height * scale)})</option>;
            })}
          </select>
        </label>
        {sparring && (
          <>
            <label className="block text-white text-sm">{t("opponentLabel")}
              <input value={opponent} onChange={(e) => setOpponent(e.target.value)} maxLength={60} className={`${ic} mt-1`} />
            </label>
            <label className="block text-white text-sm">{t("posterOpponentLogo")}
              <input type="file" accept="image/*" className={`${ic} mt-1`}
                onChange={async (e) => setOpponentLogo(await readCutout(e.target.files?.[0]))} />
            </label>
            {opponentLogo && <CutoutControls cut={opponentLogo} onChange={setOpponentLogo} />}
          </>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-white text-sm">{t("posterScoreLeft")}
            <input value={home} onChange={(e) => setHome(digits(e.target.value))} inputMode="numeric" className={`${ic} mt-1`} />
          </label>
          <label className="block text-white text-sm">{t("posterScoreRight")}
            <input value={away} onChange={(e) => setAway(digits(e.target.value))} inputMode="numeric" className={`${ic} mt-1`} />
          </label>
        </div>
        <PosterPhotos photos={photos} onChange={setPhotos} layout={layout} onLayout={setLayout} />
        <PosterSponsors sponsors={sponsors} onChange={setSponsors} />
        <fieldset className="min-w-0 space-y-3 rounded-lg border border-gray-600 p-3">
          <legend className="px-1 text-white text-sm">{t("writingsTitle")}</legend>
          <label className="block text-white text-xs">{t("writingWhich")}
            <select value={part} onChange={(e) => setPart(e.target.value as Part | "all")} className={`${ic} mt-1`}>
              <option value="all">{t("writingAll")}</option>
              {PARTS.map((x) => <option key={x} value={x}>{t(PART_KEYS[x])}</option>)}
            </select>
          </label>
          <WritingControls value={writing} onChange={changeWriting}>
            <label className="flex items-center gap-2 text-white text-xs">
              <span className="w-28 shrink-0">{t("layerSize")}</span>
              <input type="range" min={0.5} max={1.8} step={0.05} value={writing.size} className="flex-1 min-w-0" onChange={(e) => changeWriting({ size: Number(e.target.value) })} />
              <span className="w-10 text-right">{Math.round(writing.size * 100)}%</span>
            </label>
          </WritingControls>
          {styles !== NO_STYLES && (
            <button type="button" onClick={() => setStyles(NO_STYLES)} className="h-10 px-3 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm">{t("writingReset")}</button>
          )}
        </fieldset>
        <OutlineControls label={t("outlineLogo")} value={logoOutline} onChange={setLogoOutline} />
        <PosterLayers layers={layers} onChange={setLayers} selected={selected} onSelect={setSelected} />
        <p className="text-white text-xs">{t("posterHint")}</p>
        <div className="relative">
          <canvas ref={preview} role="img" aria-label={t("posterTitle")} className="block w-full rounded-lg" />
          {/* Only these take the finger, so the rest of the poster still scrolls the page */}
          {poster.boxes.map((box, i) => (
            <button key={box.id} type="button" aria-label={`${t("layerDrag")} ${i + 1}`}
              style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` }}
              className={`absolute touch-none cursor-move rounded ${selected === box.id ? "border-2 border-dashed border-yellow-300" : "border border-dashed border-white/40"}`}
              onPointerDown={(e) => {
                const layer = layers.find((l) => l.id === box.id)!;
                const p = at(e);
                grab.current = { id: box.id, dx: layer.x - p.x, dy: layer.y - p.y };
                e.currentTarget.setPointerCapture(e.pointerId);
                setSelected(box.id);
              }}
              onPointerMove={(e) => {
                const held = grab.current;
                if (held?.id !== box.id) return;
                const p = at(e);
                moveLayer(box.id, () => ({ x: clamp(p.x + held.dx), y: clamp(p.y + held.dy) }));
              }}
              onPointerUp={() => { grab.current = null; }}
              onPointerCancel={() => { grab.current = null; }}
              onKeyDown={(e) => {
                const step: Record<string, [number, number]> = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] };
                if (!step[e.key]) return;
                e.preventDefault();
                moveLayer(box.id, (l) => ({ x: clamp(l.x + step[e.key][0]), y: clamp(l.y + step[e.key][1]) }));
              }} />
          ))}
        </div>
        {failed && <p role="alert" className="text-red-400 text-sm">{t("resolutionFailed")}</p>}
        <button type="button" onClick={download} disabled={saving}
          className="disabled:opacity-50 block w-full text-center px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">📥 {t(saving ? "loading" : "posterDownload")}</button>
        <button type="button" onClick={onClose} className="w-full px-4 py-2 rounded-lg bg-gray-700 text-white text-sm">{t("close")}</button>
      </div>
    </div>
  );
}
