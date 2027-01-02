import test from "node:test";
import assert from "node:assert/strict";
import { cutWithMask, editSize, keyColour, PHOTO_PROMPTS } from "../src/lib/ai-photo.ts";
import { runImageModel } from "../src/lib/cloudflare-ai.ts";

const paint = (colours: number[][]) => new Uint8ClampedArray(colours.flatMap((c) => (c.length === 4 ? c : [...c, 255])));
const RED = [220, 20, 30], WHITE = [255, 255, 255], MAGENTA = [250, 5, 245];

test("the marking colour is one the logo does not have", () => {
  assert.equal(keyColour(paint([RED, WHITE])).name, "magenta");
  assert.notEqual(keyColour(paint([[255, 0, 255], [240, 10, 240], WHITE])).name, "magenta");
});

test("only the background goes; the logo keeps its own pixels, white inside too", () => {
  // 5 x 5: white background, a red ring, white in the middle
  const ring = (i: number) => { const x = i % 5, y = Math.floor(i / 5); return x > 0 && x < 4 && y > 0 && y < 4; };
  const cells = Array.from({ length: 25 }, (_, i) => i);
  const original = paint(cells.map((i) => (i === 12 ? WHITE : ring(i) ? RED : WHITE)));
  // The model draws the red a little differently
  const painted = paint(cells.map((i) => (i === 12 ? [250, 250, 250] : ring(i) ? [200, 40, 50] : MAGENTA)));
  const cut = cutWithMask(original, painted, 5, 5, [255, 0, 255])!;
  assert.deepEqual([...cut.slice(12 * 4, 12 * 4 + 4)], [...WHITE, 255]);
  assert.deepEqual([...cut.slice(6 * 4, 6 * 4 + 4)], [...RED, 255]);
  for (const i of cells.filter((c) => !ring(c))) assert.equal(cut[i * 4 + 3], 0);
  assert.equal(original[3], 255); // the picture given is left alone
});

test("an answer without the marked background, or with nothing left, is refused", () => {
  const original = paint(Array(25).fill(RED));
  assert.equal(cutWithMask(original, paint(Array(25).fill(WHITE)), 5, 5, [255, 0, 255]), null);
  assert.equal(cutWithMask(original, paint(Array(25).fill(MAGENTA)), 5, 5, [255, 0, 255]), null);
});

test("sizes fit what the model takes and keep the shape", () => {
  assert.deepEqual(editSize(3000, 1500), { input: [504, 252], output: [1024, 512] });
  for (const [w, h] of [[100, 100], [4000, 300], [1080, 1920]]) {
    const { input, output } = editSize(w, h);
    assert.ok(Math.max(...input) < 512 && Math.min(...input) >= 1);
    assert.ok(output.every((n) => n >= 256 && n <= 1024 && n % 16 === 0));
  }
});

test("the logo template names the colour and protects the logo", () => {
  const text = PHOTO_PROMPTS.cutout("magenta (#FF00FF)");
  assert.match(text, /magenta \(#FF00FF\)/);
  assert.match(text, /do not (redraw|change)/i);
});

test("the picture goes to the model as a form, and errors are told apart", async () => {
  const real = globalThis.fetch;
  const keys = { account: "acc", token: "tok" };
  let sent: { url: string; init: RequestInit } | undefined;
  const answer = (status: number, body: unknown) => { globalThis.fetch = (async (url: string, init: RequestInit) => { sent = { url, init }; return new Response(JSON.stringify(body), { status }); }) as typeof fetch; };
  try {
    const form = new FormData();
    form.append("prompt", "x");
    answer(200, { result: { image: "QUJD" } });
    assert.deepEqual(await runImageModel(keys, "@cf/model", form), { image: "data:image/jpeg;base64,QUJD" });
    assert.match(sent!.url, /accounts\/acc\/ai\/run\/@cf\/model$/);
    assert.equal(sent!.init.body, form);
    assert.equal(new Headers(sent!.init.headers).get("content-type"), null); // the form sets its own
    answer(429, {});
    assert.deepEqual(await runImageModel(keys, "@cf/model", form), { error: "aiQuota" });
    answer(200, { result: {} });
    assert.deepEqual(await runImageModel(keys, "@cf/model", form), { error: "aiFailed" });
  } finally { globalThis.fetch = real; }
});
