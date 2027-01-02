// The map link of an event. Pure functions only, no "@/" imports, so the tests
// can load this file directly.

/**
 * The web link in what the admin pasted, or null when there is none. The share
 * button of Google puts the name of the place before the link.
 */
export function cleanLocationUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const full = value.match(/https?:\/\/\S+/i);
  if (full) return full[0];
  const bare = value.match(/(?:^|\s)((?:[\w-]+\.)+[a-z]{2,}\/\S*)/i);
  return bare ? `https://${bare[1]}` : null;
}
