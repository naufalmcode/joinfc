"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import RollingBall, { type BallHandle } from "@/components/RollingBall";
import { along, film, FPS, LOFTED, netLines, type Film, type MoveKind } from "@/lib/match-film";
import type { Point, Step, Zone } from "@/lib/position-guide";

/** One sentence, and one duty, for every step. */
export interface Chapter { key: string; title: string; steps: Step[]; texts: string[]; duties?: string[]; note?: ReactNode }

// The drawing is 100 wide and 140 high, with the own goal at the bottom
const px = ([x, y]: Point): Point => [x * 100, 140 - y * 140];
/** Half the width of the ball. */
const BALL = 2.6;
/** How far up the drawing a ball goes that is one unit high. */
const LIFT = 13;
const MOVES = {
  short: "passShort", ping: "passPing", through: "passThrough", lob: "passLob", long: "passLong", lowCross: "passLowCross", highCross: "passHighCross",
  cutback: "passCutback", shot: "passShot", dribble: "passDribble", steal: "passSteal", lost: "passLost",
} as const satisfies Record<MoveKind, string>;
/** The way of a ball: an arc for a high one, as the ball itself is drawn. */
const wayOf = (m: Film["moves"][number]) => "M" + Array.from({ length: 21 }, (_, i) => {
  const [x, y] = px(along(m.from, m.to, m.bend, i / 20));
  return `${x.toFixed(1)} ${(y - (LOFTED.includes(m.kind) ? 0.9 * LIFT * (4 * (i / 20) * (1 - i / 20)) ** 0.6 : 0)).toFixed(1)}`;
}).join("L");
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
  const [{ chapter, line, acted, scored, done }, setPlace] = useState({ chapter: 0, line: 0, acted: false, scored: false, done: false });
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(false);
  const board = useRef<SVGSVGElement>(null);
  const people = useRef<SVGGElement>(null);
  const you = useRef<SVGGElement>(null);
  const ball = useRef<BallHandle>(null);
  const nets = useRef<SVGGElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  /** Seconds since the start of this part. */
  const clock = useRef(0);
  /** A sentence to go to, once its part is on the screen. */
  const seek = useRef<number | null>(null);
  /** Where a finger or the mouse went down, to tell a swipe. */
  const swipe = useRef<number | null>(null);

  const { steps, texts, duties, title, note } = chapters[chapter];
  const movie = useMemo(() => film(steps, texts.map((text, i) => readingTime(text + (duties?.[i] ?? "")) / 1000)), [steps, texts, duties]);
  const total = (movie.people.length - 1) / FPS;
  const step = steps[line];
  const text = texts[line];
  // Until the ball has moved, a player still has the task from before
  const duty = duties?.[acted ? line : Math.max(0, line - 1)];
  /** Quick passes share the sentence of the step before them. */
  const sentences = (c: Chapter) => c.steps.flatMap((s, i) => (s.quick ? [] : [i]));
  const earlier = sentences(chapters[chapter]).filter((i) => i <= line).at(-2);
  const later = sentences(chapters[chapter]).find((i) => i > line);
  const atStart = chapter === 0 && earlier === undefined;
  const atEnd = chapter === chapters.length - 1 && later === undefined;
  const running = playing && visible;

  // Drawn outside React: everybody moves with every picture on the screen
  useLayoutEffect(() => {
    if (seek.current !== null) { clock.current = movie.lines[seek.current].start; seek.current = null; }
    const last = movie.people.length - 1;
    const cuts = new Set(movie.lines.flatMap((l, i) => (steps[i].replay ? [Math.round(l.start * FPS)] : [])));
    const me = steps[0].team ? steps[0].mine ?? -1 : movie.mates - 1;

    const draw = () => {
      const now = Math.min(clock.current * FPS, last);
      const i = Math.floor(now);
      const next = cuts.has(i + 1) ? i : Math.min(i + 1, last);
      const part = now - i;
      const mix = (a: number, b: number) => a + (b - a) * part;
      movie.people[i].forEach((p, n) => {
        const q = movie.people[next][n];
        const [x, y] = px([mix(p[0], q[0]), mix(p[1], q[1])]);
        const place = `translate(${x.toFixed(2)} ${y.toFixed(2)})`;
        people.current?.children[n]?.setAttribute("transform", place);
        if (n === me) you.current?.setAttribute("transform", place);
      });
      const [a, b] = [movie.ball[i], movie.ball[next]];
      const [x, y] = px([mix(a[0], b[0]), mix(a[1], b[1])]);
      ball.current?.show(x, y, mix(a[2], b[2]) * LIFT);
      // The ball pushes the net out, which shakes until it is still
      const shot = movie.moves.find((m) => m.kind === "shot" && m.land !== undefined && m.land <= clock.current);
      const since = shot ? clock.current - shot.land! : 0;
      const push = shot ? (1 - Math.exp(-since * 14)) * (0.35 + 0.65 * Math.exp(-since * 2.6) * Math.cos(since * 11)) : 0;
      ["ours", "theirs"].forEach((side, n) => nets.current?.children[n]?.setAttribute("d", netLines(side === "ours" ? x : 100 - x, steps.some((s) => s.goal === side) ? push : 0)));
      if (bar.current) bar.current.style.width = `${Math.min(100, (clock.current / total) * 100)}%`;
    };
    draw();
    if (!running) return;
    let before = 0;
    let frame = requestAnimationFrame(function play(time) {
      // A page that was asleep goes on where it was
      clock.current += before ? Math.min(0.1, (time - before) / 1000) : 0;
      before = time;
      draw();
      if (clock.current >= total) {
        if (!chapters[chapter + 1]) { setPlaying(false); setPlace((p) => ({ ...p, acted: true, scored: true, done: true })); return; }
        clock.current = 0;
        setPlace({ chapter: chapter + 1, line: 0, acted: false, scored: false, done: false });
        return;
      }
      const at = Math.max(0, movie.lines.findLastIndex((l) => l.start <= clock.current));
      const has = movie.lines[at].acted <= clock.current;
      const cheers = (movie.lines[at].cheer ?? Infinity) <= clock.current;
      setPlace((p) => (p.line === at && p.acted === has && p.scored === cheers ? p : { ...p, line: at, acted: has, scored: cheers, done: false }));
      frame = requestAnimationFrame(play);
    });
    return () => cancelAnimationFrame(frame);
  }, [movie, steps, running, total, chapter, chapters, line, acted, scored, done]);

  // Nothing plays while it is scrolled out of sight
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.6 });
    if (board.current) observer.observe(board.current);
    return () => observer.disconnect();
  }, []);

  /** Plays from a sentence of a part. */
  function start(part: number, at: number) {
    seek.current = at;
    setPlace({ chapter: part, line: at, acted: false, scored: false, done: false });
    setPlaying(true);
  }
  function go(by: 1 | -1) {
    const to = by === 1 ? later : earlier;
    if (to !== undefined) start(chapter, to);
    else if (by === 1) start(chapter + 1, 0);
    else start(chapter - 1, sentences(chapters[chapter - 1]).at(-1)!);
  }
  /** To the next or the previous part. */
  const slide = (by: number) => { if (chapters[chapter + by]) start(chapter + by, 0); };

  const { start: begins, end: ends } = movie.lines[line];
  /** From where somebody is when this sentence starts to where it brings them. */
  const run = (n: number) => ({ from: movie.people[Math.min(movie.people.length - 1, Math.round(begins * FPS))][n], to: movie.people[Math.min(movie.people.length, Math.round(ends * FPS)) - 1][n] });
  const moves = movie.moves.filter((m) => m.line === line);
  const [x, y] = step.mine === undefined ? step.me : step.mates[step.mine];
  const empty = acted && zones.length > 0 && step.zone === "danger" && !(x >= zones[0].left && x <= zones[0].right && y >= zones[0].from && y <= zones[0].to);
  const tone = step.zone === "danger" ? "bg-red-900/60" : step.zone === "safe" ? "bg-green-900/60" : "bg-gray-700";
  // The name goes below when somebody stands right above
  const labelBelow = y > 0.93 || [...step.mates, ...step.foes].some(([a, b]) => Math.abs(a - x) < 0.12 && b > y && b - y < 0.11);
  const sign = step.goal ? (scored ? t("guideGoal") : undefined) : step.replay ? t("guideAgain") : step.sign;

  return (
    <div className="text-left">
      <div className="flex flex-wrap justify-center gap-2 mb-3">
        {chapters.map((c, i) => (
          <button key={c.key} type="button" aria-pressed={i === chapter} onClick={() => start(i, 0)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium ${i === chapter ? "bg-yellow-400 text-gray-900" : "bg-gray-700 text-white hover:bg-gray-600"}`}>
            {i + 1}. {c.title}
          </button>
        ))}
      </div>

      <p className="mb-2 flex items-center justify-center gap-2 text-sm font-semibold text-white" role="status">
        {running ? <><span className="h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse" />{t("videoPlaying")}</>
          : done ? `✓ ${t("videoDone")}` : `⏸ ${t("videoPaused")}`}
      </p>
      <div className="mx-auto mb-3 h-2.5 max-w-[280px] overflow-hidden rounded-full bg-gray-600" aria-hidden="true">
        <span ref={bar} className="block h-full bg-yellow-400" />
      </div>
      <svg ref={board} viewBox="-2 -12 104 164" className="w-full max-w-[280px] mx-auto block rounded-lg touch-pan-y select-none cursor-grab" role="img" aria-label={`${title}: ${text}`}
        onPointerDown={(e) => { swipe.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerUp={(e) => {
          const moved = swipe.current === null ? 0 : e.clientX - swipe.current;
          swipe.current = null;
          if (Math.abs(moved) > 40) slide(moved < 0 ? 1 : -1);
        }}
        onPointerCancel={() => { swipe.current = null; }}>
        <rect x={-2} y={-12} width={104} height={164} fill="#14532d" />
        {Array.from({ length: 10 }, (_, i) => <rect key={i} x={0} y={i * 14} width={100} height={14} fill={i % 2 ? "#15803d" : "#167f3e"} />)}
        <g fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={0.6}>
          <rect x={0} y={0} width={100} height={140} />
          <path d="M0 70H100M22 0V20H78V0M22 140V120H78V140" />
          <circle cx={50} cy={70} r={12} />
          <path d="M40 0V-7H60V0M40 140V147H60V140" strokeWidth={0.8} strokeOpacity={0.9} />
          <path d="M40 0H60M40 140H60" strokeWidth={1.4} strokeOpacity={1} />
          <g ref={nets} strokeWidth={0.35} strokeOpacity={0.75}><path /><path transform="translate(100 140) rotate(180)" /></g>
        </g>
        {zones.slice(1).map((z, i) => <ZoneRect key={i} zone={z} color={ZONE_COLOR.normal} faint />)}
        {zones.length > 0 && <ZoneRect zone={zones[0]} color={ZONE_COLOR[step.zone]} blink={step.zone === "danger"} />}
        {step.offside !== undefined && <path d={`M0 ${140 - step.offside * 140}H100`} stroke="#fde047" strokeWidth={0.9} strokeDasharray="3 2" />}

        {/* What is about to happen: yellow runs, white passes, blue covers */}
        {!acted && <g>
          {line > 0 && !step.team && <Arrow {...run(movie.mates - 1)} color="#fde047" />}
          {line > 0 && step.runners?.map((i) => <Arrow key={`r${i}`} {...run(i)} color="#fde047" />)}
          {line > 0 && !step.team && step.runner !== undefined && <Arrow {...run(step.runner)} color="#93c5fd" />}
          {moves.filter((m) => m.kind !== "dribble").map((m) => <path key={m.release} d={wayOf(m)} fill="none" stroke="#fff" strokeWidth={1.1} strokeDasharray="2.5 1.8" strokeOpacity={0.85} />)}
          {step.look?.map((p, i) => <Arrow key={i} from={step.me} to={p} color="#a7f3d0" dashed />)}
        </g>}

        <g ref={people}>
          {step.mates.map((_, i) => (
            <g key={`m${i}`} opacity={step.mine === undefined || i === step.mine || i === step.holder || step.runners?.includes(i) ? 1 : 0.45}>
              <circle r={i === step.mine ? 4.8 : 4.2} fill={i === step.mine ? "#facc15" : "#2563eb"} stroke={i === step.mine ? "#111827" : i === step.runner ? "#4ade80" : "#fff"} strokeWidth={i === step.runner ? 1.4 : 0.6} />
              <text y={1.1} textAnchor="middle" fontSize={(labels[i]?.length ?? 0) > 2 ? 2.9 : 3.4} fontWeight={700} fill={i === step.mine ? "#111827" : "#fff"}>{labels[i]?.slice(0, 3).toUpperCase()}</text>
            </g>
          ))}
          {!step.team && <g><circle r={4.8} fill="#facc15" stroke="#111827" strokeWidth={0.9} /></g>}
          {step.foes.map((_, i) => <g key={`f${i}`}><path d="M0 -4.2L4.2 3.4H-4.2Z" fill="#dc2626" stroke="#fff" strokeWidth={0.6} /></g>)}
        </g>
        {(!step.team || step.mine !== undefined) && (
          <g ref={you} className="pointer-events-none">
            <text y={labelBelow ? 10.5 : -6.4} textAnchor="middle" fontSize={5} fontWeight={700} fill="#fff" stroke="#111827" strokeWidth={1.2} paintOrder="stroke">{t("guideYou")}</text>
          </g>
        )}
        <RollingBall ref={ball} radius={BALL} />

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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-white">{title}</p>
          {moves.map((m) => <span key={m.release} className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-gray-900">⚽ {t(MOVES[m.kind])}</span>)}
        </div>
        <p className="mt-1.5 text-base leading-snug text-white">{text}</p>
        {duty && <p className="mt-2 border-t border-white/20 pt-2 text-base font-semibold leading-snug text-yellow-300">👉 {duty}</p>}
        {line === 0 && note}
      </div>

      <div className="grid grid-cols-3 gap-2 mt-3">
        <button type="button" onClick={() => go(-1)} disabled={atStart} className="py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm disabled:opacity-40">← {t("guidePrevious")}</button>
        <button type="button" onClick={() => { if (done) start(0, 0); else setPlaying(!playing); }}
          className="py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium">
          {playing ? `⏸ ${t("guidePause")}` : done ? `↻ ${t("guideReplay")}` : `▶ ${t("guidePlay")}`}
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
