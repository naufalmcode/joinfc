"use client";

import { useLayoutEffect, useRef } from "react";
import { drawBall, roll, START, type Turn } from "@/lib/ball";

/** A ball that rolls to where it has to be, in the direction it goes. For inside an svg. */
export default function RollingBall({ x, y, radius, duration, jump }: { x: number; y: number; radius: number; duration: number; jump?: boolean }) {
  const ball = useRef<SVGGElement>(null);
  const patches = useRef<SVGPathElement>(null);
  const seams = useRef<SVGPathElement>(null);
  const now = useRef<{ x: number; y: number; turn: Turn } | null>(null);

  // Drawn outside React: this changes with every picture on the screen
  useLayoutEffect(() => {
    const show = (next: { x: number; y: number; turn: Turn }) => {
      now.current = next;
      const drawing = drawBall(next.turn, radius);
      ball.current?.setAttribute("transform", `translate(${next.x.toFixed(2)} ${next.y.toFixed(2)})`);
      patches.current?.setAttribute("d", drawing.patches);
      seams.current?.setAttribute("d", drawing.seams);
    };
    const from = now.current;
    if (!from || jump) return show({ x, y, turn: from?.turn ?? START });
    if (from.x === x && from.y === y) return;
    const [dx, dy] = [x - from.x, y - from.y];
    let start = 0;
    let frame = requestAnimationFrame(function move(time) {
      start ||= time;
      const part = Math.min(1, (time - start) / duration);
      show({ x: from.x + dx * part, y: from.y + dy * part, turn: roll(from.turn, dx * part, dy * part, radius) });
      if (part < 1) frame = requestAnimationFrame(move);
    });
    return () => cancelAnimationFrame(frame);
  }, [x, y, radius, duration, jump]);

  return (
    <g ref={ball}>
      <defs>
        <radialGradient id="ball-shade" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#fff" stopOpacity={0.45} /><stop offset="45%" stopColor="#fff" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.5} />
        </radialGradient>
      </defs>
      <ellipse cx={0.5} cy={radius * 0.55} rx={radius} ry={radius * 0.75} fill="#000" opacity={0.3} />
      <circle r={radius} fill="#fff" />
      <path ref={seams} fill="none" stroke="#6b7280" strokeWidth={radius * 0.07} />
      <path ref={patches} fill="#1f2937" />
      <circle r={radius} fill="url(#ball-shade)" stroke="#111827" strokeWidth={radius * 0.08} />
    </g>
  );
}
