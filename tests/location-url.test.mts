import test from "node:test";
import assert from "node:assert/strict";
import { cleanLocationUrl } from "../src/lib/location-url.ts";

test("only the link is taken from a pasted share text", () => {
  assert.equal(cleanLocationUrl("Kingkong Soccer Arena https://share.google/Lw4NMZ"), "https://share.google/Lw4NMZ");
  assert.equal(cleanLocationUrl("Lapangan A\nhttps://maps.app.goo.gl/abc?x=1&y=2"), "https://maps.app.goo.gl/abc?x=1&y=2");
  assert.equal(cleanLocationUrl("  https://maps.app.goo.gl/abc  "), "https://maps.app.goo.gl/abc");
});

test("a link without https gets it, anything else is no link", () => {
  assert.equal(cleanLocationUrl("maps.app.goo.gl/abc"), "https://maps.app.goo.gl/abc");
  for (const value of ["", "   ", "Lapangan ABC", "javascript:alert(1)", null, undefined, 5]) assert.equal(cleanLocationUrl(value), null, String(value));
});
