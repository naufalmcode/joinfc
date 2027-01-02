"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { enUS, id as idLocale } from "date-fns/locale";
import NameField from "@/components/NameField";
import SaveUsernameModal from "@/components/SaveUsernameModal";
import { apiErrorText, LanguageToggle, useI18n } from "@/lib/i18n";
import { MIN_AGE, MIN_BIRTH_YEAR, nicknameKey, normalizeUsername, usernameProblems, safeNextPath } from "@/lib/player-rules";
import UsernameProblems from "@/components/UsernameProblems";

function openNextPage() {
  window.location.replace(safeNextPath(new URLSearchParams(window.location.search).get("next")));
}

const inputClass = "w-full px-4 py-3 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none";

export default function LoginPage() {
  const { t, locale } = useI18n();
  const [view, setView] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [nickname, setNickname] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // Set after registering, to show the username before going on
  const [registered, setRegistered] = useState<string | null>(null);

  // Someone who is still signed in goes straight on
  useEffect(() => {
    fetch("/api/players/me").then((r) => { if (r.ok) openNextPage(); }).catch(() => {});
  }, []);

  function show(next: "login" | "register") {
    setView(next);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // The reason is written under the field already: go there instead of asking the server
    const name = normalizeUsername(username);
    if (view === "register" ? usernameProblems(name).length > 0 : /\s/.test(name)) {
      return (e.currentTarget as HTMLFormElement).querySelector<HTMLInputElement>('input[name="username"]')?.focus();
    }
    if (view === "register" && nicknameKey(nickname) === normalizeUsername(username).toLowerCase()) return setError("nicknameIsUsername");
    setLoading(true);
    setError("");
    const [path, body] = view === "login"
      ? ["/api/players/session", { username }]
      : ["/api/players", { username, nickname, birthMonth: Number(birthMonth), birthYear: Number(birthYear) }];
    try {
      const res = await fetch(path as string, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        // Stays "loading" until the page changes
        if (view === "register") return setRegistered(data.data.username);
        return openNextPage();
      }
      setError(data.error || "somethingWrong");
    } catch {
      setError("somethingWrong");
    }
    setLoading(false);
  }

  const lastYear = new Date().getFullYear() - MIN_AGE;
  const dateLocale = locale === "id" ? idLocale : enUS;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-900 text-white px-4 py-16">
      <div className="fixed top-4 right-4"><LanguageToggle /></div>
      {registered && <SaveUsernameModal username={registered} onDone={openNextPage} />}
      <div className="bg-gray-800 p-6 md:p-8 rounded-xl w-full max-w-md">
        <h1 className="text-2xl font-bold">{t(view === "login" ? "playerLogin" : "playerRegister")}</h1>
        <p className="text-white text-sm mt-1 mb-6">{t(view === "login" ? "playerLoginHint" : "playerRegisterHint")}</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {view === "login" ? (
            <label className="block">
              <span className="block text-white text-sm mb-1">{t("username")}</span>
              <input name="username" value={username} onChange={(e) => setUsername(e.target.value)} onBlur={() => setUsername(normalizeUsername(username))}
                autoComplete="username" autoCapitalize="none" spellCheck={false} required className={inputClass} />
              {/\s/.test(normalizeUsername(username)) && <UsernameProblems problems={[{ code: "space" }]} />}
            </label>
          ) : (
            <>
              <div>
                <NameField kind="username" value={username} onChange={setUsername} />
                <p className="text-xs text-white mt-1">{t("usernameHint")}</p>
              </div>
              <NameField kind="nickname" value={nickname} onChange={setNickname} />
              <fieldset>
                <legend className="text-white text-sm mb-1">{t("birth")}</legend>
                <div className="grid grid-cols-2 gap-3">
                  <select name="birthMonth" aria-label={t("birthMonth")} value={birthMonth} onChange={(e) => setBirthMonth(e.target.value)} required className={inputClass}>
                    <option value="">{t("birthMonth")}</option>
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i} value={i + 1}>{format(new Date(2000, i, 1), "MMMM", { locale: dateLocale })}</option>
                    ))}
                  </select>
                  <select name="birthYear" aria-label={t("birthYear")} value={birthYear} onChange={(e) => setBirthYear(e.target.value)} required className={inputClass}>
                    <option value="">{t("birthYear")}</option>
                    {Array.from({ length: lastYear - MIN_BIRTH_YEAR + 1 }, (_, i) => (
                      <option key={i} value={lastYear - i}>{lastYear - i}</option>
                    ))}
                  </select>
                </div>
                <p className="text-xs text-white mt-1">{t("birthPrivate")}</p>
              </fieldset>
            </>
          )}

          {error && <p role="alert" className="text-red-400 text-sm">{apiErrorText(t, error, "somethingWrong")}</p>}

          <button type="submit" disabled={loading} className="w-full py-3 bg-green-600 hover:bg-green-700 rounded-lg font-semibold transition disabled:opacity-50">
            {loading ? t("loading") : t(view === "login" ? "login" : "createAccount")}
          </button>
        </form>

        <button type="button" onClick={() => show(view === "login" ? "register" : "login")}
          className="w-full mt-3 py-3 border border-gray-600 hover:bg-gray-700 rounded-lg text-sm font-medium transition">
          {t(view === "login" ? "noAccountYet" : "haveAccount")}
        </button>
      </div>
    </div>
  );
}
