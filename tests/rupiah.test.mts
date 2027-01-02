import test from "node:test";
import assert from "node:assert/strict";
import { cleanFee, cleanKeeperFee, feeDigits, feeList, formatRupiah, groupThousands } from "../src/lib/rupiah.ts";

test("only digits survive typing, grouped with dots", () => {
  assert.equal(feeDigits("Rp 50.000,-abc"), 50000);
  assert.equal(feeDigits(""), null);
  assert.equal(feeDigits("000"), 0);
  assert.equal(feeDigits("1234567890123"), 123456789);
  assert.equal(groupThousands(1500000), "1.500.000");
  assert.equal(formatRupiah(50000), "Rp 50.000");
});

test("the server accepts whole amounts only", () => {
  assert.equal(cleanFee(50000), 50000);
  for (const empty of [null, "", 0]) assert.equal(cleanFee(empty), null);
  for (const bad of [-1, 1.5, "50000", "abc", 1e12]) assert.equal(cleanFee(bad), undefined);
});

test("the goalkeeper's fee: empty means the same as a player's, zero means free", () => {
  for (const same of [undefined, null, ""]) assert.equal(cleanKeeperFee(same), null);
  assert.equal(cleanKeeperFee(0), 0);
  assert.equal(cleanKeeperFee(30000), 30000);
  for (const bad of [-1, 1.5, "30000", 1e12]) assert.equal(cleanKeeperFee(bad), undefined);
});

test("one price is shown unless the goalkeeper's differs, then the goalkeeper's comes first", () => {
  assert.deepEqual(feeList(50000, null), [{ who: "all", amount: 50000 }]);
  assert.deepEqual(feeList(50000, 50000), [{ who: "all", amount: 50000 }]);
  assert.deepEqual(feeList(50000, 25000), [{ who: "goalkeeper", amount: 25000 }, { who: "player", amount: 50000 }]);
  assert.deepEqual(feeList(50000, 0), [{ who: "goalkeeper", amount: 0 }, { who: "player", amount: 50000 }]);
  assert.deepEqual(feeList(null, 25000), [{ who: "goalkeeper", amount: 25000 }]);
  assert.deepEqual(feeList(null, null), []);
});
