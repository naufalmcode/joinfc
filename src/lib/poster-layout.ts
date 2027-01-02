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

/**
 * Places items side by side, centred, starting a new row when one is full.
 * `x` is each item's left edge, counted from the middle.
 */
export function flowRows(widths: number[], maxWidth: number, gap: number): { x: number; row: number }[] {
  const rows: number[][] = [];
  let used = 0;
  for (const width of widths) {
    if (rows.length === 0 || used + gap + width > maxWidth) {
      rows.push([width]);
      used = width;
    } else {
      rows.at(-1)!.push(width);
      used += gap + width;
    }
  }
  return rows.flatMap((items, row) => {
    let x = -(items.reduce((sum, w) => sum + w, 0) + gap * (items.length - 1)) / 2;
    return items.map((width) => {
      const place = { x, row };
      x += width + gap;
      return place;
    });
  });
}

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

/** "photo" keeps the detail of the photos, the others multiply the usual size. */
export const POSTER_RESOLUTIONS = ["photo", "0.5", "1", "1.5", "2"] as const;
export type PosterResolution = (typeof POSTER_RESOLUTIONS)[number];
/** Phones refuse to draw much more than this. */
const MAX_PIXELS = 16_000_000;

/** How many times larger than its usual size a poster is saved. */
export function posterScale(choice: PosterResolution | string, layout: PosterLayout, photos: (Framing & { width: number; height: number })[], width: number, height: number): number {
  const detail = photoCells(layout, photos.length, width, height).map((cell, i) => cropFor(photos[i].width, photos[i].height, cell.w, cell.h, photos[i]).sw / cell.w);
  const wanted = choice === "photo" ? Math.max(1, ...detail) : Number(choice) || 1;
  return Math.min(wanted, Math.sqrt(MAX_PIXELS / (width * height)));
}
