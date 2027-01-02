import { addDays, format, isValid, parse, type Locale } from "date-fns";

// Event times are always Jakarta time (WIB, UTC+7, no daylight saving),
// whatever time zone the visitor's device or the server uses.
const WIB_OFFSET_MINUTES = 7 * 60;

function utcFieldsAsLocal(value: string, addMinutes = 0): Date {
  const utc = new Date(value);
  return new Date(
    utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate(),
    utc.getUTCHours(), utc.getUTCMinutes() + addMinutes
  );
}

/** The event to work on: the next one to come (or still today), else the last one that was. */
export function currentEvent<T extends { eventDate: string }>(events: T[], now: Date = new Date()): T | null {
  const time = (e: T) => new Date(e.eventDate).getTime();
  const sorted = [...events].sort((a, b) => time(a) - time(b));
  // An event stays current for the rest of the day it is played
  return sorted.find((e) => time(e) >= now.getTime() - 12 * 60 * 60 * 1000) ?? sorted.at(-1) ?? null;
}

/** A Date whose local fields (hours, day, ...) read as WIB. For display only. */
export function toWib(value: string): Date {
  return utcFieldsAsLocal(value, WIB_OFFSET_MINUTES);
}

/** Formats createdAt/paidAt, which jakartaNow() already stores as WIB. */
export function formatStoredWib(value: string, pattern: string, locale?: Locale): string {
  return format(utcFieldsAsLocal(value), pattern, { locale });
}

/** True for a complete, existing "YYYY/MM/DD" date. */
export function isValidDateInput(value: string): boolean {
  return /^\d{4}\/\d{2}\/\d{2}$/.test(value) && isValid(parse(value, "yyyy/MM/dd", new Date()));
}

/** Date plus time range, e.g. "Jumat, 01 Januari 2027 - 19:00–21:00 WIB". */
export function formatEventTime(
  start: string,
  end: string | null | undefined,
  datePattern: string,
  locale: Locale
): string {
  const from = format(toWib(start), `${datePattern} - HH:mm`, { locale });
  return `${end ? `${from}–${format(toWib(end), "HH:mm")}` : from} WIB`;
}

/** For players: day, date and time on a line each (show with whitespace-pre-line). */
export function eventTimeLines(start: string, end: string | null | undefined, locale: Locale): string {
  const time = format(toWib(start), "HH:mm");
  const range = end ? `${time}–${format(toWib(end), "HH:mm")}` : time;
  const day = format(toWib(start), "EEEE", { locale });
  return `${day}\n${format(toWib(start), "dd MMMM yyyy", { locale })}\n${range} WIB`;
}

/** Splits stored dates into WIB "YYYY/MM/DD" and "HH:mm" input values. */
export function toTimeInputs(start: string, end: string | null | undefined) {
  const from = toWib(start);
  return {
    date: format(from, "yyyy/MM/dd"),
    startTime: format(from, "HH:mm"),
    endTime: end ? format(toWib(end), "HH:mm") : "",
  };
}

/**
 * Builds ISO dates from WIB input values. An end time at or before the start
 * time means the event ends the next day.
 */
export function fromTimeInputs(date: string, startTime: string, endTime: string) {
  const day = date.replace(/\//g, "-");
  const start = new Date(`${day}T${startTime}:00+07:00`);
  let end = endTime ? new Date(`${day}T${endTime}:00+07:00`) : null;
  if (end && end <= start) end = addDays(end, 1);
  return { eventDate: start.toISOString(), endDate: end ? end.toISOString() : null };
}
