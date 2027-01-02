import { readImage } from "@/lib/read-image";
import { DEFAULT_CUTOUT, removeBackground, type CutoutOptions } from "@/lib/remove-background";
import type { Cutout, Picture } from "@/lib/poster-layers";
import { LOGO_IMAGE_MAX, type LogoResolution } from "@/lib/logo-rules";

/** Large enough to stay sharp on a phone screen and on a poster. */
const SIZE = 1200;
/** Logos to save keep their own size up to here; more makes phones slow. */
export const LOGO_SIZE_MAX = 3000;

/** A picture on a canvas, scaled down only when it is larger than `max`, or to exactly that size. */
export function toCanvas(image: Picture, max = SIZE, exact = false): HTMLCanvasElement {
  const wanted = max / Math.max(image.width, image.height);
  const scale = exact ? wanted : Math.min(1, wanted);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export function makeCutout(source: HTMLCanvasElement, options: CutoutOptions = DEFAULT_CUTOUT, hand?: Uint8Array): Cutout {
  const image = toCanvas(source, Math.max(source.width, source.height));
  const ctx = image.getContext("2d")!;
  const pixels = ctx.getImageData(0, 0, image.width, image.height);
  // The edge setting was made for pictures of 400 pixels
  const trim = Math.round(options.trim * Math.max(1, Math.max(image.width, image.height) / 400));
  removeBackground(pixels.data, image.width, image.height, { ...options, trim }, hand);
  ctx.putImageData(pixels, 0, 0);
  return { source, options, image, hand };
}

/** A logo as text to save: as sharp as fits, only smaller when it would be too heavy. */
export function logoToSave(source: HTMLCanvasElement, resolution: LogoResolution): { url: string; width: number; height: number } {
  const chosen = resolution === "original" ? source : toCanvas(source, Number(resolution), true);
  let canvas = chosen;
  let url = canvas.toDataURL("image/png");
  while (url.length > LOGO_IMAGE_MAX && canvas.width > 100) {
    // Browsers that cannot write WebP answer with a PNG
    url = canvas.toDataURL("image/webp", 0.95);
    if (url.length <= LOGO_IMAGE_MAX) break;
    canvas = toCanvas(chosen, Math.round(Math.max(canvas.width, canvas.height) * 0.8));
  }
  return { url, width: canvas.width, height: canvas.height };
}

/** The chosen file with its plain background removed; nothing is sent anywhere. */
export async function readCutout(file: File | undefined, max = SIZE): Promise<Cutout | null> {
  const image = await readImage(file);
  return image ? makeCutout(toCanvas(image, max)) : null;
}
