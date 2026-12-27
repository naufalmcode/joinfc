"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { isExampleUsername, isValidNickname, isValidUsername, normalizeUsername } from "@/lib/player-rules";

/** Username or nickname input that says whether the name is still free. */
export default function NameField({ kind, value, onChange, current }: {
  kind: "username" | "nickname";
  value: string;
  onChange: (value: string) => void;
  /** The saved name, which needs no check. */
  current?: string;
}) {
  const { t } = useI18n();
  const [checked, setChecked] = useState<{ value: string; free: boolean } | null>(null);
  const valid = kind === "username" ? isValidUsername(normalizeUsername(value)) : isValidNickname(value);
  const isExample = kind === "username" && isExampleUsername(normalizeUsername(value));
  const shouldCheck = valid && !isExample && value !== current;

  useEffect(() => {
    if (!shouldCheck) return;
    const timer = setTimeout(() => {
      fetch(`/api/players/availability?${kind}=${encodeURIComponent(value)}`)
        .then((r) => r.json())
        .then((d) => { if (d.data) setChecked({ value, free: d.data[kind] }); })
        .catch(() => {}); // saving checks again
    }, 400);
    return () => clearTimeout(timer);
  }, [kind, value, shouldCheck]);

  // An answer for something typed earlier says nothing about the current text
  const free = isExample ? false : shouldCheck && checked?.value === value ? checked.free : null;

  return (
    <label className="block">
      <span className="block text-gray-300 text-sm mb-1">{t(kind)}</span>
      <input
        name={kind}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={kind === "username" ? "username" : "nickname"}
        autoCapitalize={kind === "username" ? "none" : "words"}
        spellCheck={false}
        required
        className="w-full px-4 py-3 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
      />
      <span className={`block text-xs mt-1 ${free === null ? "text-gray-400" : free ? "text-green-400" : "text-red-400"}`}>
        {free === null
          ? t(kind === "username" ? "usernameInvalid" : "nicknameInvalid")
          : free ? `✓ ${t("nameFree")}` : `✗ ${t(isExample ? "usernameExample" : kind === "username" ? "usernameTaken" : "nicknameTaken")}`}
      </span>
    </label>
  );
}
