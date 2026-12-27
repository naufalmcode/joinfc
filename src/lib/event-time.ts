import { addDays, format, type Locale } from "date-fns";

// Event times are always Jakarta time (WIB, UTC+7, no daylight saving),
// whatever time zone the visitor's device or the server uses.
const WIB_OFFSET_MINUTES = 7 * 60;

/** A Date whose local fields (hours, day, ...) read as WIB. For display only. */
export function toWib(value: string): Date {
  const utc = new Date(value);
  return new Date(
    utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate(),
    utc.getUTCHours(), utc.getUTCMinutes() + WIB_OFFSET_MINUTES
  );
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

/** Splits stored dates into WIB values for date and time inputs. */
export function toTimeInputs(start: string, end: string | null | undefined) {
  const from = toWib(start);
  return {
    date: format(from, "yyyy-MM-dd"),
    startTime: format(from, "HH:mm"),
    endTime: end ? format(toWib(end), "HH:mm") : "",
  };
}

/**
 * Builds ISO dates from WIB input values. An end time at or before the start
 * time means the event ends the next day.
 */
export function fromTimeInputs(date: string, startTime: string, endTime: string) {
  const start = new Date(`${date}T${startTime}:00+07:00`);
  let end = endTime ? new Date(`${date}T${endTime}:00+07:00`) : null;
  if (end && end <= start) end = addDays(end, 1);
  return { eventDate: start.toISOString(), endDate: end ? end.toISOString() : null };
}
