import assert from "node:assert/strict";
import test from "node:test";
import { address, after, artUrl, DEMO_ART, boxSlots, demoArt, health, looks, readOptions, seeThrough, slots, status, visible } from "../assets/core.js";

test("the key and the bot's address come only from the part after #", () => {
  const o = readOptions("?k=leak&a=https://evil.example", "#k=secret&a=https%3A%2F%2Fbot.example%2Fdraft-sync%2F");
  assert.equal(o.key, "secret");
  assert.equal(o.address, "https://bot.example/draft-sync");
});

test("only an https address is used", () => {
  assert.equal(address("http://bot.example"), "");
  assert.equal(address("javascript:alert(1)"), "");
  assert.equal(address("https://user:pw@bot.example"), "");
  assert.equal(address("not a url"), "");
  assert.equal(address("https://bot.example/x//"), "https://bot.example/x");
});

test("options: defaults, either part, the ? part winning, bad values ignored", () => {
  const plain = readOptions("", "#k=a");
  assert.deepEqual([plain.theme, plain.layout, plain.from, plain.to, plain.cols, plain.scale], ["bot", "column", 1, 6, null, 1]);
  const both = readOptions("?theme=light&layout=row", "#theme=bare&k=a");
  assert.deepEqual([both.theme, both.layout], ["light", "row"]);
  const bad = readOptions("?theme=neon&slot=9&cols=0&scale=10&hide=hp,nonsense,ITEM", "");
  assert.deepEqual([bad.theme, bad.from, bad.to, bad.cols, bad.scale], ["bot", 1, 6, null, 1]);
  assert.deepEqual([...bad.hide].sort(), ["hp", "item"]);
});

test("slot picks one party member, from and to a run, in either order", () => {
  const party = ["a", "b", "c", "d"];
  assert.deepEqual(slots(party, readOptions("?slot=2", "")), [{ mon: "b", place: 2 }]);
  assert.deepEqual(slots(party, readOptions("?from=4&to=3", "")).map((s) => s.mon), ["c", "d"]);
  assert.deepEqual(slots(null, readOptions("", "")), []);
});

test("demo is on with #demo, and #demo=hidden asks for the hidden team", () => {
  assert.equal(readOptions("", "#demo").demo, "on");
  assert.equal(readOptions("", "#demo=hidden").demo, "hidden");
  assert.equal(readOptions("", "#k=a").demo, "");
});

test("HP reads as the games colour it, and never from what can't be", () => {
  assert.equal(health(100, 100).zone, "high");
  assert.equal(health(50, 100).zone, "mid");
  assert.equal(health(25, 100).zone, "low");
  assert.equal(health(0, 100).zone, "out");
  assert.equal(health(null, 100), null);
  assert.equal(health(120, 100), null);
  assert.equal(health(10, 0), null);
});

test("statuses get their tags; an unknown one its first letters", () => {
  assert.deepEqual(status("PARALYSIS"), { tag: "PAR", kind: "paralysis" });
  assert.deepEqual(status("frostbite"), { tag: "FRB", kind: "frostbite" });
  assert.deepEqual(status("CONFUSED"), { tag: "CON", kind: "other" });
  assert.equal(status(""), null);
});

test("pictures only by the bot's ids", () => {
  assert.equal(artUrl("https://b", "0123456789abcdef01234567"), "https://b/v1/overlay/art/0123456789abcdef01234567.png");
  assert.equal(artUrl("https://b", "../../x"), "");
  assert.equal(artUrl("https://b", null), "");
});

test("asking again: every 10 s, slower when refused, backing off while the bot is down", () => {
  assert.deepEqual(after(200, 0), { wait: 10_000, note: null });
  assert.equal(after(401, 1).note, "replaced");
  assert.equal(after(404, 1).note, "stopped");
  assert.equal(after(429, 1).wait, 30_000);
  assert.deepEqual([1, 2, 3, 9].map((n) => after(0, n).wait), [20_000, 40_000, 60_000, 60_000]);
  assert.equal(after(500, 2).note, null);
  assert.equal(after(500, 3).note, "offline");
});

test("the default theme is the trainer's own looks; a link can name one of the overlay's", () => {
  assert.equal(readOptions("", "#k=a").theme, "bot");
  assert.equal(readOptions("?theme=light", "").theme, "light");
});

test("the trainer's looks become CSS, and anything malformed is left out", () => {
  const l = looks({ theme: "dusk", dark: true, colors: { page: "#1e182a", ink: "#f0eeee", accent: "#fab450", rule: "red;}" },
    wallpaper: "0123456789abcdef01234567", frame: "prism", name: ["#6ee6b4", "#78aaff", "nope"], badge: true, knockouts: false }, "https://b");
  assert.equal(l.vars["--bg"], "rgba(30, 24, 42, 0.9)");
  assert.equal(l.vars["--count"], "#fab450");
  assert.equal(l.vars["--line"], undefined);
  assert.equal(l.wallpaper, "https://b/v1/overlay/art/0123456789abcdef01234567.png");
  assert.deepEqual([l.dark, l.frame, l.badge, l.knockouts], [true, "prism", true, false]);
  assert.equal(l.name, "linear-gradient(90deg, #6ee6b4, #78aaff)");
  assert.equal(looks({ name: ["#ff0000"], frame: "<b>", wallpaper: "../x" }, "https://b").name, "#ff0000");
  assert.equal(looks({ frame: "<b>" }, "https://b").frame, "");
  assert.equal(looks(null, "https://b"), null);
  assert.equal(seeThrough("bad", 0.5), "");
});

test("demo pictures come only from PokeAPI's sprite repository, by path", () => {
  assert.equal(demoArt("pokemon/282.png"), "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/282.png");
  assert.equal(demoArt("badges/1.png"), `${DEMO_ART}badges/1.png`);
  for (const bad of ["https://evil.example/x.png", "//evil.example/x.png", "../x.png", "pokemon/../../x.png", "pokemon/1.svg", null, 7]) {
    assert.equal(demoArt(bad), "", String(bad));
  }
});

test("a bot that sends no show draws every part on a panel, as before", () => {
  const all = visible(undefined);
  assert.deepEqual(all, {
    titles: true, clear: false,
    party: { ace: true, level: true, hp: true, status: true, item: true, species: false },
    badges: { count: true, unwon: true }, drafted: { count: true, marks: true, uncaught: true },
    box: { level: true, undrafted: true, slots: true },
    draft: { timer: true, next: true, latest: true, log: true, sprites: true, times: true, numbers: true, mine: true,
             families: true, taken: true, names: true, cam: true, layout: null, length: null, rows: null },
  });
  assert.deepEqual(visible({ party: "junk", badges: null }), all);
});

test("the trainer's overlay options hide exactly the parts they name", () => {
  const v = visible({ titles: false, panel: "clear", party: { ace: false, item: false, names: "species" },
                      badges: { unwon: false }, drafted: { marks: false } });
  assert.equal(v.titles, false);
  assert.equal(v.clear, true);
  assert.deepEqual(v.party, { ace: false, level: true, hp: true, status: true, item: false, species: true });
  assert.deepEqual(v.badges, { count: true, unwon: false });
  assert.deepEqual(v.drafted, { count: true, marks: false, uncaught: true });
  assert.equal(visible({ draft: { mine: false } }).draft.mine, false);
});

// ---------- the draft widget ----------
import { LOG_SHOWN, ago, clock, heading, latest, moves, pickCount, span } from "../assets/core.js";

test("the draft widget's options: its parts to hide and how long a log", () => {
  const o = readOptions("?hide=timer,next,latest,log,sprites,times,numbers,mine&log=12", "#k=x");
  assert.deepEqual([...o.hide], ["timer", "next", "latest", "log", "sprites", "times", "numbers", "mine"]);
  assert.equal(o.log, 12);
  assert.equal(readOptions("?log=31", "").log, null);
  assert.equal(readOptions("?log=0", "").log, 0);
});

test("the log lists the moves it knows, newest first, as many as asked", () => {
  const log = [{ kind: "pick" }, { kind: "future" }, { kind: "pass" }, { kind: "trade" }, { kind: "given" }, { kind: "wildcard" }, { kind: "pick" }, { kind: "pick" }];
  assert.deepEqual(moves({ log }, { layout: "column", log: null }).map((m) => m.kind), ["pick", "pass", "trade", "given", "wildcard", "pick"]);
  assert.equal(moves({ log }, { layout: "column", log: 2 }).length, 2);
  assert.equal(moves({ log }, { layout: "row", log: null }).length, Math.min(LOG_SHOWN.row, 7));
  assert.deepEqual(moves({}, { layout: "column", log: null }), []);
});

test("the latest pick skips passes and trades", () => {
  const fam = { name: "Gible family" };
  assert.equal(latest({ log: [{ kind: "pass" }, { kind: "trade" }, { kind: "wildcard", family: fam }] }).kind, "wildcard");
  assert.equal(latest({ log: [{ kind: "pass" }] }), null);
});

test("times read as a clock and as how long ago", () => {
  assert.equal(span(65), "1:05");
  assert.equal(span(8040), "2h 14m");
  assert.equal(span(90000), "1d 1h");
  assert.equal(span(-5), "0:00");
  assert.equal(ago(100, 130), "now");
  assert.equal(ago(100, 400), "5m");
  assert.equal(ago(0, 7300), "2h");
  assert.equal(ago(undefined, 5), "");
});

test("a running timer counts down by the bot's time; a stopped one says why", () => {
  assert.deepEqual(clock({ kind: "pool", due: 1000, left: 500, stopped: "" }, 900), { text: "1:40", note: "", low: false, running: true });
  assert.equal(clock({ kind: "pick", due: 1000, stopped: "" }, 950).low, true);
  assert.equal(clock({ kind: "speed", due: 1000, stopped: "" }, 980).note, "Auto pick");
  assert.deepEqual(clock({ kind: "pool", due: null, left: 300, stopped: "paused" }, 0), { text: "5:00", note: "Paused", low: false, running: false });
  assert.equal(clock({ kind: "pool", due: null, left: 300, stopped: "idle" }, 0), null);
  assert.equal(clock({ kind: "pool", due: null, left: 60, stopped: "window" }, 0).note, "Outside active hours");
  assert.equal(clock({ kind: "pool", due: null, left: 300, stopped: "something new" }, 0), null);
  assert.equal(clock(null, 0), null);
});

test("the heading and pick count follow where the draft stands", () => {
  const d = { area: "Split 3", picks: { made: 6, total: 24 } };
  assert.equal(heading({ ...d, state: "picking" }), "Split 3");
  assert.equal(pickCount({ ...d, state: "picking" }), "Pick 7 of 24");
  assert.equal(pickCount({ ...d, state: "paused" }), "6 of 24 picked");
  assert.equal(heading({ ...d, state: "between" }), "Between areas");
  assert.equal(pickCount({ ...d, state: "between" }), "");
  assert.equal(heading({ state: "done", area: null }), "Draft complete");
  assert.equal(heading({ state: "ended" }), "Draft ended");
  assert.equal(pickCount({ state: "picking", picks: null }), "");
});

test("a box's slots: every slot in order with empty ones, or only its Pokemon packed", () => {
  const box = { size: 4, mons: [{ slot: 2, species: "B" }, { slot: 0, species: "A" }, { slot: 9, species: "far" }] };
  assert.deepEqual(boxSlots(box, true).map((m) => m?.species ?? null), ["A", null, "B", null]);
  assert.deepEqual(boxSlots(box, false).map((m) => m.species), ["A", "B"]);
  assert.deepEqual(boxSlots(null, true), []);
  assert.equal(boxSlots({ size: 999, mons: [] }, true).length, 120);
});

test("the draft widget's layout and log length come from the link, else the trainer's bot options", async () => {
  const { draftOptions, visible: seen } = await import("../assets/core.js");
  const fromBot = seen({ draft: { layout: "row", length: 10 } }).draft;
  assert.equal(fromBot.layout, "row");
  assert.equal(fromBot.length, 10);
  assert.deepEqual([seen({ draft: { layout: "grid", length: 99 } }).draft.layout, seen({}).draft.length], [null, null]);
  const plain = readOptions("", "#k=x");
  assert.deepEqual([draftOptions(plain, fromBot).layout, draftOptions(plain, fromBot).log], ["row", 10]);
  const link = readOptions("?layout=column&log=3", "#k=x");
  assert.deepEqual([draftOptions(link, fromBot).layout, draftOptions(link, fromBot).log], ["column", 3]);
  assert.deepEqual([draftOptions(plain, seen(null).draft).layout, draftOptions(plain, seen(null).draft).log], ["column", null]);
});

test("the area's families come in pages, drafted ones last or left out, and a big area turns them", async () => {
  const { familyPages, pageAt, FAMILY_TURN, draftOptions, visible: seen } = await import("../assets/core.js");
  const fam = (name, by = null) => ({ name, art: null, by, you: false });
  const draft = { families: [fam("A"), fam("B"), fam("C"), fam("D", "Player 2"), null, { art: "x" }] };
  assert.deepEqual(familyPages(draft, true, 2).map((p) => p.map((f) => f.name)), [["A", "B"], ["C", "D"]]);
  assert.deepEqual(familyPages(draft, false, 6).map((p) => p.map((f) => f.name)), [["A", "B", "C"]]);
  assert.deepEqual(familyPages({}, true, 6), []); // an older bot sends none
  assert.deepEqual([0, 1, 2, 3].map((n) => pageAt(3, n * FAMILY_TURN)), [0, 1, 2, 0]);
  assert.equal(pageAt(1, 123_456), 0);
  // rows: the link's, else the trainer's from the bot, else the page's own
  const fromBot = seen({ draft: { rows: 6 } }).draft;
  assert.equal(draftOptions(readOptions("", "#k=x"), fromBot).rows, 6);
  assert.equal(draftOptions(readOptions("?rows=2", "#k=x"), fromBot).rows, 2);
  assert.equal(draftOptions(readOptions("?rows=99", "#k=x"), seen({ draft: { rows: 40 } }).draft).rows, null);
  assert.deepEqual([...readOptions("?hide=families,taken,names", "").hide], ["families", "taken", "names"]);
});

test("the full-screen draft comes from the bot or the link, and its webcam spot can be left out", async () => {
  const { draftOptions, visible: seen, FAMILY_COLS } = await import("../assets/core.js");
  assert.equal(draftOptions(readOptions("", "#k=x"), seen({ draft: { layout: "stage" } }).draft).layout, "stage");
  assert.equal(draftOptions(readOptions("?layout=stage", "#k=x"), seen(null).draft).layout, "stage");
  assert.equal(draftOptions(readOptions("?layout=column", "#k=x"), seen({ draft: { layout: "stage" } }).draft).layout, "column");
  assert.equal(draftOptions(readOptions("", "#k=x"), seen(null).draft).layout, "column"); // an older bot: as before
  assert.equal(seen({ draft: { cam: false } }).draft.cam, false);
  assert.equal(seen(null).draft.cam, true);
  assert.ok(readOptions("?hide=cam", "").hide.has("cam"));
  assert.equal(FAMILY_COLS.stage, 9);
});

test("the bot's full screen gives way to a panel or ticker where the source is shaped for one", async () => {
  const { fitLayout } = await import("../assets/core.js");
  const fromBot = { layout: "stage", layoutGiven: false };
  assert.equal(fitLayout(fromBot, 1920, 1080).layout, "stage");
  assert.equal(fitLayout(fromBot, 1280, 720).layout, "stage");
  assert.equal(fitLayout(fromBot, 420, 1000).layout, "column"); // a side panel set up before
  assert.equal(fitLayout(fromBot, 1800, 120).layout, "row"); // a ticker's strip
  assert.equal(fitLayout({ layout: "stage", layoutGiven: true }, 420, 1000).layout, "stage"); // the link's word wins
  assert.equal(fitLayout({ layout: "column", layoutGiven: false }, 1920, 1080).layout, "column");
});

test("every pick of the area fits its trainer's card, smaller as there are more", async () => {
  const { pickSize } = await import("../assets/core.js");
  const fits = (cards, most, w, h) => {
    const s = pickSize(cards, most, w, h);
    const across = Math.floor((w + 8) / (s + 8));
    return Math.ceil(most / across) * (s + 8) - 8 <= (h - (cards - 1) * 10) / cards - 54;
  };
  // under the webcam: 2 or 4 trainers in one column, 6 or 8 in two; without it, 8 in one
  for (const [cards, most, w, h] of [[2, 24, 528, 581], [4, 12, 528, 581], [3, 8, 232, 581], [4, 6, 232, 581],
    [8, 6, 528, 920], [2, 0, 528, 581]]) {
    assert.ok(fits(cards, most, w, h), `${cards} cards, ${most} picks each`);
  }
  assert.ok(pickSize(2, 3, 528, 581) > pickSize(2, 24, 528, 581));
});
