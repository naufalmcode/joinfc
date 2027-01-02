"use client";

import { useI18n } from "@/lib/i18n";
import type { PosterPhoto } from "@/lib/poster-canvas";
import { MAX_PHOTOS, POSTER_LAYOUTS, type PosterLayout } from "@/lib/poster-layout";
import { loadImage, readImage } from "@/lib/read-image";
import PhotoAi from "./PhotoAi";
import PosterAi from "./PosterAi";

const LAYOUT_KEYS = { big: "layoutBig", columns: "layoutColumns", rows: "layoutRows", grid: "layoutGrid" } as const;
const SLIDERS = [
  { key: "zoom", label: "photoZoom", min: 1, max: 3, step: 0.05 },
  { key: "x", label: "photoX", min: 0, max: 100, step: 1 },
  { key: "y", label: "photoY", min: 0, max: 100, step: 1 },
] as const;

/** The background photos, how they are arranged and which part of each shows. */
export default function PosterPhotos({ photos, onChange, layout, onLayout }: {
  photos: PosterPhoto[];
  onChange: React.Dispatch<React.SetStateAction<PosterPhoto[]>>;
  layout: PosterLayout;
  onLayout: (layout: PosterLayout) => void;
}) {
  const { t } = useI18n();

  async function add(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []);
    input.value = "";
    const images = (await Promise.all(files.map(readImage))).filter((i) => i !== null);
    onChange((list) => [...list, ...images.map((image) => ({ image, zoom: 1, x: 50, y: 50 }))].slice(0, MAX_PHOTOS));
  }

  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-white text-sm mb-1">{t("posterPhoto")}</legend>
      {photos.length < MAX_PHOTOS && (
        <input type="file" accept="image/*" multiple aria-label={t("posterPhoto")} onChange={(e) => add(e.target)}
          className="w-full px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input" />
      )}
      {photos.length < MAX_PHOTOS && <PosterAi onImage={(image) => onChange((list) => [...list, { image, zoom: 1, x: 50, y: 50 }].slice(0, MAX_PHOTOS))} />}
      {photos.length > 1 && (
        <label className="block text-white text-sm">{t("posterLayout")}
          <select value={layout} onChange={(e) => onLayout(e.target.value as PosterLayout)}
            className="w-full mt-1 px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input">
            {POSTER_LAYOUTS.map((l) => <option key={l} value={l}>{t(LAYOUT_KEYS[l])}</option>)}
          </select>
        </label>
      )}
      {photos.map((photo, i) => (
        <div key={(photo.original ?? photo.image).src} className="bg-gray-700/50 rounded-lg p-2">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- already loaded in the browser */}
            <img src={photo.image.src} alt="" className="h-10 w-10 rounded object-cover" />
            <span className="text-white text-sm flex-1">{t("posterPhotoNumber")} {i + 1}</span>
            <button type="button" onClick={() => onChange((list) => list.filter((_, n) => n !== i))} className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs">{t("delete")}</button>
          </div>
          {SLIDERS.map((s) => (
            <label key={s.key} className="flex items-center gap-2 text-white text-xs mt-1">
              <span className="w-24">{t(s.label)}</span>
              <input type="range" min={s.min} max={s.max} step={s.step} value={photo[s.key]} className="flex-1"
                onChange={(e) => { const value = Number(e.target.value); onChange((list) => list.map((p, n) => (n === i ? { ...p, [s.key]: value } : p))); }} />
            </label>
          ))}
          <div className="mt-2 space-y-2">
            <PhotoAi source={photo.image} onResult={async (result) => {
              const image = await loadImage(result.toDataURL("image/jpeg", 0.95));
              if (image) onChange((list) => list.map((p) => (p.image === photo.image ? { ...p, image, original: p.original ?? p.image } : p)));
            }} />
            {photo.original && (
              <button type="button" className="h-10 px-3 rounded-lg bg-gray-600 hover:bg-gray-500 text-white text-sm"
                onClick={() => onChange((list) => list.map((p, n) => (n === i && p.original ? { ...p, image: p.original, original: undefined } : p)))}>
                {t("aiPhotoUndo")}
              </button>
            )}
          </div>
        </div>
      ))}
    </fieldset>
  );
}
