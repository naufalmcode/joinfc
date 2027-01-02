"use client";

import { useI18n } from "@/lib/i18n";
import { prepareLogo } from "@/lib/logo-image";
import { loadImage } from "@/lib/read-image";
import type { Sponsor } from "@/lib/poster-canvas";

export type SponsorRow = Sponsor & { id: number };
export const MAX_SPONSORS = 6;
const ic = "px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input";

/** Sponsors shown at the foot of the poster. Changes here are for this poster only. */
export default function PosterSponsors({ sponsors, onChange }: { sponsors: SponsorRow[]; onChange: React.Dispatch<React.SetStateAction<SponsorRow[]>> }) {
  const { t } = useI18n();
  const change = (id: number, patch: Partial<Sponsor>) => onChange((list) => list.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  return (
    <fieldset className="space-y-2">
      <legend className="text-gray-300 text-sm mb-1">{t("posterSponsors")}</legend>
      {sponsors.map((s) => (
        <div key={s.id} className="bg-gray-700/50 rounded-lg p-2 space-y-1">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- already loaded in the browser */}
            {s.logo && <img src={s.logo.src} alt="" className="h-9 w-9 object-contain" />}
            <input value={s.name} onChange={(e) => change(s.id, { name: e.target.value })} maxLength={40} placeholder={t("sponsorName")} aria-label={t("sponsorName")} className={`${ic} flex-1 min-w-0`} />
            <button type="button" onClick={() => onChange((list) => list.filter((x) => x.id !== s.id))} className="text-red-400 text-xs underline">{t("delete")}</button>
          </div>
          <input type="file" accept="image/*" aria-label={t("sponsorLogo")} className={`${ic} w-full`}
            onChange={async (e) => {
              const url = await prepareLogo(e.target.files?.[0]);
              change(s.id, { logo: url ? await loadImage(url) : null });
            }} />
        </div>
      ))}
      {sponsors.length < MAX_SPONSORS && (
        <button type="button" onClick={() => onChange((list) => [...list, { id: Date.now(), name: "", logo: null }])} className="text-blue-400 text-sm underline">+ {t("sponsorAdd")}</button>
      )}
    </fieldset>
  );
}
