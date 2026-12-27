"use client";

import { createContext, useContext, useSyncExternalStore, ReactNode } from "react";
import { translations, Locale, TranslationKey } from "./translations";

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
}

const I18nContext = createContext<I18nContextType>({
  locale: "id",
  setLocale: () => {},
  t: (key) => translations.id[key],
});

const LANG_KEY = "jfc_lang";
const LANG_EVENT = "jfc_lang_change";

function subscribeLocale(onChange: () => void) {
  window.addEventListener(LANG_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(LANG_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function getLocale(): Locale {
  return localStorage.getItem(LANG_KEY) === "en" ? "en" : "id";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore<Locale>(subscribeLocale, getLocale, () => "id");

  function setLocale(l: Locale) {
    localStorage.setItem(LANG_KEY, l);
    window.dispatchEvent(new Event(LANG_EVENT));
  }

  function t(key: TranslationKey): string {
    return translations[locale][key] || translations.id[key] || key;
  }

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

/** APIs answer with a translation key where they can, otherwise with plain text. */
export function apiErrorText(t: (key: TranslationKey) => string, error: string | undefined, fallback: TranslationKey): string {
  if (!error) return t(fallback);
  return error in translations.id ? t(error as TranslationKey) : error;
}

export function useI18n() {
  return useContext(I18nContext);
}

export function LanguageToggle() {
  const { locale, setLocale } = useI18n();

  return (
    <div className="flex items-center gap-1 bg-gray-800 rounded-full p-1">
      <button
        onClick={() => setLocale("id")}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition ${
          locale === "id" ? "bg-green-600 text-white" : "text-gray-400 hover:text-white"
        }`}
      >
        <svg className="w-4 h-3 rounded-sm overflow-hidden flex-shrink-0" viewBox="0 0 20 14">
          <rect width="20" height="7" fill="#FF0000" />
          <rect y="7" width="20" height="7" fill="#FFFFFF" />
        </svg>
        ID
      </button>
      <button
        onClick={() => setLocale("en")}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition ${
          locale === "en" ? "bg-green-600 text-white" : "text-gray-400 hover:text-white"
        }`}
      >
        <svg className="w-4 h-3 rounded-sm overflow-hidden flex-shrink-0" viewBox="0 0 60 30">
          <clipPath id="s"><path d="M0,0 v30 h60 v-30 z"/></clipPath>
          <clipPath id="t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath>
          <g clipPath="url(#s)">
            <path d="M0,0 v30 h60 v-30 z" fill="#012169"/>
            <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6"/>
            <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#t)" stroke="#C8102E" strokeWidth="4"/>
            <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10"/>
            <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6"/>
          </g>
        </svg>
        EN
      </button>
    </div>
  );
}
