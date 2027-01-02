import test from "node:test";
import assert from "node:assert/strict";
import { admin, db, player, visitor } from "./setup.mts";

const account = (accountNumber: string, bankName = "BCA", accountName = "Eko") => JSON.stringify({ bankName, accountNumber, accountName });
const body = (bankAccount: string) => ({ title: "Rek", location: "L", eventDate: "2030-01-01T12:00:00Z", bankAccount, maxPlayers: 10, maxGoalkeepers: 2 });

test("accounts of events are listed, can be switched off, and stay after the event is gone", async () => {
  // An earlier run leaves it behind, switched off
  await db.savedBankAccount.deleteMany({ where: { accountNumber: "700001" } });
  const boss = await admin();
  const made = (await boss.post("/api/events", body(account("700001", "Bank Jago")))).data;
  const mine = async () => (await boss.get("/api/bank-accounts")).data.find((a: { accountNumber: string }) => a.accountNumber === "700001");
  const first = await mine();
  assert.deepEqual([first.bankName, first.accountName, first.active], ["Bank Jago", "Eko", true]);

  assert.equal((await boss.send("PUT", "/api/bank-accounts", { key: first.key, active: false })).status, 200);
  assert.equal((await mine()).active, false);
  // Saving an event with it again does not switch it back on
  await boss.put(`/api/events/${made.id}`, { bankAccount: account("700001", "Bank Jago") });
  assert.equal((await mine()).active, false);

  await boss.send("DELETE", `/api/events/${made.id}`);
  assert.equal((await mine()).active, false);
});

test("only an admin sees or changes the accounts, and an unknown one is refused", async () => {
  const me = await player("@Rekening2027", "Si Rekening");
  for (const who of [me, visitor()]) {
    assert.equal((await who.get("/api/bank-accounts")).status, 401);
    assert.equal((await who.send("PUT", "/api/bank-accounts", { key: "x", active: false })).status, 401);
  }
  const boss = await admin();
  assert.equal((await boss.send("PUT", "/api/bank-accounts", { key: "bca 0", active: false })).status, 404);
});
