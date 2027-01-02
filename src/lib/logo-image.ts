import { readImage } from "@/lib/read-image";
import { DEFAULT_CUTOUT, removeBackground, type CutoutOptions } from "@/lib/remove-background";
import type { Cutout, Picture } from "@/lib/poster-layers";

const SIZE = 400;

/** A picture on a canvas, scaled down so that it is quick to work on. */
export function toCanvas(image: Picture, max = SIZE): HTMLCanvasElement {
  const scale = Math.min(1, max / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export function makeCutout(source: HTMLCanvasElement, options: CutoutOptions = DEFAULT_CUTOUT): Cutout {
  const image = toCanvas(source, Math.max(source.width, source.height));
  const ctx = image.getContext("2d")!;
  const pixels = ctx.getImageData(0, 0, image.width, image.height);
  removeBackground(pixels.data, image.width, image.height, options);
  ctx.putImageData(pixels, 0, 0);
  return { source, options, image };
}

/** The chosen file with its plain background removed; nothing is sent anywhere. */
export async function readCutout(file: File | undefined, max = SIZE): Promise<Cutout | null> {
  const image = await readImage(file);
  return image ? makeCutout(toCanvas(image, max)) : null;
}

/**
 * A chosen logo file as a small PNG, its plain background removed. Small enough
 * to keep in the database.
 */
export async function prepareLogo(file: File | undefined): Promise<string | null> {
  return (await readCutout(file))?.image.toDataURL("image/png") ?? null;
}
