"use client";

import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import RollingBall, { type BallHandle } from "@/components/RollingBall";
import TacticPitch, { H, px, VIEW } from "@/components/TacticPitch";
import { useFilm } from "@/components/useFilm";
import { useI18n } from "@/lib/i18n";
import { GOLDEN, PLAYERS, roleScenes, TALK } from "@/lib/role-433";
import { BASE, frameAt, THEM, US, type Us, type Words } from "@/lib/tactic-433";

const button = "rounded-lg text-white text-sm font-medium py-2";

/** Everything one player has to know about their place in 4-3-3 (Defend), with a short film for each situation. */
export default function RoleGuide({ me }: { me: Us }) {
  const { t, locale } = useI18n();
  const say = (words: Words) => words[locale === "en" ? 1 : 0];
  const scenes = useMemo(() => roleScenes(me), [me]);
  const [tab, setTab] = useState(0);
  const scene = scenes[tab];
  const { board, frame, now, playing, running, setPlaying, pauseAt, restart } = useFilm(scene.total);
  const ball = useRef<BallHandle>(null);
  const swipe = useRef<number | null>(null);
  const picture = frameAt(scene, now);
  const step = scene.steps[picture.step];
  const player = PLAYERS[me];

  const [ballX, ballY] = px(picture.ball);
  useLayoutEffect(() => { ball.current?.show(ballX, ballY, picture.height * 14); }, [ballX, ballY, picture.height]);

  function open(index: number) {
    if (!scenes[index]) return;
    setTab(index);
    restart();
  }
  function onKey(e: KeyboardEvent) {
    const tag = (e.target as HTMLElement).tagName;
    if (e.code === "Space" && tag !== "BUTTON" && tag !== "INPUT") { e.preventDefault(); setPlaying(!playing); }
  }

  const mine = picture.us[US.indexOf(me)];
  const [homeX, homeY] = px(BASE[me]);
  const [x, y] = px(mine);
  const away = Math.hypot(x - homeX, y - homeY) > 6;
  const partners = scene.key === "out" ? (Object.keys(player.cover) as Us[]) : [];
  const empty = step.mark === "empty";
  const conceded = picture.ball[0] < 0;
  const shouting = scene.key === "out" && picture.step <= 3 && away;
  const bubble = say(player.shout);
  const bubbleWidth = bubble.length * 2 + 6;
  const bubbleX = Math.max(-2, Math.min(102 - bubbleWidth, x - bubbleWidth / 2));
  const cards: [string, Words][] = [["roleLeave", player.leave], ["roleCovered", player.coveredBy], ["roleSupport", player.support], ["roleCovers", player.covers]];

  return (
    <div className="text-left" tabIndex={0} onKeyDown={onKey}>
      <p className="text-center text-lg font-bold text-white">{say(player.name)}</p>
      <p className="mb-3 text-center text-sm text-white">{say(player.zone)}</p>

      <div className="mb-3 rounded-lg border border-yellow-500 bg-yellow-900/30 p-3">
        <p className="mb-1 text-sm font-bold text-yellow-300">⭐ {t("roleGolden")}</p>
        <ol className="list-decimal pl-5 space-y-1 text-sm text-white">{GOLDEN.map((rule) => <li key={rule[0]}>{say(rule)}</li>)}</ol>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-3">
        {scenes.map((s, i) => (
          <button key={s.key} type="button" aria-pressed={i === tab} onClick={() => open(i)}
            className={`rounded-lg px-2 py-2 text-sm font-semibold ${i === tab ? "bg-yellow-400 text-gray-900" : "bg-gray-700 text-white hover:bg-gray-600"}`}>
            {say(s.title)}
          </button>
        ))}
      </div>

      <div className="w-full max-w-[280px] mx-auto">
        <p className="mb-1 flex items-center justify-center gap-2 text-sm font-semibold text-white" role="status">
          {running ? <><span className="h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse" />{t("videoPlaying")}</> : `⏸ ${t("videoPaused")}`}
        </p>
        <input type="range" min={0} max={scene.total} value={now} onChange={(e) => pauseAt(Number(e.target.value))}
          aria-label={t("tacticTimeline")} className="block w-full h-6 accent-yellow-400" />
        <p className="mb-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-white">
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-yellow-400" />{t("guideYou")}</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border border-dashed border-yellow-300" />{t("roleHome")}</span>
          {partners.length > 0 && <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-2 border-green-300" />{t("rolePartner")}</span>}
        </p>

        <svg ref={board} viewBox={VIEW} className="w-full block rounded-lg touch-pan-y select-none cursor-grab" role="img" aria-label={`${say(scene.title)}: ${say(step.text)}`}
          onPointerDown={(e) => { swipe.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerUp={(e) => {
            const moved = swipe.current === null ? 0 : e.clientX - swipe.current;
            swipe.current = null;
            if (Math.abs(moved) > 40) open(tab + (moved < 0 ? 1 : -1));
          }}
          onPointerCancel={() => { swipe.current = null; }}>
          <TacticPitch ours={conceded ? Math.sin(frame * 1.9) : 0} />
          <circle cx={homeX} cy={homeY} r={7.5} fill={empty ? "#ef4444" : "#facc15"} fillOpacity={empty ? 0.35 : 0.12}
            stroke={empty ? "#fca5a5" : "#fde047"} strokeWidth={0.9} strokeDasharray="3 2" />
          {away && <path d={`M${homeX} ${homeY}L${x} ${y}`} stroke="#fde047" strokeWidth={0.9} strokeDasharray="2.5 1.8" opacity={0.8} />}
          {partners.map((id) => {
            const [a, b] = px(picture.us[US.indexOf(id)]);
            return <circle key={id} cx={a} cy={b} r={6.2} fill="none" stroke="#86efac" strokeWidth={1.4} />;
          })}
          {US.map((id, i) => id === me ? null : (
            <g key={id} transform={`translate(${px(picture.us[i])[0].toFixed(2)} ${px(picture.us[i])[1].toFixed(2)})`}>
              <circle r={4.2} fill="#2563eb" stroke="#fff" strokeWidth={0.6} />
              <text y={1.1} textAnchor="middle" fontSize={3} fontWeight={700} fill="#fff">{id.replace(/\d/, "")}</text>
            </g>
          ))}
          {picture.them.map((p, i) => (
            <path key={THEM[i]} transform={`translate(${px(p)[0].toFixed(2)} ${px(p)[1].toFixed(2)})`} d="M0 -3.9L3.9 3.1H-3.9Z" fill="#dc2626" stroke="#fff" strokeWidth={0.6} />
          ))}
          <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
            <circle r={5} fill="#facc15" stroke="#111827" strokeWidth={0.7} />
            <text y={1.2} textAnchor="middle" fontSize={3.2} fontWeight={800} fill="#111827">{me.replace(/\d/, "")}</text>
          </g>
          <RollingBall ref={ball} radius={2.4} />

          {shouting && (
            <g transform={`translate(${bubbleX} ${Math.max(-8, y - 17)})`}>
              <rect width={bubbleWidth} height={9} rx={3} fill="#fff" />
              <text x={bubbleWidth / 2} y={6} textAnchor="middle" fontSize={3.8} fontWeight={800} fill="#111827">{bubble}</text>
            </g>
          )}
          {empty && !conceded && <Badge x={Math.max(16, Math.min(84, homeX))} y={homeY - 11} text={t("guideEmpty")} size={7} />}
          {conceded && <Badge x={50} y={H * 0.7} text={t("roleConceded")} size={9} />}
        </svg>
        <p className="mt-2 text-center text-xs text-white">👈 {t("guideSwipe")} 👉</p>

        <div className="mt-2 grid grid-cols-3 gap-2">
          <button type="button" className={`${button} bg-gray-700 hover:bg-gray-600`} onClick={restart} aria-label={t("guideReplay")}>↻</button>
          <button type="button" className={`${button} col-span-2 bg-green-600 hover:bg-green-700`} onClick={() => setPlaying(!playing)}>
            {playing ? `⏸ ${t("guidePause")}` : `▶ ${t("guidePlay")}`}
          </button>
        </div>
      </div>

      <div aria-live="polite" className={`mt-3 rounded-lg p-3 min-h-[76px] ${empty ? "bg-red-900/60" : "bg-gray-700"}`}>
        <p className="text-xs font-semibold text-white">{say(scene.title)}</p>
        <p className="mt-1 text-base leading-snug text-white">{say(step.text)}</p>
      </div>

      <dl className="mt-3 space-y-2">
        {cards.map(([label, words]) => (
          <div key={label} className="rounded-lg bg-gray-700 p-3">
            <dt className="text-sm font-bold text-yellow-300">{t(label as "roleLeave")}</dt>
            <dd className="mt-1 text-sm text-white">{say(words)}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-3 rounded-lg bg-blue-900/40 p-3">
        <p className="mb-1 text-sm font-bold text-blue-200">🗣️ {t("roleTalk")}</p>
        <ul className="list-disc pl-5 space-y-1 text-sm text-white">{TALK.map((rule) => <li key={rule[0]}>{say(rule)}</li>)}</ul>
      </div>
    </div>
  );
}

function Badge({ x, y, text, size }: { x: number; y: number; text: string; size: number }) {
  return <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight={900} fill="#fff" stroke="#b91c1c" strokeWidth={2.6} paintOrder="stroke">{text}</text>;
}
