"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";

export interface Picture { file: string; url: string; title: string }

export const pictureFile = (...parts: string[]) =>
  parts.map((p) => p.replace(/[\\/:*?"<>|\s]+/g, "-").replace(/^[-.]+|[-.]+$/g, "")).filter(Boolean).join("-") + ".png";

// Saved as a file in memory: phones often refuse a long data: link
async function download(image: Picture) {
  const href = URL.createObjectURL(await (await fetch(image.url)).blob());
  const a = document.createElement("a");
  a.href = href;
  a.download = image.file;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 60_000);
}

/** Finished pictures: all at once or one by one. */
export default function PictureGrid({ images }: { images: Picture[] }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);

  async function downloadAll() {
    setBusy(true);
    for (const image of images) {
      await download(image);
      // Browsers drop downloads that start at the same moment
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    setBusy(false);
  }

  return (
    <div>
      <button type="button" onClick={downloadAll} disabled={busy}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
        📥 {t("downloadAllImages")} ({images.length} PNG)
      </button>
      <p className="text-white text-xs mt-2">{t("imagesHint")}</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3">
        {images.map((image) => (
          <div key={image.file} className="bg-gray-700/60 rounded-lg p-2 flex flex-col gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- made in the browser */}
            <img src={image.url} alt={image.title} className="w-full rounded" />
            <button type="button" onClick={() => download(image)}
              className="mt-auto px-2 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded text-xs break-words">📥 {image.title}</button>
          </div>
        ))}
      </div>
    </div>
  );
}
