"use client";

import { useI18n } from "@/lib/i18n";
import { readCutout } from "@/lib/logo-image";
import { NO_OUTLINE, type Layer, type TextLayer, type ImageLayer } from "@/lib/poster-layers";
import CutoutControls from "./CutoutControls";
import OutlineControls from "./OutlineControls";
import WritingControls from "./WritingControls";

const ic = "w-full px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input";

/** The writing and pictures added by hand. They are moved by dragging them on the poster. */
export default function PosterLayers({ layers, onChange, selected, onSelect }: {
  layers: Layer[];
  onChange: React.Dispatch<React.SetStateAction<Layer[]>>;
  selected: number | null;
  onSelect: (id: number) => void;
}) {
  const { t } = useI18n();
  const change = (id: number, patch: Partial<TextLayer> | Partial<ImageLayer>) =>
    onChange((list) => list.map((l) => (l.id === id ? ({ ...l, ...patch } as Layer) : l)));

  function add(layer: Layer) {
    onChange((list) => [...list, layer]);
    onSelect(layer.id);
  }
  const addText = () => add({ id: Date.now(), type: "text", text: t("layerNewText"), font: "default", x: 0.5, y: 0.72, size: 60, bold: true, italic: false, color: "#ffffff", outline: NO_OUTLINE });

  async function addImages(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []);
    input.value = "";
    for (const [i, file] of files.entries()) {
      const cut = await readCutout(file);
      if (cut) add({ id: Date.now() + i, type: "image", x: 0.5, y: 0.5, size: 0.35, cut, outline: { width: 0, color: "#ffffff" } });
    }
  }

  const slider = (label: string, value: number, min: number, max: number, step: number, set: (n: number) => void, shown: string) => (
    <label className="flex items-center gap-2 text-white text-xs">
      <span className="w-28 shrink-0">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} className="flex-1 min-w-0" onChange={(e) => set(Number(e.target.value))} />
      <span className="w-9 text-right">{shown}</span>
    </label>
  );

  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-white text-sm mb-1">{t("layersTitle")}</legend>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={addText} className="px-3 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm">+ {t("layerAddText")}</button>
        <label className="px-3 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm cursor-pointer">
          + {t("layerAddImage")}
          <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => addImages(e.target)} />
        </label>
      </div>
      {layers.map((layer, i) => (
        <div key={layer.id} onFocus={() => onSelect(layer.id)} onPointerDown={() => onSelect(layer.id)}
          className={`rounded-lg p-2 space-y-2 border-2 ${selected === layer.id ? "border-green-500 bg-gray-700" : "border-transparent bg-gray-700/50"}`}>
          <div className="flex items-center justify-between">
            <span className="text-white text-sm">{t(layer.type === "text" ? "layerText" : "layerImage")} {i + 1}</span>
            <button type="button" onClick={() => onChange((list) => list.filter((l) => l.id !== layer.id))} className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs">{t("delete")}</button>
          </div>
          {layer.type === "text" ? (
            <>
              <textarea value={layer.text} onChange={(e) => change(layer.id, { text: e.target.value })} rows={2} maxLength={200} aria-label={t("layerText")} className={ic} />
              <WritingControls value={layer} onChange={(patch) => change(layer.id, patch)}>
                {slider(t("layerSize"), layer.size, 20, 250, 1, (size) => change(layer.id, { size }), String(layer.size))}
              </WritingControls>
            </>
          ) : (
            <>
              {slider(t("layerSize"), layer.size, 0.05, 1, 0.01, (size) => change(layer.id, { size }), `${Math.round(layer.size * 100)}%`)}
              <CutoutControls cut={layer.cut} onChange={(cut) => change(layer.id, { cut })} />
            </>
          )}
          {layer.type === "image" && <OutlineControls label={t("outline")} value={layer.outline} onChange={(outline) => change(layer.id, { outline })} />}
        </div>
      ))}
    </fieldset>
  );
}
