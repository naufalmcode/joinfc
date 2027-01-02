"use client";

import { useEffect, useRef, useState } from "react";
import { apiErrorText, useI18n } from "@/lib/i18n";
import { LOGO_NAME_MAX } from "@/lib/logo-rules";
import { prepareLogo } from "@/lib/logo-image";

interface Logo { id: string; name: string; image: string; kind: string }
const KINDS = [["joinfc", "logoKindClub"], ["sponsor", "logoKindSponsor"]] as const;

const ic = "w-full px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input";

export default function LogosPage() {
  const { t } = useI18n();
  const [logos, setLogos] = useState<Logo[]>([]);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"joinfc" | "sponsor">("joinfc");
  const [image, setImage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const load = () => fetch("/api/logos").then((r) => r.json()).then((d) => d.success && setLogos(d.data)).catch(() => {});
  useEffect(() => { load(); }, []);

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
      setImage("");
      if (fileInput.current) fileInput.current.value = "";
      await load();
    } else setError(apiErrorText(t, data?.error, "saveFailed"));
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
      <p className="text-gray-400 text-sm mb-6">{t("logosHint")}</p>
      <form onSubmit={add} className="bg-gray-800 rounded-xl p-5 space-y-3 max-w-md">
        <label className="block text-gray-300 text-sm">{t("logoKindLabel")}
          <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={`${ic} mt-1`}>
            {KINDS.map(([value, key]) => <option key={value} value={value}>{t(key)}</option>)}
          </select>
        </label>
        <label className="block text-gray-300 text-sm">{t(kind === "sponsor" ? "sponsorName" : "logoNameLabel")}
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={LOGO_NAME_MAX} required className={`${ic} mt-1`} />
        </label>
        <label className="block text-gray-300 text-sm">{t("logoFile")}
          <input ref={fileInput} type="file" accept="image/*" required className={`${ic} mt-1`}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              setImage((await prepareLogo(file)) || "");
            }} />
        </label>
        {/* eslint-disable-next-line @next/next/no-img-element -- made in the browser */}
        {image && <img src={image} alt={name} className="h-24 rounded bg-gray-700 p-1" />}
        {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
        <button type="submit" disabled={busy || !image} className="px-4 py-2 rounded-lg admin-btn-primary text-sm font-medium disabled:opacity-50">{t("logoAdd")}</button>
      </form>
      {KINDS.map(([value, key]) => (
        <section key={value} className="mt-6">
          <h2 className="text-white font-bold">{t(key)}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
            {logos.filter((logo) => logo.kind === value).map((logo) => (
              <div key={logo.id} className="bg-gray-800 rounded-xl p-3 flex flex-col items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- a data URL */}
                <img src={logo.image} alt={logo.name} className="h-24 w-full object-contain" />
                <p className="text-white text-sm text-center break-words">{logo.name}</p>
                <button type="button" onClick={() => remove(logo)} className="mt-auto px-2 py-0.5 bg-red-700 hover:bg-red-600 text-white rounded text-xs">{t("delete")}</button>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
