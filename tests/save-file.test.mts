import test from "node:test";
import assert from "node:assert/strict";
import { saveFile, saveFromServer } from "../src/lib/save-file.ts";

/** A page that only records what was clicked. */
function fakePage() {
  const clicked: { href: string; download: string }[] = [];
  const page = {
    createElement: () => {
      const a = { href: "", download: "", click: () => clicked.push({ href: a.href, download: a.download }), remove: () => {} };
      return a;
    },
    body: { appendChild: () => {} },
  } as unknown as Document;
  return { page, clicked };
}

test("a picture is handed over as it is: some app-made browsers cannot save a blob: file", () => {
  const { page, clicked } = fakePage();
  saveFile("data:image/png;base64,AAAA", "Tim-1.png", page);
  assert.deepEqual(clicked, [{ href: "data:image/png;base64,AAAA", download: "Tim-1.png" }]);
});

test("a report is saved from the server's own address, and not at all when the server refuses", async () => {
  const { page, clicked } = fakePage();
  const answer = (ok: boolean) => (async () => ({ ok, status: ok ? 200 : 401 })) as unknown as typeof fetch;
  await assert.rejects(saveFromServer("/api/reports?type=event", answer(false), page), /401/);
  assert.equal(clicked.length, 0);
  await saveFromServer("/api/reports?type=event", answer(true), page);
  assert.deepEqual(clicked, [{ href: "/api/reports?type=event", download: "" }]);
});
