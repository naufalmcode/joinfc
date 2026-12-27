"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { parseBankAccount } from "@/lib/bank-account";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API is missing on http and in some in-app browsers
    const el = document.createElement("textarea");
    el.value = text;
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    el.remove();
    return ok;
  }
}

/** Transfer details with a copy button for the account number. */
export default function BankAccountInfo({ value }: { value: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const bank = parseBankAccount(value);

  if (!bank) return <p className="text-white font-medium select-text">{value}</p>;

  async function handleCopy(number: string) {
    if (!(await copyText(number))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="mt-1 space-y-1">
      {bank.bankName && <p className="text-white font-medium">{bank.bankName}</p>}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-white text-xl font-bold tracking-wide select-all break-all">{bank.accountNumber}</span>
        <button type="button" onClick={() => handleCopy(bank.accountNumber)} aria-live="polite"
          className={`px-3 py-1.5 rounded-lg text-sm font-medium text-white transition ${
            copied ? "bg-green-600" : "bg-gray-600 hover:bg-gray-500"
          }`}>
          {copied ? `✓ ${t("copied")}` : `📋 ${t("copy")}`}
        </button>
      </div>
      {bank.accountName && <p className="text-gray-300 text-sm">a/n {bank.accountName}</p>}
    </div>
  );
}
