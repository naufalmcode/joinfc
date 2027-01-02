"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import RollingBall from "@/components/RollingBall";
import { film } from "@/lib/match-engine";
import type { Point, Step, Zone } from "@/lib/position-guide";

/** One sentence, and one duty, for every step. */
export interface Chapter { key: string; title: string; steps: Step[]; texts: string[]; duties?: string[]; note?: ReactNode }

// The drawing is 100 wide and 140 high, with the own goal at the bottom
const px = ([x, y]: Point): Point => [x * 100, 140 - y * 140];
const at = (p: Point) => ({ transform: `translate(${px(p)[0]}px, ${px(p)[1]}px)` });
/** Half the width of the ball. */
const BALL = 3.4;
const ZONE_COLOR = { normal: "#facc15", danger: "#ef4444", safe: "#4ade80" };
/** Long enough to watch the movement and read its sentence. */
const readingTime = (text: string) => Math.max(3600, 1700 + text.length * 38);

function ZoneRect({ zone, color, faint, blink }: { zone: Zone; color: string; faint?: boolean; blink?: boolean }) {
  return (
    <rect x={zone.left * 100 + 1} y={140 - zone.to * 140 + 1} width={(zone.right - zone.left) * 100 - 2} height={(zone.to - zone.from) * 140 - 2} rx={2}
      fill={color} fillOpacity={faint ? 0.12 : 0.32} stroke={color} strokeOpacity={faint ? 0.5 : 1} strokeWidth={0.7} strokeDasharray={faint ? "2 2" : undefined}
      className={blink ? "animate-pulse" : undefined} />
  );
}

/** From where somebody was to where they go; nothing for a tiny movement. */
function Arrow({ from, to, color, dashed }: { from: Point; to: Point; color: string; dashed?: boolean }) {
  const [x1, y1] = px(from);
  const [x2, y2] = px(to);
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 7) return null;
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return (
    <g transform={`translate(${x1} ${y1}) rotate(${angle})`} opacity={0.9}>
      <path d={`M0 0H${length - 5}`} stroke={color} strokeWidth={1.3} strokeDasharray={dashed ? "2.5 1.8" : undefined} />
      <path d={`M${length - 2} 0l-4.5 -2.4v4.8z`} fill={color} />
    </g>
  );
}

/** Plays chapters of movements with one sentence each. Only render it in the browser. */
export default function AnimatedBoard({ chapters, zones = [], labels = [] }: { chapters: Chapter[]; zones?: Zone[]; labels?: string[] }) {
  const { t } = useI18n();
  const [[chapter, index], setPlace] = useState<[number, number]>([0, 0]);
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(false);
  const board = useRef<SVGSVGElement>(null);
  /** Where a finger or the mouse went down, to tell a swipe. */
  const swipe = useRef<number | null>(null);

  const { steps: story, texts, duties, title, note } = chapters[chapter];
  const steps = useMemo(() => film(story), [story]);
  const line = steps[index].line;
  const text = texts[line];
  /** The last picture of every sentence, which the buttons go to. */
  const stops = steps.flatMap((s, i) => (steps[i + 1]?.line === s.line ? [] : [i]));
  // Until the ball has moved, a player still has the task from before
  const duty = duties?.[stops.includes(index) ? line : line - 1];
  const atStart = chapter === 0 && index === 0;
  const atEnd = chapter === chapters.length - 1 && index === steps.length - 1;

  const running = playing && visible;
  /** A sentence takes the time to read it, shared by its pictures. */
  const time = (i: number) => readingTime(texts[steps[i].line] + (duties?.[steps[i].line] ?? "")) / steps.filter((s) => s.line === steps[i].line).length;
  const duration = time(index);
  const passedTime = steps.slice(0, index).reduce((sum, _, i) => sum + time(i), 0);
  const total = steps.reduce((sum, _, i) => sum + time(i), 0);

  // Nothing plays while it is scrolled out of sight
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.6 });
    if (board.current) observer.observe(board.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      if (atEnd) setPlaying(false);
      else setPlace(index < steps.length - 1 ? [chapter, index + 1] : [chapter + 1, 0]);
    }, duration);
    return () => clearTimeout(timer);
  }, [running, atEnd, chapter, index, steps.length, duration]);

  function go(by: 1 | -1) {
    setPlaying(false);
    const stop = by === 1 ? stops.find((i) => i > index) : stops.findLast((i) => i < index);
    if (stop !== undefined) setPlace([chapter, stop]);
    else if (by === 1) setPlace([chapter + 1, 0]);
    else setPlace([chapter - 1, film(chapters[chapter - 1].steps).length - 1]);
  }

  /** To the next or the previous part. */
  function slide(by: number) {
    if (!chapters[chapter + by]) return;
    setPlace([chapter + by, 0]);
    setPlaying(true);
  }

  const step = steps[index];
  // A story that starts again jumps back instead of playing backwards
  const MOVE = step.replay ? "" : "transition-transform ease-linear";
  const glide = { transitionDuration: `${running ? Math.round(duration) : 900}ms` };
  const before = index > 0 && !step.replay ? steps[index - 1] : null;
  /** Where this sentence ends: the arrows point there from the start. */
  const target = steps[stops.find((i) => i >= index) ?? index];
  const passed = before && (before.holder !== target.holder || (target.holder === "foe" && before.foe !== target.foe) || !!target.goal);
  const [x, y] = step.me;
  const empty = zones.length > 0 && step.zone === "danger" && !(x >= zones[0].left && x <= zones[0].right && y >= zones[0].from && y <= zones[0].to);
  const tone = step.zone === "danger" ? "bg-red-900/60" : step.zone === "safe" ? "bg-green-900/60" : "bg-gray-700";
  // The name goes below when somebody stands right above
  const labelBelow = y > 0.93 || [...step.mates, ...step.foes].some(([a, b]) => Math.abs(a - x) < 0.12 && b > y && b - y < 0.11);
  const sign = step.goal ? t("guideGoal") : step.replay ? t("guideAgain") : step.sign;

  return (
    <div className="text-left">
      <div className="flex flex-wrap justify-center gap-2 mb-3">
        {chapters.map((c, i) => (
          <button key={c.key} type="button" aria-pressed={i === chapter} onClick={() => { setPlace([i, 0]); setPlaying(true); }}
            className={`px-3 py-1.5 rounded-full text-xs font-medium ${i === chapter ? "bg-yellow-400 text-gray-900" : "bg-gray-700 text-white hover:bg-gray-600"}`}>
            {i + 1}. {c.title}
          </button>
        ))}
      </div>

      <p className="mb-2 flex items-center justify-center gap-2 text-sm font-semibold text-white" role="status">
        {running ? <><span className="h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse" />{t("videoPlaying")}</>
          : atEnd ? `✓ ${t("videoDone")}` : `⏸ ${t("videoPaused")}`}
      </p>
      <div className="mx-auto mb-3 h-2.5 max-w-[280px] overflow-hidden rounded-full bg-gray-600" aria-hidden="true">
        <span key={`${chapter}-${index}-${running}`} className={`block h-full bg-yellow-400 ${running ? "video-fill" : ""}`}
          style={running ? { "--from": `${(passedTime / total) * 100}%`, "--to": `${((passedTime + duration) / total) * 100}%`, animationDuration: `${duration}ms` } as CSSProperties
            : { width: `${((atEnd ? total : passedTime) / total) * 100}%` }} />
      </div>
      <svg ref={board} viewBox="-2 -5 104 150" className="w-full max-w-[280px] mx-auto block rounded-lg touch-pan-y select-none cursor-grab" role="img" aria-label={`${title}: ${text}`}
        onPointerDown={(e) => { swipe.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerUp={(e) => {
          const moved = swipe.current === null ? 0 : e.clientX - swipe.current;
          swipe.current = null;
          if (Math.abs(moved) > 40) slide(moved < 0 ? 1 : -1);
        }}
        onPointerCancel={() => { swipe.current = null; }}>
        <rect x={-2} y={-5} width={104} height={150} fill="#14532d" />
        {Array.from({ length: 10 }, (_, i) => <rect key={i} x={0} y={i * 14} width={100} height={14} fill={i % 2 ? "#15803d" : "#167f3e"} />)}
        <g fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={0.6}>
          <rect x={0} y={0} width={100} height={140} />
          <path d="M0 70H100M22 0V20H78V0M22 140V120H78V140" />
          <circle cx={50} cy={70} r={12} />
          <path d="M40 0V-3H60V0M40 140V143H60V140" strokeWidth={1.2} strokeOpacity={1} />
        </g>
        {zones.slice(1).map((z, i) => <ZoneRect key={i} zone={z} color={ZONE_COLOR.normal} faint />)}
        {zones.length > 0 && <ZoneRect zone={zones[0]} color={ZONE_COLOR[step.zone]} blink={step.zone === "danger"} />}
        {step.offside !== undefined && <path d={`M0 ${140 - step.offside * 140}H100`} stroke="#fde047" strokeWidth={0.9} strokeDasharray="3 2" />}

        {/* What is about to happen: yellow runs, white passes, blue covers */}
        <g key={`${chapter}-${index}`}>
          {before && !step.team && <Arrow from={before.me} to={target.me} color="#fde047" />}
          {before && target.runners?.map((i) => <Arrow key={`r${i}`} from={before.mates[i]} to={target.mates[i]} color="#fde047" />)}
          {before && !step.team && step.runner !== undefined && <Arrow from={before.mates[step.runner]} to={target.mates[step.runner]} color="#93c5fd" />}
          {passed && <Arrow from={before.ball} to={target.ball} color="#ffffff" dashed />}
          {step.look?.map((p, i) => <Arrow key={i} from={step.me} to={p} color="#a7f3d0" dashed />)}
        </g>

        {step.mates.map((p, i) => (
          <g key={`m${i}`} style={{ ...at(p), ...glide }} className={MOVE} opacity={step.mine === undefined || i === step.mine || i === step.holder || step.runners?.includes(i) ? 1 : 0.45}>
            <circle r={i === step.mine ? 4.8 : 4} fill={i === step.mine ? "#facc15" : "#2563eb"} stroke={i === step.mine ? "#111827" : i === step.runner ? "#4ade80" : "#fff"} strokeWidth={i === step.runner ? 1.4 : 0.6} />
            <text y={1.2} textAnchor="middle" fontSize={3.4} fontWeight={700} fill={i === step.mine ? "#111827" : "#fff"}>{labels[i]?.slice(0, 3).toUpperCase()}</text>
          </g>
        ))}
        {step.foes.map((p, i) => (
          <g key={`f${i}`} style={{ ...at(p), ...glide }} className={MOVE}><path d="M0 -4.2L4.2 3.4H-4.2Z" fill="#dc2626" stroke="#fff" strokeWidth={0.6} /></g>
        ))}
        {step.mine !== undefined && (
          <g style={{ ...at(step.mates[step.mine]), ...glide }} className={`${MOVE} pointer-events-none`}>
            <text y={step.mates[step.mine][1] > 0.93 || [...step.mates, ...step.foes].some(([a, b]) => Math.abs(a - step.mates[step.mine!][0]) < 0.12 && b > step.mates[step.mine!][1] && b - step.mates[step.mine!][1] < 0.11) ? 10.5 : -6.4}
              textAnchor="middle" fontSize={5} fontWeight={700} fill="#fff" stroke="#111827" strokeWidth={1.2} paintOrder="stroke">{t("guideYou")}</text>
          </g>
        )}
        {!step.team && <g style={{ ...at(step.me), ...glide }} className={MOVE}>
          <circle r={4.8} fill="#facc15" stroke="#111827" strokeWidth={0.9} />
          <text y={labelBelow ? 10.5 : -6.4} textAnchor="middle" fontSize={5} fontWeight={700} fill="#fff" stroke="#111827" strokeWidth={1.2} paintOrder="stroke">{t("guideYou")}</text>
        </g>}
        <RollingBall x={px(step.ball)[0]} y={px(step.ball)[1]} radius={BALL} duration={running ? duration : 900} jump={step.replay} />

        {empty && (
          <text x={(zones[0].left + zones[0].right) * 50} y={zones[0].to > 0.9 ? 140 - zones[0].from * 140 - 3 : 140 - zones[0].to * 140 + 7} textAnchor="middle" fontSize={5.5} fontWeight={800}
            fill="#fff" stroke="#991b1b" strokeWidth={1.4} paintOrder="stroke">{t("guideEmpty")}</text>
        )}
        {sign && (
          <text x={50} y={step.goal === "theirs" ? 112 : step.goal ? 38 : 50} textAnchor="middle" fontSize={11} fontWeight={900}
            fill="#fff" stroke={step.goal === "ours" ? "#166534" : "#991b1b"} strokeWidth={2.4} paintOrder="stroke">{sign}</text>
        )}
      </svg>

      {chapters.length > 1 && <p className="mt-2 text-center text-xs text-white">👈 {t("guideSwipe")} 👉</p>}

      {/* Room for the longest sentence, so that the buttons stay where they are */}
      <div aria-live="polite" className={`mt-3 rounded-lg p-3 ${duties ? "min-h-[150px]" : "min-h-[104px]"} ${tone}`}>
        <p className="text-xs font-semibold text-white">{title}</p>
        <p className="mt-1.5 text-base leading-snug text-white">{text}</p>
        {duty && <p className="mt-2 border-t border-white/20 pt-2 text-base font-semibold leading-snug text-yellow-300">👉 {duty}</p>}
        {index === 0 && note}
      </div>

      <div className="grid grid-cols-3 gap-2 mt-3">
        <button type="button" onClick={() => go(-1)} disabled={atStart} className="py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm disabled:opacity-40">← {t("guidePrevious")}</button>
        <button type="button" onClick={() => { if (!playing && atEnd) setPlace([0, 0]); setPlaying(!playing); }}
          className="py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium">
          {playing ? `⏸ ${t("guidePause")}` : atEnd ? `↻ ${t("guideReplay")}` : `▶ ${t("guidePlay")}`}
        </button>
        <button type="button" onClick={() => go(1)} disabled={atEnd} className="py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm disabled:opacity-40">{t("guideNext")} →</button>
      </div>

      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-3 text-xs text-white" aria-hidden="true">
        {(!step.team || step.mine !== undefined) && <span><span className="text-yellow-400">●</span> {t("guideYou")}</span>}
        <span><span className="text-blue-500">●</span> {t("guideMate")}</span>
        <span><span className="text-red-500">▲</span> {t("guideFoe")}</span>
        <span>⚽ {t("guideBall")}</span>
        <span><span className="text-yellow-300">→</span> {t("guideRun")}</span>
        <span>⇢ {t("guidePass")}</span>
      </div>
    </div>
  );
}
