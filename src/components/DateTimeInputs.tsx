"use client";

import { useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n";
import { isValidDateInput } from "@/lib/event-time";

// Native date and time inputs follow the device language (AM/PM, month first),
// so these fix the format to YYYY/MM/DD and 24-hour time.

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"));

/** Text date input. `value` is "YYYY/MM/DD", possibly partly typed. */
export function DateInput({ value, onChange, className, label }: {
  value: string;
  onChange: (value: string) => void;
  className: string;
  label: string;
}) {
  const { t } = useI18n();
  const textRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);
  const valid = isValidDateInput(value);

  useEffect(() => {
    textRef.current?.setCustomValidity(value && !valid ? t("dateInvalid") : "");
  }, [value, valid, t]);

  function handleType(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value.replace(/-/g, "/").replace(/[^\d/]/g, "");
    const typingAtEnd = raw.length > value.length && e.target.selectionStart === e.target.value.length;
    if (!typingAtEnd) return onChange(raw);
    // Add the slashes while typing; leave the text alone when fixing the middle
    const digits = raw.replace(/\D/g, "").slice(0, 8);
    onChange([digits.slice(0, 4), digits.slice(4, 6), digits.slice(6)].filter(Boolean).join("/"));
  }

  return (
    <div className="relative">
      <input ref={textRef} type="text" inputMode="numeric" value={value} onChange={handleType}
        placeholder="YYYY/MM/DD" maxLength={10} aria-label={label} className={`${className} !pr-11`} required />
      <input ref={pickerRef} type="date" tabIndex={-1} aria-hidden="true"
        value={valid ? value.replace(/\//g, "-") : ""}
        onChange={(e) => onChange(e.target.value.replace(/-/g, "/"))}
        className="absolute right-0 bottom-0 w-10 h-full opacity-0 pointer-events-none" />
      <button type="button" onClick={() => pickerRef.current?.showPicker()} aria-label={t("openCalendar")}
        className="absolute right-0 top-0 h-full w-10 flex items-center justify-center">📅</button>
    </div>
  );
}

/** 24-hour time as hour and minute dropdowns. `value` is "HH:mm" or "". */
export function TimeInput({ value, onChange, className, label, required }: {
  value: string;
  onChange: (value: string) => void;
  className: string;
  label: string;
  required?: boolean;
}) {
  const { t } = useI18n();
  const [hour = "", minute = ""] = value.split(":");
  // Keep a stored minute that is not a multiple of 5
  const minutes = minute && !MINUTES.includes(minute) ? [...MINUTES, minute].sort() : MINUTES;
  const cls = `${className} !px-2 text-center`;

  return (
    <div className="flex items-center gap-1">
      <select value={hour} required={required} aria-label={`${label} - ${t("hour")}`} className={cls}
        onChange={(e) => onChange(e.target.value ? `${e.target.value}:${minute || "00"}` : "")}>
        <option value="">--</option>
        {HOURS.map((h) => <option key={h} value={h}>{h}</option>)}
      </select>
      <span className="text-white font-bold">:</span>
      <select value={minute} disabled={!hour} aria-label={`${label} - ${t("minute")}`} className={cls}
        onChange={(e) => onChange(`${hour}:${e.target.value}`)}>
        {!hour && <option value="">--</option>}
        {minutes.map((m) => <option key={m} value={m}>{m}</option>)}
      </select>
    </div>
  );
}
