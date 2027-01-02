// Rules for player accounts. Pure functions only, no "@/" imports, so the
// tests can load this file directly.

export const MIN_BIRTH_YEAR = 1940;
export const MIN_AGE = 5;

/** Capitals count: "@Budi10" and "@budi10" are different usernames. */
export function normalizeUsername(raw: string): string {
  return raw.trim();
}

export type UsernameProblem =
  | { code: "space" }
  | { code: "char"; chars: string }
  | { code: "short" | "long"; length: number }
  | { code: "missing"; what: ("upper" | "lower" | "digit" | "symbol")[] };

/** Everything that is wrong with a new username, and nothing that is not. Expects a normalized username. */
export function usernameProblems(username: string): UsernameProblem[] {
  const all = [...username];
  const chars = [...new Set(all.filter((c) => !/[\x21-\x7e\s]/.test(c)))].join("");
  const what = ([["upper", /[A-Z]/], ["lower", /[a-z]/], ["digit", /[0-9]/], ["symbol", /[!-/:-@[-`{-~]/]] as const)
    .filter(([, has]) => !has.test(username)).map(([name]) => name);
  return [
    ...(/\s/.test(username) ? [{ code: "space" as const }] : []),
    ...(chars ? [{ code: "char" as const, chars }] : []),
    ...(all.length < 4 ? [{ code: "short" as const, length: all.length }] : []),
    ...(all.length > 20 ? [{ code: "long" as const, length: all.length }] : []),
    ...(what.length ? [{ code: "missing" as const, what }] : []),
  ];
}

/** For new accounts; older ones may have only lower case. Expects a normalized username. */
export function isValidUsername(username: string): boolean {
  return usernameProblems(username).length === 0;
}

/** The usernames shown as an example, which would be a login key everybody knows. */
export function isExampleUsername(username: string): boolean {
  return /^(@joinfc20(20)?|jo!nfc20)$/i.test(username);
}

export function cleanNickname(raw: string): string {
  return raw.normalize("NFKC").trim().replace(/\s+/g, " ");
}

/** Two nicknames with the same key count as the same name. */
export function nicknameKey(raw: string): string {
  return cleanNickname(raw).toLowerCase();
}

export function isValidNickname(raw: string): boolean {
  const name = cleanNickname(raw);
  // Invisible characters would allow blank names and copies of someone else's
  if (/[\p{Cc}\p{Cf}\p{Cs}]/u.test(name)) return false;
  const length = [...name].length;
  return length >= 2 && length <= 20;
}

/** Age by birth month, in Jakarta time. Turns over on the first of the month. */
export function ageFromBirth(month: number, year: number, now: Date = new Date()): number {
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const age = wib.getUTCFullYear() - year;
  return wib.getUTCMonth() + 1 < month ? age - 1 : age;
}

export function isValidBirth(month: number, year: number, now: Date = new Date()): boolean {
  return (
    Number.isInteger(month) && month >= 1 && month <= 12 &&
    Number.isInteger(year) && year >= MIN_BIRTH_YEAR &&
    ageFromBirth(month, year, now) >= MIN_AGE
  );
}

/** 8 to 15 digits, optionally starting with "+". */
export function isValidPhone(phone: string): boolean {
  return /^\+?[0-9]{8,15}$/.test(phone);
}

/** What stays of typed or pasted text in a phone field. */
export function phoneInput(raw: string): string {
  return (raw.trim().startsWith("+") ? "+" : "") + raw.replace(/[^0-9]/g, "");
}

/** Where to go after login: a path on this site, otherwise the home page. */
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/")) return "/";
  try {
    const url = new URL(raw, "http://x");
    if (url.origin !== "http://x" || url.pathname === "/masuk") return "/";
    // A path such as "//evil.com" would leave the site when used as a link
    if (url.pathname.startsWith("//")) return "/";
    return url.pathname + url.search;
  } catch {
    return "/";
  }
}
