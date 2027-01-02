import { prisma, jakartaNow } from "@/lib/db/prisma";
import { bankKey, savedBankAccounts } from "@/lib/bank-account";

/**
 * Keeps the accounts found in these event texts, so they stay in the list when
 * the event is deleted. One that is already kept is left as it is.
 */
export async function rememberBankAccounts(values: string[]): Promise<void> {
  const found = savedBankAccounts(values);
  if (found.length === 0) return;
  const createdAt = jakartaNow();
  await prisma.savedBankAccount.createMany({ data: found.map((b) => ({ ...b, key: bankKey(b), createdAt })), skipDuplicates: true });
}
