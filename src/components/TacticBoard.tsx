"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import RollingBall, { type BallHandle } from "@/components/RollingBall";
import { useI18n } from "@/lib/i18n";
import { advance, FPS, frameAt, ROLE, SCENARIOS, THEM, US, type Spot, type Us } from "@/lib/tactic-433";

// The pitch is 105 by 68 m, so 100 wide and 154.4 high, our goal at the bottom
const H = (105 / 68) * 100;
const px = ([x, y]: Spot): [number, number] => [y, H - (x * H) / 100];
const line = (points: Spot[]) => points.map((p) => px(p).map((n) => n.toFixed(1)).join(" ")).join("L");
const SPEEDS = [0.5, 1, 1.5, 2];
const TAB_COLOR = { attack: "bg-green-400", hold: "bg-sky-300", lost: "bg-red-400", defend: "bg-yellow-400" };
/** Pictures a trail reaches back. */
const TRAIL = 12;
/** How far up the drawing a lofted ball goes. */
const LIFT = 14;
const button = "rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm py-2 px-2 disabled:opacity-40";

/** The tactics of the club in 4-3-3 (Defend), with the controls of a tactics board. */
export default function TacticBoard({ mine }: { mine?: Us }) {
  const { t, locale } = useI18n();
  const say = (words: [string, string]) => words[locale === "en" ? 1 : 0];
  const [tab, setTab] = useState(0);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [visible, setVisible] = useState(false);
  const [show, setShow] = useState({ trail: true, lines: true, foes: true, zone: true });
  const [fps, setFps] = useState(0);
  const clock = useRef({ frame: 0, rest: 0 });
  const board = useRef<SVGSVGElement>(null);
  const ball = useRef<BallHandle>(null);
  const swipe = useRef<number | null>(null);

  const scenario = SCENARIOS[tab];
  // The clock goes on past the end, where the last picture stays for a moment
  const now = Math.min(frame, scenario.total);
  const picture = frameAt(scenario, now);
  const step = scenario.steps[picture.step];
  const running = playing && visible;

  function seek(to: number) {
    clock.current = { frame: Math.max(0, Math.min(scenario.total, to)), rest: 0 };
    setFrame(clock.current.frame);
  }
  const pauseAt = (to: number) => { setPlaying(false); seek(to); };
  function open(index: number) {
    if (!SCENARIOS[index]) return;
    clock.current = { frame: 0, rest: 0 };
    setTab(index);
    setFrame(0);
    setPlaying(true);
  }

  useEffect(() => {
    if (!running) return;
    let before = 0;
    let since = 0;
    let drawn = 0;
    let request = requestAnimationFrame(function tick(time) {
      if (before) {
        const last = clock.current.frame;
        clock.current = advance(clock.current, time - before, speed, scenario.total);
        if (clock.current.frame !== last) { drawn++; setFrame(clock.current.frame); }
        if (time - since >= 1000) { setFps(Math.round((drawn * 1000) / (time - since))); since = time; drawn = 0; }
      } else since = time;
      before = time;
      request = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(request);
  }, [running, speed, scenario.total]);

  // Nothing plays while it is scrolled out of sight
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.4 });
    if (board.current) observer.observe(board.current);
    return () => observer.disconnect();
  }, []);

  const [ballX, ballY] = px(picture.ball);
  useLayoutEffect(() => { ball.current?.show(ballX, ballY, picture.height * LIFT); }, [ballX, ballY, picture.height]);

  function onKey(e: KeyboardEvent) {
    const tag = (e.target as HTMLElement).tagName;
    if (e.code === "Space" && tag !== "BUTTON" && tag !== "INPUT") { e.preventDefault(); setPlaying(!playing); }
    else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && tag !== "INPUT") { e.preventDefault(); pauseAt(now + (e.key === "ArrowLeft" ? -1 : 1)); }
  }

  const past = show.trail ? Array.from({ length: Math.min(TRAIL, now) + 1 }, (_, i) => frameAt(scenario, now - i)) : [];
  const trails = past.length < 2 ? [] : [
    ...US.map((_, i) => past.map((p) => p.us[i])),
    ...(show.foes ? THEM.map((_, i) => past.map((p) => p.them[i])) : []),
    past.map((p) => p.ball),
  ];
  const everybody = [...picture.us, ...(show.foes ? picture.them : [])];
  const near = (p: Spot) => Math.hypot((p[0] - picture.ball[0]) * 1.05, (p[1] - picture.ball[1]) * 0.68);
  const carrier = everybody.filter((p) => near(p) < 3).sort((a, b) => near(a) - near(b))[0];
  const inNet = picture.ball[0] >= 100;
  const shake = inNet ? Math.sin(frame * 1.9) : 0;
  const { pass, zone } = { pass: picture.pass, zone: scenario.zone };
  const seconds = (f: number) => (f / FPS).toFixed(2);

  return (
    <div className="@container text-left" tabIndex={0} onKeyDown={onKey}>
      <div className="grid grid-cols-2 gap-2 mb-3">
        {SCENARIOS.map((s, i) => (
          <button key={s.key} type="button" aria-pressed={i === tab} onClick={() => open(i)}
            className={`rounded-lg px-2 py-2 text-sm font-semibold ${i === tab ? `${TAB_COLOR[s.key]} text-gray-900` : "bg-gray-700 text-white hover:bg-gray-600"}`}>
            {say(s.title)}
          </button>
        ))}
      </div>

      <div className="flex flex-col @lg:flex-row gap-4 @lg:items-start">
        <div className="w-full max-w-[280px] mx-auto shrink-0">
          <p className="mb-1 flex items-center justify-center gap-2 text-sm font-semibold text-white" role="status">
            {running ? <><span className="h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse" />{t("videoPlaying")}</> : `⏸ ${t("videoPaused")}`}
          </p>
          <input type="range" min={0} max={scenario.total} value={now} onChange={(e) => pauseAt(Number(e.target.value))}
            aria-label={t("tacticTimeline")} className="block w-full h-6 accent-yellow-400" />
          <p className="mb-2 flex justify-between text-xs text-white tabular-nums">
            <span>F {now} / {scenario.total}</span><span>{seconds(now)}s / {seconds(scenario.total)}s</span>
          </p>

          {/* Named here, not on the grass, where it would cover players */}
          <p className={`mb-1 flex items-center justify-center gap-2 text-xs font-bold ${show.zone && zone ? "text-white" : "invisible"}`}>
            <span className={`h-3 w-4 rounded-sm border border-dashed ${scenario.key === "lost" ? "border-red-300 bg-red-500/30" : "border-yellow-300 bg-yellow-400/30"}`} />
            {zone ? say(zone.label) : "-"}
          </p>
          <svg ref={board} viewBox={`-3 -10 106 ${H + 20}`} className="w-full block rounded-lg touch-pan-y select-none cursor-grab" role="img" aria-label={`${say(scenario.title)}: ${say(step.text)}`}
            onPointerDown={(e) => { swipe.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerUp={(e) => {
              const moved = swipe.current === null ? 0 : e.clientX - swipe.current;
              swipe.current = null;
              if (Math.abs(moved) > 40) open(tab + (moved < 0 ? 1 : -1));
            }}
            onPointerCancel={() => { swipe.current = null; }}>
            <rect x={-3} y={-10} width={106} height={H + 20} fill="#14532d" />
            {Array.from({ length: 10 }, (_, i) => <rect key={i} x={0} y={(i * H) / 10} width={100} height={H / 10} fill={i % 2 ? "#15803d" : "#167f3e"} />)}
            <g fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={0.6}>
              <rect x={0} y={0} width={100} height={H} />
              <path d={`M0 ${H / 2}H100M21 0V${0.155 * H}H79V0M21 ${H}V${0.845 * H}H79V${H}`} />
              <circle cx={50} cy={H / 2} r={13.5} />
              {[-7, H].map((top, i) => (
                <g key={top} transform={`translate(${i === 0 ? shake : 0} ${top})`} strokeOpacity={0.9}>
                  <rect x={42.5} y={0} width={15} height={7} />
                  <path d="M45 0V7M47.5 0V7M50 0V7M52.5 0V7M55 0V7M42.5 2.3H57.5M42.5 4.6H57.5" strokeWidth={0.3} />
                </g>
              ))}
            </g>

            {show.zone && zone && (
              <g>
                <rect x={zone.left} y={px([zone.to, 0])[1]} width={zone.right - zone.left} height={((zone.to - zone.from) * H) / 100} rx={2}
                  fill={scenario.key === "lost" ? "#ef4444" : "#facc15"} fillOpacity={0.18} stroke={scenario.key === "lost" ? "#fca5a5" : "#fde047"} strokeWidth={0.6} strokeDasharray="2.5 2" />
              </g>
            )}
            {trails.map((points, i) => <path key={i} d={`M${line(points)}`} fill="none" stroke="#fff" strokeOpacity={0.3} strokeWidth={1.6} strokeLinecap="round" />)}
            {show.lines && (
              <g>
                {picture.runs.filter(([a, b]) => near(a) >= 3 && Math.hypot(a[0] - b[0], a[1] - b[1]) > 3).map(([a, b], i) => <Arrow key={i} from={a} to={b} color="#86efac" dashed />)}
                {pass && picture.travel < 1 && <Arrow from={pass.start} to={pass.end} color="#fde047" />}
              </g>
            )}

            {carrier && picture.height < 0.1 && <circle cx={px(carrier)[0]} cy={px(carrier)[1]} r={5.8 + Math.sin(frame * 0.3) * 0.7} fill="none" stroke="#facc15" strokeWidth={0.9} />}
            {US.map((id, i) => {
              const [x, y] = px(picture.us[i]);
              return (
                <g key={id} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
                  <circle r={id === mine ? 4.8 : 4.2} fill={id === mine ? "#facc15" : "#2563eb"} stroke={id === mine ? "#111827" : "#fff"} strokeWidth={0.6} />
                  <text y={1.1} textAnchor="middle" fontSize={3} fontWeight={700} fill={id === mine ? "#111827" : "#fff"}>{id.replace(/\d/, "")}</text>
                  {id === mine && <text y={-6.4} textAnchor="middle" fontSize={4.6} fontWeight={800} fill="#fff" stroke="#111827" strokeWidth={1.2} paintOrder="stroke">{t("guideYou")}</text>}
                </g>
              );
            })}
            {show.foes && picture.them.map((p, i) => (
              <path key={THEM[i]} transform={`translate(${px(p)[0].toFixed(2)} ${px(p)[1].toFixed(2)})`} d="M0 -3.9L3.9 3.1H-3.9Z" fill="#dc2626" stroke="#fff" strokeWidth={0.6} />
            ))}
            <RollingBall ref={ball} radius={2.4} />

            {picture.badge && (
              <g transform={`translate(50 ${picture.badge === "goal" ? H * 0.28 : H / 2})`}>
                <text textAnchor="middle" fontSize={picture.badge === "goal" ? 13 : 8.5} fontWeight={900} fill="#fff" stroke={picture.badge === "goal" ? "#166534" : "#b91c1c"} strokeWidth={3} paintOrder="stroke">
                  {picture.badge === "goal" ? t("guideGoal") : t("tacticLostBadge")}
                </text>
              </g>
            )}
          </svg>
          <p className="mt-2 text-center text-xs text-white">👈 {t("guideSwipe")} 👉</p>

          <div className="mt-2 grid grid-cols-5 gap-2">
            <button type="button" className={button} onClick={() => { seek(0); setPlaying(true); }} aria-label={t("guideReplay")}>↻</button>
            <button type="button" className={button} onClick={() => pauseAt(now - 1)} disabled={now === 0} aria-label={t("tacticBack")}>‹ 1</button>
            <button type="button" className="col-span-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium py-2" onClick={() => setPlaying(!playing)}>
              {playing ? `⏸ ${t("guidePause")}` : `▶ ${t("guidePlay")}`}
            </button>
            <button type="button" className={button} onClick={() => pauseAt(now + 1)} disabled={now === scenario.total} aria-label={t("tacticForward")}>1 ›</button>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div aria-live="polite" className={`rounded-lg p-3 min-h-[92px] ${picture.badge === "lost" ? "bg-red-900/60" : "bg-gray-700"}`}>
            <p className="text-xs font-semibold text-white">{say(scenario.title)}</p>
            <p className="mt-1 text-base leading-snug text-white">{say(step.text)}</p>
          </div>
          {mine && <p className="mt-2 rounded-lg bg-gray-700 p-3 text-base font-semibold leading-snug text-yellow-300">👉 {say(ROLE[mine])}</p>}

          <div className="mt-3 flex items-center gap-2" role="group" aria-label={t("tacticSpeed")}>
            <span className="text-sm text-white shrink-0">{t("tacticSpeed")}</span>
            {SPEEDS.map((s) => (
              <button key={s} type="button" aria-pressed={s === speed} onClick={() => setSpeed(s)}
                className={`flex-1 rounded-lg py-1.5 text-sm ${s === speed ? "bg-yellow-400 text-gray-900 font-semibold" : "bg-gray-700 text-white hover:bg-gray-600"}`}>
                {s}×
              </button>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            {([["trail", "tacticTrail"], ["lines", "tacticLines"], ["foes", "tacticFoes"], ["zone", "tacticZone"]] as const).map(([key, label]) => (
              <button key={key} type="button" aria-pressed={show[key]} onClick={() => setShow({ ...show, [key]: !show[key] })}
                className={`rounded-lg px-2 py-1.5 text-xs ${show[key] ? "bg-blue-600 text-white" : "bg-gray-700 text-white hover:bg-gray-600"}`}>
                {show[key] ? "✓ " : ""}{t(label)}
              </button>
            ))}
          </div>

          <p className="mt-3 mb-1 text-sm font-semibold text-white">{t("tacticSteps")}</p>
          <ol className="max-h-64 overflow-y-auto space-y-1">
            {scenario.steps.map((s, i) => (
              <li key={s.frame}>
                <button type="button" aria-current={i === picture.step ? "step" : undefined} onClick={() => pauseAt(s.frame)}
                  className={`flex w-full gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${i === picture.step ? "bg-yellow-400 text-gray-900" : "bg-gray-700 text-white hover:bg-gray-600"}`}>
                  <span className="w-12 shrink-0 tabular-nums">{seconds(s.frame)}s</span>
                  <span>{say(s.text)}</span>
                </button>
              </li>
            ))}
          </ol>

          <p className="mt-2 text-xs text-white tabular-nums">FPS: {(running && fps) || "–"} · {t("tacticTarget")} {FPS * speed}</p>
          <p className="hidden md:block text-xs text-white">{t("tacticKeys")}</p>
        </div>
      </div>
    </div>
  );
}

function Arrow({ from, to, color, dashed }: { from: Spot; to: Spot; color: string; dashed?: boolean }) {
  const [x1, y1] = px(from);
  const [x2, y2] = px(to);
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 6) return null;
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return (
    <g transform={`translate(${x1} ${y1}) rotate(${angle})`} opacity={0.9}>
      <path d={`M0 0H${length - 5}`} stroke={color} strokeWidth={dashed ? 0.9 : 1.2} strokeDasharray={dashed ? "2.5 1.8" : undefined} />
      <path d={`M${length - 2} 0l-4 -2.2v4.4z`} fill={color} />
    </g>
  );
}
