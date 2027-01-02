// Optional background removal by an open model that runs in the browser
// (transformers.js). The picture never leaves the device; only the model
// itself is downloaded, once, from huggingface.co.
import type { BackgroundRemovalPipeline } from "@huggingface/transformers";

// MODNet, Apache-2.0, made for people. Heavier general models ran out of
// memory in the browser, and the lighter ones have licences that do not fit.
export const CUTOUT_SIZE = "26 MB";

let loaded: Promise<BackgroundRemovalPipeline> | null = null;

function load() {
  if (!loaded) {
    loaded = import("@huggingface/transformers").then(({ pipeline }) => pipeline("background-removal", "Xenova/modnet", { dtype: "fp32" }));
    // A failed download can be tried again
    loaded.catch(() => { loaded = null; });
  }
  return loaded;
}

export async function aiCutout(source: HTMLCanvasElement): Promise<HTMLCanvasElement> {
  const remove = await load();
  const output = await remove(source.toDataURL("image/png"));
  const result = (Array.isArray(output) ? output[0] : output).toCanvas();
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  canvas.getContext("2d")!.drawImage(result as CanvasImageSource, 0, 0, canvas.width, canvas.height);
  return canvas;
}
