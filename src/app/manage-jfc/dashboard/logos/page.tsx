"use client";

import { useRefreshOnReturn } from "@/lib/use-refresh-on-return";
import { useEffect, useMemo, useRef, useState } from "react";
import { apiErrorText, useI18n } from "@/lib/i18n";
import { LOGO_NAME_MAX, LOGO_RESOLUTIONS, type LogoResolution } from "@/lib/logo-rules";
import { LOGO_SIZE_MAX, logoToSave, readCutout } from "@/lib/logo-image";
import type { Cutout } from "@/lib/poster-layers";
import CutoutControls from "../events/CutoutControls";

interface Logo { id: string; name: string; image: string; kind: string }
const RESOLUTION_KEYS = { original: "resolutionOriginal", "512": "resolutionSmall", "1024": "resolutionNormal", "2048": "resolutionLarge" } as const;
const KINDS = [["joinfc", "logoKindClub"], ["sponsor", "logoKindSponsor"]] as const;

const ic = "w-full px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input";

export default function LogosPage() {
  const { t } = useI18n();
  const [logos, setLogos] = useState<Logo[]>([]);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"joinfc" | "sponsor">("joinfc");
  // The chosen file, with and without its background, until it is saved
  const [cut, setCut] = useState<Cutout | null>(null);
  const [strip, setStrip] = useState(true);
  const [resolution, setResolution] = useState<LogoResolution>("original");
  const made = useMemo(() => (cut ? logoToSave(strip ? cut.image : cut.original ?? cut.source, resolution) : null), [cut, strip, resolution]);
  const image = made?.url ?? "";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // A saved logo opened to look at
  const [shown, setShown] = useState<Logo | null>(null);
  const [newName, setNewName] = useState("");
  const [renameError, setRenameError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const load = () => fetch("/api/logos").then((r) => r.json()).then((d) => d.success && setLogos(d.data)).catch(() => {});
  useEffect(() => { load(); }, []);
  useRefreshOnReturn(load);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/logos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, image, kind }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (data?.success) {
      setName("");
      setCut(null);
      if (fileInput.current) fileInput.current.value = "";
      await load();
    } else setError(apiErrorText(t, data?.error, "saveFailed"));
    setBusy(false);
  }

  async function rename(e: React.FormEvent) {
    e.preventDefault();
    if (!shown) return;
    setBusy(true);
    setRenameError("");
    const data = await fetch(`/api/logos/${shown.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName }),
    }).then((r) => r.json()).catch(() => null);
    if (data?.success) {
      await load();
      setShown(null);
    } else setRenameError(apiErrorText(t, data?.error, "saveFailed"));
    setBusy(false);
  }

  async function remove(logo: Logo) {
    if (!window.confirm(`${t("delete")} "${logo.name}"?`)) return;
    await fetch(`/api/logos/${logo.id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-white mb-2">{t("logos")}</h1>
      <p className="text-white text-sm mb-6">{t("logosHint")}</p>
      <form onSubmit={add} className="bg-gray-800 rounded-xl p-5 space-y-3 max-w-md">
        <label className="block text-white text-sm">{t("logoKindLabel")}
          <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={`${ic} mt-1`}>
            {KINDS.map(([value, key]) => <option key={value} value={value}>{t(key)}</option>)}
          </select>
        </label>
        <label className="block text-white text-sm">{t(kind === "sponsor" ? "sponsorName" : "logoNameLabel")}
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={LOGO_NAME_MAX} required className={`${ic} mt-1`} />
        </label>
        <label className="block text-white text-sm">{t("logoFile")}
          <input ref={fileInput} type="file" accept="image/*" required className={`${ic} mt-1`}
            onChange={async (e) => {
              setCut(await readCutout(e.target.files?.[0], LOGO_SIZE_MAX));
              setStrip(true);
            }} />
        </label>
        <label className="block text-white text-sm">{t("resolution")}
          <select value={resolution} onChange={(e) => setResolution(e.target.value as LogoResolution)} className={`${ic} mt-1`}>
            {LOGO_RESOLUTIONS.map((r) => <option key={r} value={r}>{t(RESOLUTION_KEYS[r])}{r === "original" ? "" : ` (${r} px)`}</option>)}
          </select>
        </label>
        {cut && (
          <div className="rounded-xl border border-gray-600 p-3 space-y-3">
            <p className="text-white text-sm">{t("logoPreview")}</p>
            {/* The squares show which parts are see-through */}
            <div className="flex justify-center rounded-lg p-2 bg-[repeating-conic-gradient(#6b7280_0_25%,#9ca3af_0_50%)] bg-[length:16px_16px]">
              {/* eslint-disable-next-line @next/next/no-img-element -- made in the browser */}
              <img src={image} alt={name || t("logoPreview")} className="max-h-72 max-w-full" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {([[true, "logoStrip"], [false, "logoKeep"]] as const).map(([value, key]) => (
                <button key={key} type="button" aria-pressed={strip === value} onClick={() => setStrip(value)}
                  className={`px-3 py-2 rounded-lg border-2 text-sm text-white ${strip === value ? "border-green-500 bg-green-900/30" : "border-gray-600 bg-gray-700"}`}>
                  {t(key)}
                </button>
              ))}
            </div>
            {strip && <CutoutControls cut={cut} onChange={setCut} />}
            {made && <p className="text-white text-xs">{t("resolutionSaved")}: {made.width}×{made.height}. {t("resolutionHint")}</p>}
          </div>
        )}
        {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
        <button type="submit" disabled={busy || !image} className="px-4 py-2 rounded-lg admin-btn-primary text-sm font-medium disabled:opacity-50">{t("logoAdd")}</button>
      </form>
      {KINDS.map(([value, key]) => (
        <section key={value} className="mt-6">
          <h2 className="text-white font-bold">{t(key)}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
            {logos.filter((logo) => logo.kind === value).map((logo) => (
              <div key={logo.id} className="bg-gray-800 rounded-xl p-3 flex flex-col items-center gap-2">
                <button type="button" onClick={() => { setShown(logo); setNewName(logo.name); setRenameError(""); }} aria-label={`${t("logoPreview")}: ${logo.name}`} className="w-full rounded-lg p-1 hover:bg-gray-700">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a data URL */}
                  <img src={logo.image} alt={logo.name} className="h-24 w-full object-contain" />
                  <span className="block text-blue-400 text-xs mt-1">🔍 {t("logoPreview")}</span>
                </button>
                <p className="text-white text-sm text-center break-words">{logo.name}</p>
                <button type="button" onClick={() => remove(logo)} className="mt-auto px-2 py-0.5 bg-red-700 hover:bg-red-600 text-white rounded text-xs">{t("delete")}</button>
              </div>
            ))}
          </div>
        </section>
      ))}
      {shown && (
        <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={shown.name} onClick={() => setShown(null)}>
          <form onSubmit={rename} className="w-full max-w-md max-h-full overflow-y-auto rounded-2xl bg-gray-800 p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-center rounded-lg p-3 bg-[repeating-conic-gradient(#6b7280_0_25%,#9ca3af_0_50%)] bg-[length:16px_16px]">
              {/* eslint-disable-next-line @next/next/no-img-element -- a data URL */}
              <img src={shown.image} alt={shown.name} className="w-full max-h-[50vh] object-contain" />
            </div>
            <label className="block text-white text-sm">{t(shown.kind === "sponsor" ? "sponsorName" : "logoNameLabel")}
              <input value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={LOGO_NAME_MAX} required className={`${ic} mt-1`} />
            </label>
            {renameError && <p role="alert" className="text-red-400 text-sm">{renameError}</p>}
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setShown(null)} className="px-4 py-2 rounded-lg bg-gray-700 text-white text-sm">{t("closeView")}</button>
              <button type="submit" disabled={busy || !newName.trim() || newName.trim() === shown.name} className="px-4 py-2 rounded-lg admin-btn-primary text-sm font-medium disabled:opacity-50">{t(busy ? "saving" : "save")}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
