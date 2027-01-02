"use client";

import LoadingBar from "@/components/LoadingBar";
import { useEffect, useState } from "react";
import Link from "next/link";
import NameField from "@/components/NameField";
import { NICKNAME_EVENT } from "@/components/PlayerBar";
import { apiErrorText, useI18n } from "@/lib/i18n";

export default function ProfilePage() {
  const { t } = useI18n();
  const [me, setMe] = useState<{ username: string; nickname: string } | null>(null);
  const [nickname, setNickname] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // Without a session PlayerBar leaves for the login page
    fetch("/api/players/me").then((r) => r.json()).then((d) => {
      if (!d.data) return;
      setMe(d.data);
      setNickname(d.data.nickname);
    }).catch(() => {});
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/players/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname }),
      });
      const data = await res.json();
      if (data.success) {
        setMe(data.data);
        setNickname(data.data.nickname);
        window.dispatchEvent(new CustomEvent(NICKNAME_EVENT, { detail: data.data.nickname }));
        setMessage({ ok: true, text: "nicknameSaved" });
      } else {
        setMessage({ ok: false, text: data.error });
      }
    } catch {
      setMessage({ ok: false, text: "somethingWrong" });
    }
    setSaving(false);
  }

  async function handleLogout() {
    const res = await fetch("/api/players/session", { method: "DELETE" }).catch(() => null);
    if (res?.ok) window.location.replace("/masuk");
    else setMessage({ ok: false, text: "somethingWrong" });
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="max-w-md mx-auto px-4 pt-20 pb-12">
        <Link href="/" className="inline-block px-4 py-2 mb-6 rounded-lg text-sm font-medium bg-green-600 hover:bg-green-700 transition">{t("backToHome")}</Link>
        <div className="bg-gray-800 rounded-xl p-6 md:p-8">
          <h1 className="text-2xl font-bold mb-6">{t("profile")}</h1>
          {!me ? <LoadingBar /> : (
            <>
              <p className="text-white text-sm">{t("username")}</p>
              <p className="text-lg font-semibold break-all">{me.username}</p>
              <p className="text-xs text-white mt-1 mb-6">{t("usernameSecret")}</p>
              <form onSubmit={handleSave} className="space-y-4">
                <NameField kind="nickname" value={nickname} onChange={setNickname} current={me.nickname} />
                {message && <p role="alert" className={`text-sm ${message.ok ? "text-green-400" : "text-red-400"}`}>{apiErrorText(t, message.text, "somethingWrong")}</p>}
                <button type="submit" disabled={saving || nickname === me.nickname} className="w-full py-3 bg-green-600 hover:bg-green-700 rounded-lg font-semibold transition disabled:opacity-50">
                  {saving ? t("loading") : t("save")}
                </button>
              </form>
              <button onClick={handleLogout} className="w-full mt-3 py-3 border border-gray-600 hover:bg-gray-700 rounded-lg text-sm font-medium transition">{t("logout")}</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
