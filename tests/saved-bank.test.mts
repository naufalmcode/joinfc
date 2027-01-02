import test from "node:test";
import assert from "node:assert/strict";
import { savedBankAccounts, serializeBankAccount } from "../src/lib/bank-account.ts";

const bank = (bankName: string, accountNumber: string, accountName: string) => ({ bankName, accountNumber, accountName });

test("every account used before is offered once, the first one seen winning", () => {
  const list = savedBankAccounts([
    serializeBankAccount(bank("Bank Jago", "1002", "Budi Santoso")),
    serializeBankAccount(bank("bank jago", "1002", "Budi")),
    "BCA 123456 a/n Eko",
    serializeBankAccount(bank("BCA", "123456", "Eko")),
  ]);
  assert.deepEqual(list, [bank("Bank Jago", "1002", "Budi Santoso"), bank("BCA", "123456", "Eko")]);
});

test("text that cannot be read as an account is left out", () => {
  assert.deepEqual(savedBankAccounts(["bayar di tempat", "", serializeBankAccount(bank("BCA", "", "Eko"))]), []);
});
