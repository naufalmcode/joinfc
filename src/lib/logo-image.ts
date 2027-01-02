import { readImage } from "@/lib/read-image";
import { removeBackground } from "@/lib/remove-background";

const SIZE = 400;

/**
 * A chosen logo file as a small PNG, its plain background removed. Small enough
 * to keep in the database; nothing is sent anywhere.
 */
export async function prepareLogo(file: File | undefined): Promise<string | null> {
  const image = await readImage(file);
  if (!image) return null;
  const scale = Math.min(1, SIZE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  removeBackground(pixels.data, canvas.width, canvas.height);
  ctx.putImageData(pixels, 0, 0);
  return canvas.toDataURL("image/png");
}
