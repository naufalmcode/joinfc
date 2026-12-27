"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { copyText } from "@/lib/copy-text";

/** Shown once after registering. Only the button closes it, so nobody skips it by accident. */
export default function SaveUsernameModal({ username, onDone }: { username: string; onDone: () => void }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState<boolean | null>(null);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="save-username-title"
        className="bg-gray-800 border border-gray-700 rounded-xl shadow-2xl p-6 max-w-md w-full text-white">
        <h2 id="save-username-title" className="text-xl font-bold">✅ {t("accountCreated")}</h2>
        <p className="text-gray-300 text-sm mt-1">{t("rememberUsername")}</p>

        <div className="mt-4 bg-gray-900 border border-gray-600 rounded-lg p-4 text-center">
          <p className="text-gray-400 text-xs">{t("username")}</p>
          <p className="text-2xl font-bold font-mono break-all select-all mt-1">{username}</p>
        </div>
        <button type="button" autoFocus onClick={async () => setCopied(await copyText(username))}
          className="w-full mt-3 py-3 bg-green-600 hover:bg-green-700 rounded-lg font-semibold transition">
          <span role="status">{copied ? `✓ ${t("usernameCopied")}` : `📋 ${t("copyUsername")}`}</span>
        </button>
        {copied === false && <p role="alert" className="text-red-400 text-sm mt-2">{t("copyFailed")}</p>}

        <p className="mt-4 bg-yellow-900/40 text-yellow-200 rounded-lg p-3 text-sm">📝 {t("saveUsernameTip")}</p>

        <button type="button" onClick={onDone}
          className="w-full mt-4 py-3 border border-gray-600 hover:bg-gray-700 rounded-lg text-sm font-medium transition">
          {t("usernameSaved")}
        </button>
      </div>
    </div>
  );
}
