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

/** For the server: the goalkeeper's own fee. null means the same as a player's, 0 means free. */
export function cleanKeeperFee(value: unknown): number | null | undefined {
  return value === 0 ? 0 : cleanFee(value);
}

/** The prices to show: one for everybody, unless the goalkeeper's differs; then that one comes first. */
export function feeList(fee: number | null, goalkeeperFee: number | null): { who: "all" | "player" | "goalkeeper"; amount: number }[] {
  if (goalkeeperFee === null || goalkeeperFee === fee) return fee ? [{ who: "all", amount: fee }] : [];
  return [{ who: "goalkeeper", amount: goalkeeperFee }, ...(fee ? [{ who: "player" as const, amount: fee }] : [])];
}
