"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { isShirtNumber, SHIRT_NUMBER_MAX } from "@/lib/shirt-numbers";

/** Lets the admin change the shirt numbers of one team. */
export default function TeamNumbers({ members, numbers, custom, disabled, onSave }: {
  members: { id: string; name: string }[];
  numbers: Map<string, number>;
  custom: Record<string, number>;
  disabled: boolean;
  onSave: (next: Record<string, number>) => Promise<boolean>;
}) {
  const { t } = useI18n();
  const [error, setError] = useState("");
  const sorted = [...members].sort((a, b) => numbers.get(a.id)! - numbers.get(b.id)!);

  function change(id: string, input: HTMLInputElement) {
    const text = input.value.trim();
    const value = Number(text);
    setError("");
    if (text === String(numbers.get(id))) return;
    // Only numbers of people still in the team count
    const next = Object.fromEntries(members.filter((m) => m.id !== id && custom[m.id]).map((m) => [m.id, custom[m.id]]));
    if (text !== "") {
      const other = members.find((m) => next[m.id] === value);
      if (!isShirtNumber(value) || other) {
        setError(other ? `${t("shirtNumberTaken")} ${other.name}` : t("shirtNumberInvalid"));
        input.value = String(numbers.get(id));
        return;
      }
      next[id] = value;
    } else if (!custom[id]) {
      input.value = String(numbers.get(id));
      return;
    }
    onSave(next);
  }

  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer text-blue-300">👕 {t("shirtNumbersEdit")}</summary>
      <p className="text-xs text-gray-400 my-1">{t("shirtNumbersHint")}</p>
      <ul className="space-y-1">
        {sorted.map((m) => (
          <li key={m.id} className="flex items-center gap-2">
            {/* A new key shows the number again after it changed elsewhere */}
            <input key={numbers.get(m.id)} type="number" inputMode="numeric" min={1} max={SHIRT_NUMBER_MAX} disabled={disabled}
              defaultValue={numbers.get(m.id)} aria-label={`${t("shirtNumber")} ${m.name}`}
              onBlur={(e) => change(m.id, e.target)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
              className="w-16 px-2 py-1 bg-gray-700 text-white rounded border border-gray-600 admin-input" />
            <span className="min-w-0 break-words text-gray-200">{m.name}</span>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="text-red-400 mt-1">{error}</p>}
    </details>
  );
}
