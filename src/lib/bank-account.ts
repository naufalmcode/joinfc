// Event bank details live in the single `bankAccount` text column as JSON.
// Older events hold free text such as "BCA 123456789 a/n John".

export interface BankAccount {
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export const EMPTY_BANK_ACCOUNT: BankAccount = { bankName: "", accountNumber: "", accountName: "" };

const LEGACY_FORMAT = /^(\D*?)[\s:-]*(\d(?:[\s.-]?\d){4,})(?:\s*[,(-]?\s*(?:a\/?n|atas nama)\b[.:\s]*([^\d()]+)\)?|\s+\(?([^\d()]+)\)?)?$/i;

/** Returns null for free text that cannot be split reliably; show that as is. */
export function parseBankAccount(raw: string): BankAccount | null {
  try {
    const p = JSON.parse(raw);
    if (p && typeof p === "object" && typeof p.accountNumber === "string") {
      return {
        bankName: String(p.bankName ?? ""),
        accountNumber: p.accountNumber,
        accountName: String(p.accountName ?? ""),
      };
    }
  } catch {
    // not JSON: legacy free text
  }
  const m = raw.trim().match(LEGACY_FORMAT);
  if (!m) return null;
  return {
    bankName: m[1].trim(),
    accountNumber: m[2].replace(/\D/g, ""),
    accountName: (m[3] ?? m[4] ?? "").trim(),
  };
}

export function serializeBankAccount(b: BankAccount): string {
  return JSON.stringify({
    bankName: b.bankName.trim(),
    accountNumber: b.accountNumber.trim(),
    accountName: b.accountName.trim(),
  });
}

/** Two spellings of the same account give the same key. */
export const bankKey = (b: BankAccount) => `${b.bankName.trim().toLowerCase()} ${b.accountNumber}`;

/** The accounts of earlier events, each once, to pick from again. */
export function savedBankAccounts(values: string[]): BankAccount[] {
  const found = new Map<string, BankAccount>();
  for (const value of values) {
    const b = parseBankAccount(value);
    if (!b?.accountNumber) continue;
    const key = bankKey(b);
    if (!found.has(key)) found.set(key, b);
  }
  return [...found.values()];
}

/** One-line text, e.g. "BCA 123456789 a/n John". */
export function formatBankAccount(raw: string): string {
  const b = parseBankAccount(raw);
  if (!b) return raw;
  return [b.bankName, b.accountNumber, b.accountName && `a/n ${b.accountName}`].filter(Boolean).join(" ");
}
