import test from "node:test";
import assert from "node:assert/strict";
import { cleanFee, feeDigits, formatRupiah, groupThousands } from "../src/lib/rupiah.ts";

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
