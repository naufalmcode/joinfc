"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/lib/i18n";
import { makeCutout } from "@/lib/logo-image";
import type { Cutout } from "@/lib/poster-layers";
import { ERASED, RESTORED, selectColour, stroke } from "@/lib/remove-background";

const TOOLS = { colour: ["handColour", "handColourHint"], erase: ["handErase", "handEraseHint"], restore: ["handRestore", "handRestoreHint"], move: ["handMove", "handMoveHint"] } as const;
type Tool = keyof typeof TOOLS;
const UNDO_MAX = 10;

const pixelsOf = (canvas: HTMLCanvasElement) => canvas.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, canvas.width, canvas.height).data;

function Slider({ label, value, min, max, step = 1, shown = String(value), onChange }: { label: string; value: number; min: number; max: number; step?: number; shown?: string; onChange: (value: number) => void }) {
  return (
    <label className="flex items-center gap-2 text-xs">
      <span className="w-24 shrink-0">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} className="flex-1 min-w-0" onChange={(e) => onChange(Number(e.target.value))} />
      <span className="w-9 text-right">{shown}</span>
    </label>
  );
}

/** Removes parts of a picture by colour or with an eraser, at the picture's full size. */
export default function CutoutEditor({ cut, onDone, onClose }: { cut: Cutout; onDone: (hand: Uint8Array) => void; onClose: () => void }) {
  const { t } = useI18n();
  const { source, options } = cut;
  const { width, height } = source;
  const canvas = useRef<HTMLCanvasElement>(null);
  /** The picture as it came, with the automatic settings, and as it is now. */
  const work = useRef<{ original: Uint8ClampedArray; automatic: Uint8ClampedArray; shown: ImageData; hand: Uint8Array; selected: Uint8Array | null; undo: Uint8Array[] } | null>(null);
  const last = useRef<[number, number] | null>(null);
  const [tool, setTool] = useState<Tool>("colour");
  const [size, setSize] = useState(8);
  const [tolerance, setTolerance] = useState(options.tolerance);
  const [everywhere, setEverywhere] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [cursor, setCursor] = useState<[number, number] | null>(null);
  const [tapped, setTapped] = useState<[number, number] | null>(null);
  const [selected, setSelected] = useState(false);
  const [undos, setUndos] = useState(0);

  /** Draws one part again: the picture, what was done by hand, and the selection in purple. */
  const draw = useCallback((box = { x: 0, y: 0, width, height }) => {
    const w = work.current;
    if (!w || box.width === 0) return;
    const { data } = w.shown;
    for (let y = box.y; y < box.y + box.height; y++) for (let x = box.x; x < box.x + box.width; x++) {
      const p = y * width + x, i = p * 4;
      const from = w.hand[p] === RESTORED ? w.original : w.automatic;
      const purple = w.selected?.[p] === 1;
      data[i] = purple ? (from[i] + 168 * 2) / 3 : from[i];
      data[i + 1] = purple ? (from[i + 1] + 40 * 2) / 3 : from[i + 1];
      data[i + 2] = purple ? (from[i + 2] + 247 * 2) / 3 : from[i + 2];
      data[i + 3] = w.hand[p] === ERASED ? 0 : from[i + 3];
    }
    canvas.current?.getContext("2d")!.putImageData(w.shown, 0, 0, box.x, box.y, box.width, box.height);
  }, [width, height]);

  useEffect(() => {
    work.current = {
      original: pixelsOf(source), automatic: pixelsOf(makeCutout(source, options).image), shown: new ImageData(width, height),
      hand: cut.hand?.slice() ?? new Uint8Array(width * height), selected: null, undo: [],
    };
    draw();
  }, [source, options, cut.hand, width, height, draw]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);

  const at = (e: React.PointerEvent | React.MouseEvent): [number, number] => {
    const box = canvas.current!.getBoundingClientRect();
    return [((e.clientX - box.left) / box.width) * width, ((e.clientY - box.top) / box.height) * height];
  };
  const radius = Math.max(0.5, (size / 200) * Math.max(width, height));

  function select(place: [number, number] | null, range = tolerance, all = everywhere) {
    const w = work.current!;
    w.selected = null;
    setTapped(place);
    if (place) {
      draw(); // without the old purple, which would be read as a colour
      const x = Math.min(width - 1, Math.max(0, Math.floor(place[0]))), y = Math.min(height - 1, Math.max(0, Math.floor(place[1])));
      w.selected = selectColour(w.shown.data, width, height, x, y, range, all);
    }
    setSelected(Boolean(w.selected?.some(Boolean)));
    draw();
  }
  function remember() {
    const w = work.current!;
    w.undo = [...w.undo, w.hand.slice()].slice(-UNDO_MAX);
    setUndos(w.undo.length);
  }
  function removeSelected() {
    const w = work.current!;
    remember();
    w.selected!.forEach((on, p) => { if (on) w.hand[p] = ERASED; });
    select(null);
  }
  function undo() {
    const w = work.current!;
    w.hand = w.undo.pop() ?? w.hand;
    setUndos(w.undo.length);
    select(null);
  }
  const brush = tool === "erase" || tool === "restore";
  function rub(e: React.PointerEvent) {
    const place = at(e);
    draw(stroke(work.current!.hand, width, height, last.current ?? place, place, radius, tool === "erase" ? ERASED : RESTORED));
    last.current = place;
  }

  const button = "h-10 px-3 rounded-lg text-sm disabled:opacity-40";

  return createPortal(
    <div className="fixed inset-0 z-[70] bg-black/80 overflow-y-auto p-3" role="dialog" aria-modal="true" aria-label={t("handTitle")}>
      <div className="mx-auto max-w-lg space-y-3 rounded-xl border border-gray-700 bg-gray-800 p-3 text-white">
        <h2 className="font-bold">{t("handTitle")}</h2>
        <div className={`grid gap-2 ${zoom > 1 ? "grid-cols-2" : "grid-cols-3"}`}>
          {(Object.keys(TOOLS) as Tool[]).filter((x) => x !== "move" || zoom > 1).map((x) => (
            <button key={x} type="button" aria-pressed={tool === x} onClick={() => { setTool(x); setCursor(null); if (x !== "colour") select(null); }}
              className={`h-10 rounded-lg border-2 text-sm ${tool === x ? "border-green-500 bg-green-900/30" : "border-gray-600 bg-gray-700"}`}>{t(TOOLS[x][0])}</button>
          ))}
        </div>
        <p className="text-xs">{t(TOOLS[tool][1])}</p>
        <div className="max-h-[50vh] overflow-auto rounded-lg bg-[repeating-conic-gradient(#6b7280_0_25%,#9ca3af_0_50%)] bg-[length:16px_16px]">
          <div className="relative mx-auto overflow-hidden" style={{ width: `calc(min(100%, 50vh * ${width / height}) * ${zoom})` }}>
            <canvas ref={canvas} width={width} height={height} className={`block w-full ${brush ? "touch-none cursor-none" : tool === "colour" ? "cursor-crosshair" : "cursor-grab"}`}
              onClick={(e) => { if (tool === "colour") select(at(e)); }}
              onPointerDown={(e) => {
                if (!brush || e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                remember();
                last.current = null;
                setCursor(at(e));
                rub(e);
              }}
              onPointerMove={(e) => { if (!brush) return; setCursor(at(e)); if (last.current) rub(e); }}
              onPointerUp={() => { last.current = null; }}
              onPointerCancel={() => { last.current = null; }}
              onPointerLeave={() => setCursor(null)} />
            {brush && cursor && (
              <span className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_black]"
                style={{ left: `${(cursor[0] / width) * 100}%`, top: `${(cursor[1] / height) * 100}%`, width: `${((radius * 2) / width) * 100}%`, aspectRatio: 1 }} />
            )}
          </div>
        </div>
        {tool === "colour" && <>
          <Slider label={t("cutoutTolerance")} value={tolerance} min={4} max={160} onChange={(n) => { setTolerance(n); if (tapped) select(tapped, n); }} />
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={everywhere} onChange={(e) => { setEverywhere(e.target.checked); if (tapped) select(tapped, tolerance, e.target.checked); }} />
            {t("cutoutEverywhere")}
          </label>
        </>}
        {brush && <Slider label={t("handSize")} value={size} min={1} max={40} onChange={setSize} />}
        <Slider label={t("handZoom")} value={zoom} min={1} max={5} step={0.5} shown={`${zoom}×`} onChange={(n) => { setZoom(n); if (n === 1 && tool === "move") setTool("colour"); }} />
        <div className="flex flex-wrap gap-2">
          {tool === "colour" && <button type="button" disabled={!selected} onClick={removeSelected} className={`${button} bg-red-600 hover:bg-red-700`}>{t("handDelete")}</button>}
          <button type="button" disabled={undos === 0} onClick={undo} className={`${button} bg-gray-600 hover:bg-gray-500`}>{t("handUndo")}</button>
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-gray-700 pt-3">
          <button type="button" onClick={onClose} className={`${button} bg-gray-600 hover:bg-gray-500`}>{t("cancel")}</button>
          <button type="button" onClick={() => onDone(work.current!.hand)} className={`${button} admin-btn-primary`}>{t("handDone")}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
