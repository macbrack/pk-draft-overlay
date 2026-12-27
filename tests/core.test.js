import assert from "node:assert/strict";
import test from "node:test";
import { address, after, artUrl, DEMO_ART, demoArt, health, looks, readOptions, seeThrough, slots, status, visible } from "../assets/core.js";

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
});
