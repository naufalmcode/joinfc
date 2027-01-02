// How far the page is with reading its data, shared by every loading bar.
// No "@/" imports, so the tests can load this file directly.

/**
 * From the answers that are in, or from the time when that says more: one
 * answer does not tell how far it is. Only the end itself is 100.
 */
export function loadPercent(done: number, total: number, elapsed: number): number {
  const answers = total > 0 ? (done / total) * 95 : 0;
  const time = 90 * (1 - Math.exp(-elapsed / 1500));
  return Math.round(Math.min(95, Math.max(answers, time)));
}

export interface LoadState { busy: boolean; percent: number }
export const IDLE: LoadState = { busy: false, percent: 0 };

let state = IDLE;
const listeners = new Set<() => void>();

export const loadState = {
  get: () => state,
  set(next: LoadState) {
    if (next.busy === state.busy && next.percent === state.percent) return;
    state = next;
    listeners.forEach((tell) => tell());
  },
  subscribe(tell: () => void) {
    listeners.add(tell);
    return () => { listeners.delete(tell); };
  },
};
