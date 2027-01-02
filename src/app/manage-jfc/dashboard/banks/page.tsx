"use client";

import { WhenLoaded } from "@/components/LoadingBar";
import { useRefreshOnReturn } from "@/lib/use-refresh-on-return";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";

interface Account { key: string; bankName: string; accountNumber: string; accountName: string; active: boolean }

/** Every payment account used so far; only the active ones are offered for new events. */
export default function BanksPage() {
  const { t } = useI18n();
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = () => fetch("/api/bank-accounts").then((r) => r.json()).then((d) => d.success && setAccounts(d.data)).catch(() => setFailed(true));
  useEffect(() => { load(); }, []);
  useRefreshOnReturn(load);

  async function change(key: string, active: boolean) {
    setFailed(false);
    const res = await fetch("/api/bank-accounts", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, active }),
    }).catch(() => null);
    if (!res?.ok) setFailed(true);
    await load();
  }

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold text-white">{t("bankList")}</h1>
      <p className="text-sm text-white">{t("bankListHint")}</p>
      {failed && <p role="alert" className="text-sm text-red-400">{t("saveFailed")}</p>}
      {!accounts && <WhenLoaded>{null}</WhenLoaded>}
      {accounts?.length === 0 && <p className="text-sm text-white">{t("bankListEmpty")}</p>}
      <ul className="space-y-3">
        {accounts?.map((a) => (
          <li key={a.key} className={`flex flex-wrap items-center gap-4 rounded-xl border border-gray-700 border-l-4 bg-gray-800 p-4 ${a.active ? "border-l-green-500" : "border-l-gray-500 opacity-70"}`}>
            <div className="flex-1 min-w-[180px]">
              <p className="text-white font-semibold">{a.bankName || "-"}</p>
              <p className="text-lg font-bold tracking-wide text-white break-all">{a.accountNumber}</p>
              <p className="text-sm text-white">a/n {a.accountName || "-"}</p>
            </div>
            <select value={a.active ? "1" : "0"} onChange={(e) => change(a.key, e.target.value === "1")} aria-label={`${t("bankStatus")} ${a.accountNumber}`}
              className="px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input">
              <option value="1">{t("bankActive")}</option>
              <option value="0">{t("bankInactive")}</option>
            </select>
          </li>
        ))}
      </ul>
    </div>
  );
}
