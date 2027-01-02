import test from "node:test";
import assert from "node:assert/strict";
import { fontCss, NO_STYLES, PARTS, POSTER_FONTS, restyle } from "../src/lib/poster-style.ts";

test("there are many fonts, each once, and the default is the site's own", () => {
  assert.ok(POSTER_FONTS.length >= 10);
  assert.equal(new Set(POSTER_FONTS.map((f) => f.id)).size, POSTER_FONTS.length);
  assert.equal(POSTER_FONTS[0].id, "default");
});

test("every writing starts the way posters always looked", () => {
  assert.deepEqual(Object.keys(NO_STYLES), [...PARTS]);
  for (const part of PARTS) {
    assert.equal(NO_STYLES[part].font, "default");
    assert.equal(NO_STYLES[part].size, 1);
    assert.equal(NO_STYLES[part].outline.width, 0);
    assert.equal(NO_STYLES[part].color, part === "hashtag" ? "#4ade80" : "#ffffff");
    assert.equal(NO_STYLES[part].bold, part !== "subtitle" && part !== "scorers");
  }
});

test("one writing or all of them change, and only what was changed", () => {
  const one = restyle(NO_STYLES, "score", { font: "anton", outline: { width: 6, color: "#ff0000" } });
  assert.equal(one.score.font, "anton");
  assert.deepEqual(one.score.outline, { width: 6, color: "#ff0000" });
  assert.deepEqual(one.title, NO_STYLES.title);
  const all = restyle(one, "all", { color: "#000000" });
  for (const part of PARTS) assert.equal(all[part].color, "#000000");
  assert.equal(all.score.font, "anton");
  assert.equal(all.title.font, "default");
});

test("the font for the canvas", () => {
  assert.equal(fontCss({ bold: true, italic: true }, 40, "Anton, sans-serif"), "italic 700 40px Anton, sans-serif");
  assert.equal(fontCss({ bold: false, italic: false }, 12.5, "serif"), "400 12.5px serif");
});
