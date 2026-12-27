"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { buildGuide, guideText, type Point, type SceneKey, type Zone } from "@/lib/position-guide";
import type { MatchPosition } from "@/lib/team-split";

const SCENE_MS = 5000;
// The drawing is 100 wide and 140 high, with the own goal at the bottom
const at = ([x, y]: Point) => ({ transform: `translate(${x * 100}px, ${140 - y * 140}px)` });
const MOVE = "transition-transform duration-[1600ms] ease-in-out motion-reduce:transition-none";

const TITLES = {
  area: "guideArea", defend: "guideDefend", attack: "guideAttack", stray: "guideStray",
  punished: "guidePunished", back: "guideBack", safe: "guideSafe",
} as const satisfies Record<SceneKey, string>;

const ZONE_COLOR = { normal: "#facc15", danger: "#ef4444", safe: "#4ade80" };

function ZoneRect({ zone, color, faint, blink }: { zone: Zone; color: string; faint?: boolean; blink?: boolean }) {
  return (
    <rect x={zone.left * 100 + 1} y={140 - zone.to * 140 + 1} width={(zone.right - zone.left) * 100 - 2} height={(zone.to - zone.from) * 140 - 2} rx={2}
      fill={color} fillOpacity={faint ? 0.12 : 0.32} stroke={color} strokeOpacity={faint ? 0.5 : 1} strokeWidth={0.7} strokeDasharray={faint ? "2 2" : undefined}
      className={blink ? "animate-pulse motion-reduce:animate-none" : undefined} />
  );
}

/** Animated board that shows the area and tasks of one position. Only render it in the browser. */
export default function PositionGuide({ positions, positionId, gameType }: {
  positions: MatchPosition[];
  positionId: string;
  gameType: string | null;
}) {
  const { t, locale } = useI18n();
  const guide = buildGuide(positions, positionId, gameType);
  const [index, setIndex] = useState(0);
  // People who asked their phone for less motion step through still pictures
  const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const last = (guide?.scenes.length ?? 1) - 1;

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (index < last) setIndex(index + 1);
      else setPlaying(false);
    }, SCENE_MS);
    return () => clearTimeout(timer);
  }, [playing, index, last]);

  if (!guide) return null;
  const scene = guide.scenes[index];
  const rotates = guide.role === "pemain" && gameType === "futsal";
  const title = scene.key === "attack" && rotates ? t("guideRotate") : t(TITLES[scene.key]);
  const shared = guide.zones.length > 1;

  function show(next: number) {
    setPlaying(false);
    setIndex(next);
  }

  return (
    <div className="text-left">
      <svg viewBox="-2 -5 104 150" className="w-full max-w-xs mx-auto block rounded-lg" role="img" aria-label={title}>
        <rect x={-2} y={-5} width={104} height={150} fill="#14532d" />
        {Array.from({ length: 10 }, (_, i) => <rect key={i} x={0} y={i * 14} width={100} height={14} fill={i % 2 ? "#15803d" : "#167f3e"} />)}
        <g fill="none" stroke="#ffffff" strokeOpacity={0.6} strokeWidth={0.6}>
          <rect x={0} y={0} width={100} height={140} />
          <path d="M0 70H100M22 0V20H78V0M22 140V120H78V140" />
          <circle cx={50} cy={70} r={12} />
          <path d="M40 0V-3H60V0M40 140V143H60V140" strokeWidth={1.2} strokeOpacity={1} />
        </g>
        {guide.zones.slice(1).map((z, i) => <ZoneRect key={i} zone={z} color={ZONE_COLOR.normal} faint />)}
        <ZoneRect zone={guide.zones[0]} color={ZONE_COLOR[scene.zone]} blink={scene.zone === "danger"} />

        {scene.mates.map((p, i) => (
          <g key={`m${i}`} style={at(p)} className={MOVE}><circle r={3.2} fill="#3b82f6" stroke="#fff" strokeWidth={0.6} /></g>
        ))}
        {scene.foes.map((p, i) => (
          <g key={`f${i}`} style={at(p)} className={MOVE}><path d="M0 -4L4 3.2H-4Z" fill="#dc2626" stroke="#fff" strokeWidth={0.6} /></g>
        ))}
        <g style={at(scene.me)} className={MOVE}>
          <circle r={4.6} fill="#facc15" stroke="#111827" strokeWidth={0.9} />
          <text y={-6.4} textAnchor="middle" fontSize={5} fontWeight={700} fill="#fff" stroke="#111827" strokeWidth={1.2} paintOrder="stroke">{t("guideYou")}</text>
        </g>
        <g style={at(scene.ball)} className={MOVE}><circle r={1.7} fill="#fff" stroke="#111827" strokeWidth={0.6} /></g>
      </svg>

      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-2 text-xs text-gray-300" aria-hidden="true">
        <span><span className="text-yellow-400">●</span> {t("guideYou")}</span>
        <span><span className="text-blue-500">●</span> {t("guideMate")}</span>
        <span><span className="text-red-500">▲</span> {t("guideFoe")}</span>
        <span>⚪ {t("guideBall")}</span>
      </div>

      {/* Room for the longest text, so that the buttons stay where they are */}
      <div aria-live="polite" className={`mt-3 rounded-lg p-3 min-h-28 ${scene.zone === "danger" ? "bg-red-900/50" : scene.zone === "safe" ? "bg-green-900/50" : "bg-gray-700"}`}>
        <p className={`font-bold ${scene.zone === "danger" ? "text-red-300" : scene.zone === "safe" ? "text-green-300" : "text-white"}`}>{title}</p>
        <p className="text-sm text-gray-200 mt-1">{guideText(guide.role, scene.key, locale)}</p>
        {shared && scene.key === "area" && <p className="text-xs text-yellow-200 mt-1">{t("guideShared").replace("{n}", String(guide.zones.length))}</p>}
      </div>

      <div className="flex items-center justify-center gap-1 mt-3">
        {guide.scenes.map((s, i) => (
          <button key={s.key} type="button" onClick={() => show(i)} aria-label={`${i + 1}. ${t(TITLES[s.key])}`} aria-current={i === index}
            className="p-1.5"><span className={`block w-3 h-3 rounded-full ${i === index ? "bg-yellow-400" : "bg-gray-600"}`} /></button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 mt-2">
        <button type="button" onClick={() => show(index - 1)} disabled={index === 0} className="py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm disabled:opacity-40">← {t("guidePrevious")}</button>
        <button type="button" onClick={() => { if (!playing && index === last) setIndex(0); setPlaying(!playing); }}
          className="py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium">
          {playing ? `⏸ ${t("guidePause")}` : index === last ? `↻ ${t("guideReplay")}` : `▶ ${t("guidePlay")}`}
        </button>
        <button type="button" onClick={() => show(index + 1)} disabled={index === last} className="py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm disabled:opacity-40">{t("guideNext")} →</button>
      </div>
    </div>
  );
}
