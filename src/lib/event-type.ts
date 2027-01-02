// What kind of event it is: a sparring, an internal game, or one the admin
// names. Pure functions only, no "@/" imports, so the tests can load this file.

export const SPARRING = "sparring";
export const INTERNAL = "internal";
export const EVENT_TYPE_MAX = 60;

export function cleanEventType(value: unknown): string | null {
  const text = typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, EVENT_TYPE_MAX) : "";
  if (/^spar(r)?ing$/i.test(text)) return SPARRING;
  if (/^internal$/i.test(text)) return INTERNAL;
  return text || null;
}

/** Events made before types existed count as sparring when they name an opponent. */
export const eventTypeOf = (type: string | null | undefined, opponent: string | null | undefined): string =>
  type || (opponent ? SPARRING : INTERNAL);

export const eventTypeName = (type: string): string => (type === SPARRING ? "Sparing" : type === INTERNAL ? "Internal" : type);

/** The opponent to name: a sparring always has one, even before it is typed in. */
export const foeName = (type: string | null | undefined, opponent: string | null | undefined, unknown: string): string | null =>
  opponent?.trim() || (eventTypeOf(type, opponent?.trim()) === SPARRING ? unknown : null);

/** Who plays: just us, or us against the opponent. Null when the title already says it. */
export function matchup(opponent: string | null | undefined, title = ""): string | null {
  if (opponent?.trim()) return `Join FC 🆚 ${opponent.trim()}`;
  return /join fc/i.test(title) ? null : "Join FC";
}

/** The names the admin gave earlier events, to offer them again. */
export function customEventTypes(events: { eventType?: string | null }[]): string[] {
  const names = new Map<string, string>();
  for (const { eventType } of events) {
    if (eventType && eventType !== SPARRING && eventType !== INTERNAL && !names.has(eventType.toLowerCase())) names.set(eventType.toLowerCase(), eventType);
  }
  return [...names.values()].sort((a, b) => a.localeCompare(b));
}
