// Which requests get the "working on it" sign, and which failures it reports.

export interface ApiCall {
  path: string;
  write: boolean;
}

// These show their own progress
const OWN_SIGN = ["/api/poster-background"];
// A refusal here is a wrong username or password, which the form says itself
const SIGN_IN = ["/api/auth", "/api/players/session"];

export function describeCall(url: string, init: { method?: string } | undefined, origin: string): ApiCall | null {
  const target = new URL(url, origin);
  if (target.origin !== origin || !target.pathname.startsWith("/api/") || OWN_SIGN.includes(target.pathname)) return null;
  return { path: target.pathname, write: (init?.method ?? "GET").toUpperCase() !== "GET" };
}

/** Status 0 means no answer at all. Rejected input (400, 409) is explained by the form. */
export function failureWorthShowing(call: ApiCall, status: number): boolean {
  if (!call.write || SIGN_IN.includes(call.path)) return false;
  return status === 0 || status === 401 || status === 403 || status === 404 || status >= 500;
}
