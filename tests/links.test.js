// Links already in OBS keep working (AGENTS.md rule 4; poke-drafter docs/overlay-feed.md, "Links keep working"). Each
// list here is what a published link or bot has used: add to it when you publish something new, never take from it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { draftOptions, FAMILY_COLS, FAMILY_ROWS, fitLayout, LOG_SHOWN, NOTES, after, readOptions, visible } from "../assets/core.js";

const PAGES = ["party", "badges", "drafted", "draft", "box"];
const THEMES = ["bot", "dark", "light", "bare"];
const LAYOUTS = ["column", "row", "stage"];
const HIDE = ["title", "hp", "item", "kos", "level", "status", "uncaught", "count", "timer", "next", "latest", "log",
  "sprites", "times", "numbers", "mine", "families", "taken", "names", "cam"];
// the variables the guide (index.html) and README tell streamers to set in OBS's Custom CSS
const CSS_VARS = ["--bg", "--ink", "--soft", "--radius", "--sprite", "--badge", "--fam", "--mon-width", "--hp-high",
  "--hp-mid", "--hp-low", "--shiny", "--font", "--title", "--count", "--tile", "--line"];

test("every published widget page is still here, as its widget", () => {
  for (const page of PAGES) {
    const html = readFileSync(new URL(`../${page}.html`, import.meta.url), "utf8");
    assert.match(html, new RegExp(`data-widget="${page}"`), page);
  }
});

test("every published option still reads, with every value it ever took", () => {
  for (const theme of THEMES) assert.equal(readOptions(`?theme=${theme}`, "#k=x").theme, theme);
  for (const layout of LAYOUTS) assert.equal(readOptions("", `#k=x&layout=${layout}`).layout, layout);
  assert.deepEqual([...readOptions(`?hide=${HIDE.join(",")}`, "#k=x").hide].sort(), [...HIDE].sort());
  const o = readOptions("?slot=2&cols=8&log=5&rows=3&scale=1.5", "#k=key&a=https%3A%2F%2Fbot.example&demo");
  assert.deepEqual([o.key, o.address, o.from, o.to, o.cols, o.log, o.rows, o.scale, o.demo],
    ["key", "https://bot.example", 2, 2, 8, 5, 3, 1.5, "on"]);
  const range = readOptions("?from=2&to=4", "#k=x");
  assert.deepEqual([range.from, range.to], [2, 4]);
});

test("a feed from the first bot (no show, draft or box) draws as it did then", () => {
  const shown = visible(undefined);
  for (const group of ["party", "badges", "drafted", "box", "draft"]) {
    assert.ok(Object.entries(shown[group]).every(([k, v]) => v !== false || k === "species"), group);
  }
  assert.equal(shown.titles, true);
  assert.equal(shown.clear, false);
  // a bot that names no layout keeps the panel the draft widget started as
  assert.equal(draftOptions(readOptions("", "#k=x"), shown.draft).layout, "column");
});

test("a side-panel or ticker source keeps its shape when the bot's default is the full screen", () => {
  const shape = draftOptions(readOptions("", "#k=x"), { layout: "stage" });
  assert.equal(fitLayout(shape, 400, 900).layout, "column");
  assert.equal(fitLayout(shape, 1920, 200).layout, "row");
  assert.equal(fitLayout(shape, 1920, 1080).layout, "stage");
  // the link's own layout always wins
  assert.equal(fitLayout(draftOptions(readOptions("?layout=stage", "#k=x"), {}), 400, 900).layout, "stage");
});

test("only New links turns a link off: a replaced key says so and is asked rarely", () => {
  assert.equal(after(401, 0).note, "replaced");
  assert.ok(NOTES.replaced);
  assert.ok(after(500, 0).wait < 60_000 && after(404, 0).note === "stopped");
});

test("what a link draws when nothing sets it stays as it was: the page's own counts", () => {
  // the bot sends null for these until the trainer chooses, so the page's numbers are the link's defaults
  assert.deepEqual(FAMILY_COLS, { column: 6, row: 12, stage: 9 });
  assert.equal(FAMILY_ROWS, 4);
  assert.deepEqual(LOG_SHOWN, { column: 6, row: 8 });
});

test("every CSS variable streamers were told to set still styles the widgets", () => {
  const css = readFileSync(new URL("../assets/overlay.css", import.meta.url), "utf8");
  for (const name of CSS_VARS) assert.ok(css.includes(`var(${name}`), name);
});
