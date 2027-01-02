// Sizes and photo arrangements of the match poster. Pure functions only, no
// "@/" imports, so the tests can load this file directly.

export const POSTER_SIZES = [
  { id: "feed", width: 1080, height: 1350 },
  { id: "square", width: 1080, height: 1080 },
  { id: "story", width: 1080, height: 1920 },
  { id: "landscape", width: 1920, height: 1080 },
] as const;
export type PosterSizeId = (typeof POSTER_SIZES)[number]["id"];

export const POSTER_LAYOUTS = ["big", "columns", "rows", "grid"] as const;
export type PosterLayout = (typeof POSTER_LAYOUTS)[number];
export const MAX_PHOTOS = 4;

export interface Cell { x: number; y: number; w: number; h: number }
/** zoom from 1; x and y from 0 (left, top) to 100 (right, bottom). */
export interface Framing { zoom: number; x: number; y: number }

/** Splits a length into equal whole parts that add up to it. */
function split(from: number, length: number, parts: number): [number, number][] {
  return Array.from({ length: parts }, (_, i) => {
    const start = Math.round((i * length) / parts);
    return [from + start, Math.round(((i + 1) * length) / parts) - start];
  });
}

const columns = (count: number, y: number, w: number, h: number): Cell[] => split(0, w, count).map(([x, cw]) => ({ x, y, w: cw, h }));

export function photoCells(layout: PosterLayout, count: number, width: number, height: number): Cell[] {
  if (count <= 0) return [];
  if (count === 1) return [{ x: 0, y: 0, w: width, h: height }];
  if (layout === "columns") return columns(count, 0, width, height);
  if (layout === "rows") return split(0, height, count).map(([y, h]) => ({ x: 0, y, w: width, h }));
  if (layout === "big") {
    const top = Math.round(height * 0.6);
    return [{ x: 0, y: 0, w: width, h: top }, ...columns(count - 1, top, width, height - top)];
  }
  // Two side by side per row; a photo left alone takes the whole row
  return split(0, height, Math.ceil(count / 2)).flatMap(([y, h], row) => columns(Math.min(2, count - row * 2), y, width, h));
}

/** The part of a photo that fills a cell. */
export function cropFor(imageWidth: number, imageHeight: number, cellWidth: number, cellHeight: number, framing: Framing) {
  const scale = Math.max(cellWidth / imageWidth, cellHeight / imageHeight) * Math.max(1, framing.zoom);
  const sw = cellWidth / scale;
  const sh = cellHeight / scale;
  return { sx: ((imageWidth - sw) * framing.x) / 100, sy: ((imageHeight - sh) * framing.y) / 100, sw, sh };
}
