// Entry fee in whole rupiah. Pure functions only, no "@/" imports, so the
// tests can load this file directly.

const MAX_DIGITS = 9;

/** 1500000 -> "1.500.000" */
export const groupThousands = (amount: number) => String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export const formatRupiah = (amount: number) => `Rp ${groupThousands(amount)}`;

/** What was typed, reduced to its digits; null when there are none. */
export function feeDigits(text: string): number | null {
  const digits = text.replace(/\D/g, "").slice(0, MAX_DIGITS);
  return digits ? Number(digits) : null;
}

/** For the server: the amount, null for no fee, undefined when it is no amount. */
export function cleanFee(value: unknown): number | null | undefined {
  if (value === undefined || value === null || value === "" || value === 0) return null;
  return typeof value === "number" && Number.isInteger(value) && value > 0 && value < 10 ** MAX_DIGITS ? value : undefined;
}
