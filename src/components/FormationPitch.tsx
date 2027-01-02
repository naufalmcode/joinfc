"use client";

import { useRef } from "react";
import { useI18n } from "@/lib/i18n";
import { FIELD_BOX, KEEPER_BOX, tooClose, type Slot } from "@/lib/custom-formation";
import { textOn } from "@/lib/team-info";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Keeps a player on the pitch, and the goalkeeper in front of the goal. */
export function place(slot: Slot, x: number, y: number): Slot {
  const box = slot.role === "kiper" ? KEEPER_BOX : FIELD_BOX;
  const round = (n: number) => Math.round(n * 100) / 100;
  return { ...slot, x: round(clamp(x, box.left, box.right)), y: round(clamp(y, box.from, box.to)) };
}

/** Numbers as on the shirts: the goalkeeper first, then from the back to the front. */
function numbersOf(slots: Slot[]): Map<Slot, number> {
  const order = [...slots].sort((a, b) => Number(b.role === "kiper") - Number(a.role === "kiper") || a.y - b.y || a.x - b.x);
  return new Map(order.map((s, i) => [s, i + 1]));
}

const SHIRT = "M30 6 L12 12 L0 32 L11 40 L18 33 L18 74 L62 74 L62 33 L69 40 L80 32 L68 12 L50 6 Q40 18 30 6 Z";

/** The pitch with the own goal at the bottom. Without `onMove` it is a small preview. */
export default function FormationPitch({ slots, color, marks, labels, selected, onSelect, onMove }: {
  slots: Slot[];
  /** The team's colour, worn by everyone; without it, red with a blue goalkeeper. */
  color?: string;
  /** Written on the shirts instead of numbers: players have numbers of their own. */
  marks?: string[];
  /** Position names under the shirts of a preview. */
  labels?: boolean;
  selected?: number | null;
  onSelect?: (index: number) => void;
  onMove?: (index: number, slot: Slot) => void;
}) {
  const { t } = useI18n();
  const field = useRef<HTMLDivElement>(null);
  const dragging = useRef<number | null>(null);
  const numbers = numbersOf(slots);

  function move(e: React.PointerEvent, index: number) {
    const box = field.current?.getBoundingClientRect();
    if (!box || dragging.current !== index) return;
    onMove?.(index, place(slots[index], (e.clientX - box.left) / box.width, 1 - (e.clientY - box.top) / box.height));
  }

  function nudge(e: React.KeyboardEvent, index: number) {
    const step: Record<string, [number, number]> = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, 0.02], ArrowDown: [0, -0.02] };
    if (!step[e.key]) return;
    e.preventDefault();
    onMove?.(index, place(slots[index], slots[index].x + step[e.key][0], slots[index].y + step[e.key][1]));
  }

  return (
    <div ref={field} className="relative w-full aspect-[5/7] rounded-lg bg-green-700 overflow-hidden select-none">
      <svg viewBox="0 0 100 140" className="absolute inset-0 w-full h-full" fill="none" stroke="#ffffff" strokeOpacity={0.6} strokeWidth={0.6} aria-hidden="true">
        <path d="M1 1H99V139H1ZM1 70H99M22 1V22H78V1M22 139V118H78V139" />
        <circle cx={50} cy={70} r={13} />
      </svg>
      {slots.map((s, i) => {
        const crowded = slots.some((o, j) => j !== i && tooClose(s, o));
        const shirt = (
          <>
            <svg viewBox="-3 0 86 78" className="w-full" aria-hidden="true">
              <path d={SHIRT} fill={color ?? (s.role === "kiper" ? "#2563eb" : "#dc2626")} stroke={crowded ? "#facc15" : selected === i ? "#ffffff" : "#ffffff99"}
                strokeWidth={crowded || selected === i ? 6 : 3} strokeLinejoin="round" />
              <text x={40} y={50} textAnchor="middle" fontSize={!marks ? 26 : marks[i].length > 4 ? 13 : marks[i].length > 2 ? 16 : 19} fontWeight={700} fill={color ? textOn(color) : "#ffffff"}>{marks ? marks[i] : numbers.get(s)}</text>
            </svg>
            {(onMove || labels) && <span className="min-w-full max-w-[170%] truncate whitespace-nowrap text-center rounded bg-gray-950/80 px-1 text-[10px] leading-4 text-white">{s.name || "?"}</span>}
          </>
        );
        const position = { left: `${s.x * 100}%`, top: `${(1 - s.y) * 100}%` };
        if (!onMove) return <div key={i} className="absolute w-[17%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center" style={position}>{shirt}</div>;
        return (
          <button key={i} type="button" style={position} aria-pressed={selected === i} aria-label={`${s.name} ${numbers.get(s)}. ${t("formationMoveHint")}`}
            className={`absolute w-[15%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center touch-none cursor-grab active:cursor-grabbing ${selected === i ? "z-10" : ""}`}
            onPointerDown={(e) => { dragging.current = i; e.currentTarget.setPointerCapture(e.pointerId); onSelect?.(i); }}
            onPointerMove={(e) => move(e, i)}
            onPointerUp={() => { dragging.current = null; }}
            onPointerCancel={() => { dragging.current = null; }}
            onClick={() => onSelect?.(i)}
            onKeyDown={(e) => nudge(e, i)}>
            {shirt}
          </button>
        );
      })}
    </div>
  );
}
