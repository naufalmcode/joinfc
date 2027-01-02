"use client";

import { useImperativeHandle, useRef, type Ref } from "react";
import { drawBall, roll, START, type Turn } from "@/lib/ball";

export interface BallHandle {
  /** Puts the ball at a place on the ground, `up` above it. */
  show(x: number, y: number, up: number): void;
}

/** A ball that rolls in the direction it goes, with its shadow on the ground. For inside an svg. */
export default function RollingBall({ radius, ref }: { radius: number; ref: Ref<BallHandle> }) {
  const ball = useRef<SVGGElement>(null);
  const shadow = useRef<SVGEllipseElement>(null);
  const patches = useRef<SVGPathElement>(null);
  const seams = useRef<SVGPathElement>(null);
  const now = useRef<{ x: number; y: number; turn: Turn } | null>(null);

  // Drawn outside React: this changes with every picture on the screen
  useImperativeHandle(ref, () => ({
    show(x, y, up) {
      const from = now.current;
      const turn = from ? roll(from.turn, x - from.x, y - from.y, radius) : START;
      now.current = { x, y, turn };
      const drawing = drawBall(turn, radius);
      // Closer to the eye, so bigger
      ball.current?.setAttribute("transform", `translate(${x.toFixed(2)} ${(y - up).toFixed(2)}) scale(${(1 + up * 0.035).toFixed(3)})`);
      shadow.current?.setAttribute("transform", `translate(${(x + 0.5 + up * 0.15).toFixed(2)} ${(y + radius * 0.55).toFixed(2)})`);
      shadow.current?.setAttribute("opacity", (0.35 / (1 + up * 0.06)).toFixed(2));
      patches.current?.setAttribute("d", drawing.patches);
      seams.current?.setAttribute("d", drawing.seams);
    },
  }), [radius]);

  return (
    <g>
      <defs>
        <radialGradient id="ball-shade" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#fff" stopOpacity={0.45} /><stop offset="45%" stopColor="#fff" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.5} />
        </radialGradient>
      </defs>
      <ellipse ref={shadow} rx={radius} ry={radius * 0.75} fill="#000" opacity={0.3} />
      <g ref={ball}>
      <circle r={radius} fill="#fff" />
      <path ref={seams} fill="none" stroke="#6b7280" strokeWidth={radius * 0.07} />
      <path ref={patches} fill="#1f2937" />
      <circle r={radius} fill="url(#ball-shade)" stroke="#111827" strokeWidth={radius * 0.08} />
      </g>
    </g>
  );
}
