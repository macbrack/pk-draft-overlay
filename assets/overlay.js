// The overlay page: asks the bot for the trainer's feed and draws one widget (the page's `data-widget`). Everything
// the feed says is set as text, never as markup: trainer names and nicknames are typed by players.
import {
  BOX_POLL, DRAFT_PARTS, NOTES, boxSlots, after, ago, artUrl, clock, demoArt, draftOptions, feedUrl, heading, health,
  FAMILY_COLS, FAMILY_ROWS, familyPages, fitLayout, pickSize, latest, looks, moves, pageAt, pickCount,
  readOptions, slots, status, visible,
} from "./core.js";
import { DEMO, DEMO_BETWEEN, DEMO_BIG, DEMO_LATE } from "./demo.js";

const options = readOptions(location.search, location.hash);
const widget = document.body.dataset.widget;
const root = document.getElementById("overlay");

const page = document.documentElement;
page.dataset.theme = options.theme === "bot" ? "dark" : options.theme;
for (const part of options.hide) page.classList.add(`hide-${part}`);
if (options.scale !== 1) page.style.setProperty("--scale", String(options.scale));

function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (name === "class") node.className = value;
    else if (name === "style") for (const [k, v] of Object.entries(value)) node.style.setProperty(k.startsWith("--") ? k : k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`), v);
    else node.setAttribute(name, value === true ? "" : String(value));
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

const SVG = "http://www.w3.org/2000/svg";
function svg(viewBox, cls, shapes) {
  const node = document.createElementNS(SVG, "svg");
  node.setAttribute("viewBox", viewBox);
  node.setAttribute("class", cls);
  node.setAttribute("aria-hidden", "true");
  for (const [tag, attrs] of shapes) {
    const shape = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(attrs)) shape.setAttribute(name, value);
    node.append(shape);
  }
  return node;
}

const star = () =>
  svg("0 0 24 24", "star", [["path", { d: "M12 1l2.9 7.6L23 9.3l-6.2 5.3L18.8 23 12 18.6 5.2 23l2-8.4L1 9.3l8.1-.7z" }]]);
// The overlay's own marks, drawn here: nothing in this public repo is a game's art (the bot serves that).
const check = () =>
  svg("0 0 24 24", "caught", [
    ["circle", { cx: "12", cy: "12", r: "11", class: "check-disc" }],
    ["path", { d: "M6.5 12.5l3.5 3.5 7.5-8", class: "check-tick" }],
  ]);
const blank = (cls) => svg("0 0 24 24", `${cls} none`, [["rect", { x: "3", y: "3", width: "18", height: "18", rx: "6", class: "blank" }]]);
const lock = () =>
  svg("0 0 24 24", "lock", [
    ["rect", { x: "4", y: "10", width: "16", height: "11", rx: "2" }],
    ["path", { d: "M8 10V7a4 4 0 0 1 8 0v3" }],
  ]);

// A picture from the bot (the demo's from PokeAPI's sprites), or a stand-in where there's none or it won't load: a
// plain rounded square unless the caller gives another.
function picture(id, cls, alt, stand = () => blank(cls)) {
  const src = options.demo ? demoArt(id) : artUrl(options.address, id);
  if (!src) return stand();
  const img = h("img", { class: `${cls} px`, src, alt: alt || "", decoding: "async", referrerPolicy: "no-referrer" });
  img.addEventListener("error", () => img.replaceWith(stand()), { once: true });
  return img;
}

const head = (title, aside) => h("div", { class: "head" }, h("b", {}, title), aside ? h("i", {}, aside) : null);

// The trainer's /boxstyle looks (the feed's `style`), unless the link names a theme of the overlay's own: their
// colours, wallpaper, frame and name style. Knockouts follow their choice in every theme.
let look = null;
let parts = visible(null);
const SET = ["--bg", "--tile", "--well", "--ink", "--soft", "--title", "--count", "--line", "--wallpaper"];
function dress(feed) {
  parts = visible(feed.show);
  // the draft widget's parts the trainer hid in the bot, besides any the link hides
  for (const part of DRAFT_PARTS) page.classList.toggle(`hide-${part}`, options.hide.has(part) || !parts.draft[part]);
  // See-through (the trainer's Background option) is the bare theme: white text on the stream, no panel.
  const clear = options.theme === "bot" && parts.clear;
  look = options.theme === "bot" && !clear ? looks(feed.style, options.address) : null;
  for (const name of SET) page.style.removeProperty(name);
  if (look) {
    for (const [name, value] of Object.entries(look.vars)) page.style.setProperty(name, value);
    if (look.wallpaper) page.style.setProperty("--wallpaper", `url("${look.wallpaper}")`);
  }
  page.dataset.theme = clear ? "bare" : options.theme === "bot" ? (look && !look.dark ? "light" : "dark") : options.theme;
  page.dataset.look = look ? "bot" : "";
  page.classList.toggle("frame-prism", look?.frame === "prism");
  page.classList.toggle("no-kos", feed.style?.knockouts === false);
}

// The trainer's name in their name style, with their supporter badge where it shows.
function trainer(feed) {
  const name = h("span", { class: "trainer" }, feed.trainer || "");
  if (look?.name) {
    name.classList.add("styled");
    if (look.name.startsWith("linear-gradient")) {
      name.classList.add("gradient");
      name.style.backgroundImage = look.name;
    } else name.style.color = look.name;
  }
  return h("span", { class: "who" }, name, look?.badge ? h("span", { class: "supporter" }, "SUPPORTER") : null);
}
const panel = (...children) => h("div", { class: "panel" }, ...children);

function note(name, detail) {
  const [title, text] = NOTES[name];
  return panel(h("div", { class: "note" }, h("b", {}, title), h("span", {}, detail || text)));
}

function mon(m) {
  const show = parts.party;
  const life = health(m.hp, m.most); // a fainted Pokemon greys whether or not its HP bar shows
  const hp = show.hp ? life : null;
  const st = show.status ? status(m.status) : null;
  return h(
    "div",
    { class: `mon${life && life.zone === "out" ? " fainted" : ""}` },
    picture(m.art, "sprite", m.species),
    h(
      "div",
      { class: "name" },
      h("span", {}, (show.species ? m.species : m.name) || m.species || m.name || ""),
      m.shiny ? star() : null,
      show.ace && m.ace ? h("span", { class: "ace" }, "ACE") : null,
      show.level && Number.isInteger(m.level) ? h("em", { class: "level" }, `Lv ${m.level}`) : null,
    ),
    hp
      ? h("div", { class: "hp" }, h("div", { class: `bar ${hp.zone}`, style: { width: `${(hp.share * 100).toFixed(1)}%` } }))
      : h("div", { class: show.hp ? "hp none" : "hp off" }),
    h(
      "div",
      { class: "meta" },
      st ? h("span", { class: `pill ${st.kind}` }, st.tag) : null,
      show.item && m.item ? h("span", { class: "item" }, m.item) : null,
      Number.isInteger(m.kos) && m.kos > 0 ? h("span", { class: "kos" }, `${m.kos} KO${m.kos === 1 ? "" : "s"}`) : null,
    ),
  );
}

function party(feed) {
  if (feed.hidden) {
    return panel(h("div", { class: "note hidden" }, lock(), h("div", {}, h("b", {}, "Team hidden"), h("span", {}, feed.hidden))));
  }
  if (!Array.isArray(feed.party)) return note("waiting");
  const shown = slots(feed.party, options);
  const one = options.from === options.to;
  return panel(
    one || !parts.titles ? null : head("Party", trainer(feed)),
    h("div", { class: `party ${options.layout}` }, shown.map(({ mon: m }) => mon(m))),
  );
}

function badges(feed) {
  const b = feed.badges;
  if (!b || !Number.isInteger(b.total) || b.total <= 0) {
    return panel(h("div", { class: "note" }, h("b", {}, "Badges"), h("span", {}, `${feed.game || "This game"} has no badges.`)));
  }
  const won = new Set(Array.isArray(b.won) ? b.won : []);
  const art = Array.isArray(b.art) ? b.art : [];
  const show = parts.badges;
  const each = Array.from({ length: b.total }, (_, i) => i).filter((i) => show.unwon || won.has(i));
  const count = Math.max(each.length, 1);
  const cols = options.cols || Math.min(count, count > 9 ? Math.ceil(count / 2) : count);
  return panel(
    parts.titles ? head("Badges", show.count ? `${won.size} / ${b.total}` : null) : null,
    h(
      "div",
      { class: "badges", style: { gridTemplateColumns: `repeat(${cols}, var(--badge))` } },
      each.map((i) => h("div", { class: `badge${won.has(i) ? "" : " no"}` }, picture(art[i], "badge-art", `Badge ${i + 1}`, () => h("span", { class: "badge-art none" }, i + 1)))),
    ),
  );
}

function drafted(feed) {
  const all = Array.isArray(feed.drafted) ? feed.drafted : [];
  const show = parts.drafted;
  const list = show.uncaught ? all : all.filter((f) => f.caught);
  const caught = all.filter((f) => f.caught).length;
  const grid = { class: "drafted" };
  if (options.cols) grid.style = { gridTemplateColumns: `repeat(${options.cols}, var(--fam))` };
  return panel(
    parts.titles ? head("Drafted", show.count ? `${caught} of ${all.length} caught` : null) : null,
    h(
      "div",
      grid,
      list.map((f) => h("div", { class: `fam${f.caught ? "" : " not"}`, title: f.name || "" }, picture(f.art, "fam-art", f.name), f.caught && show.marks ? check() : null)),
    ),
  );
}

// The draft as its board shows everyone (the feed's `draft`): whose turn it is and their clock, who's next, the latest
// pick and a log of the newest moves. The streamer's own moves and turns are marked in their accent.
// Who is up after the trainer on the clock, in turn order: names joined by arrows so it reads as a sequence.
function nextOrder(list) {
  return list.flatMap((p, i) => [
    i ? h("span", { class: "arrow", "aria-hidden": "true" }, "→") : null,
    h("b", { class: p.you ? "you" : "" }, p.name),
  ]);
}

let skew = 0; // the bot's time less this computer's, so a timer counts down by the bot's clock
const botNow = () => Date.now() / 1000 + skew;

const tag = (text, cls = "") => h("span", { class: `tag ${cls}`.trim() }, text);

function timerBox(timer) {
  const box = h("div", { class: "timer" });
  box.dataset.timer = JSON.stringify(timer);
  tickTimer(box);
  return box;
}

function tickTimer(box) {
  const c = clock(JSON.parse(box.dataset.timer), botNow());
  box.hidden = !c;
  if (!c) return;
  box.classList.toggle("low", c.low);
  box.classList.toggle("stopped", !c.running);
  box.replaceChildren(...[c.text ? h("b", {}, c.text) : null, c.note ? h("small", {}, c.note) : null].filter(Boolean));
}
// Each second: timers count down and "4m ago" moves on, without drawing the widget again.
setInterval(() => {
  document.querySelectorAll(".timer[data-timer]").forEach(tickTimer);
  for (const el of document.querySelectorAll(".ago[data-at]")) el.textContent = ago(Number(el.dataset.at), botNow());
  document.querySelectorAll(".families").forEach(turnPage);
}, 1000);

const famPic = (fam, cls) => picture(fam?.art, cls, fam?.name);
const short = (name) => String(name || "").replace(/ family$/, "");

function move(m) {
  const who = h("span", { class: `p${m.you ? " you" : ""}` }, m.trainer || "Nobody");
  let what;
  let pic = m.family ? famPic(m.family, "log-art") : h("span", { class: "log-art none" });
  if (m.kind === "trade") {
    const names = (list) => (Array.isArray(list) ? list : []).map((f) => short(f.name)).join(", ") || "nothing";
    what = h("span", { class: "fam" }, `traded ${names(m.gave)} to ${m.other || "another trainer"} for ${names(m.got)}`);
    pic = famPic((m.got || [])[0] || (m.gave || [])[0], "log-art");
  } else if (m.kind === "pass") {
    what = h("span", { class: "fam" }, "passed");
  } else {
    what = h("span", { class: "fam" }, m.family?.name || "");
  }
  const aside = m.kind === "wildcard" ? tag("WILDCARD", "wild") : m.kind === "given" ? tag("GIVEN", "given")
    : m.kind === "trade" ? tag("TRADE", "trade") : h("span", { class: "ago", "data-at": Number.isFinite(m.at) ? m.at : null }, ago(m.at, botNow()));
  return h("div", { class: `move ${m.kind}` }, h("span", { class: "n" }, Number.isInteger(m.no) ? m.no : ""), pic,
    h("span", { class: "what" }, who, " ", what), aside);
}

function chip(m) {
  const fam = m.kind === "trade" ? (m.got || [])[0] : m.family;
  const label = m.kind === "pass" ? "passed" : m.kind === "trade" ? "trade" : short(fam?.name);
  return h("div", { class: `chip ${m.kind}` }, fam ? famPic(fam, "chip-art") : null,
    h("b", { class: m.you ? "you" : "" }, m.trainer || "Nobody"), " ", label,
    m.kind === "wildcard" ? tag("WILDCARD", "wild") : null);
}

function onClock(d) {
  return h("div", { class: `clock${d.you ? " you" : ""}` }, h("span", { class: "dot" }),
    h("div", { class: "up" }, h("div", { class: "label" }, d.you ? "You're up" : "On the clock"), h("div", { class: "who-up" }, d.up || "")),
    d.timer ? timerBox(d.timer) : null);
}

function standing(d) {
  if (d.state === "picking") return null;
  const big = (text) => h("div", { class: "big" }, text);
  const small = (text) => h("div", { class: "small" }, text);
  if (d.state === "between") {
    const l = d.lined_up || {};
    const areas = Array.isArray(l.areas) ? l.areas.filter(Boolean) : [];
    return h("div", { class: "standing" }, small("Up next"), big(areas.join(" or ") || "The next area"),
      l.opener ? small(areas.length > 1 ? `${l.opener} opens and chooses which goes first` : `${l.opener} opens`) : null);
  }
  if (d.state === "paused") return h("div", { class: "standing" }, big("Paused"), small(d.area ? `Part way through ${d.area}` : ""));
  if (d.state === "done") return h("div", { class: "standing" }, big("Every area is drafted"));
  if (d.state === "ended") return h("div", { class: "standing" }, big("An admin ended the draft"));
  return null;
}

// The area's families as the board shows everyone (the feed's `draft.families`): what's still up for grabs, then
// what's been drafted here, greyed with who took it. A big area turns its pages, so every family gets its time.
function families(d, shape) {
  if (!["picking", "paused", "between"].includes(d.state)) return null;
  const row = shape.layout === "row";
  const big = shape.layout === "stage";
  const cols = shape.cols || FAMILY_COLS[shape.layout] || FAMILY_COLS.column;
  const rows = row ? 1 : shape.rows || FAMILY_ROWS;
  const taken = !row && !big && !options.hide.has("taken") && parts.draft.taken;
  const pages = familyPages(d, taken, cols * rows);
  if (!pages.length) return null;
  const open = d.families.filter((f) => f && !f.by).length;
  const tile = (f) =>
    h("div", { class: `ft${f.by ? " taken" : ""}`, title: f.name }, famPic(f, "ft-art"),
      row ? null : h("span", { class: `ft-name${f.by && f.you ? " you" : ""}` }, f.by || short(f.name)));
  const box = h("div", { class: `families${row ? " row" : big ? " big" : ""}` },
    h("div", { class: "fam-head" }, h("b", {}, d.state === "between" ? "Families" : "Up for grabs"),
      h("i", {}, h("span", {}, `${open} left`), h("span", { class: "pg" }))),
    ...pages.map((page) => h("div", { class: "fam-grid", style: { gridTemplateColumns: `repeat(${cols}, ${row ? "34px" : "minmax(0, 1fr)"})` } }, page.map(tile))));
  turnPage(box);
  return box;
}

function turnPage(box) {
  const pages = box.querySelectorAll(".fam-grid");
  const at = pageAt(pages.length, Date.now());
  pages.forEach((page, i) => (page.hidden = i !== at));
  const pg = box.querySelector(".pg");
  if (pg) pg.textContent = pages.length > 1 ? ` · ${at + 1}/${pages.length}` : "";
}

// layout=stage: the draft as the whole stream, for a stream of the draft itself. Drawn at 1920x1080 and scaled to the
// source, whatever its size: whose turn it is and their clock, the families still up for grabs as the main area, a
// place kept for a webcam, and every trainer with what they've taken in this area.
const STAGE = { w: 1920, h: 1080 };
function fit() {
  const s = Math.min(innerWidth / STAGE.w, innerHeight / STAGE.h);
  page.style.setProperty("--fit", String(s > 0 ? s : 1));
}
addEventListener("resize", fit);

function stageHero(d) {
  if (d.state !== "picking") {
    const s = standing(d);
    return h("div", { class: "hero idle" }, s ? [...s.childNodes] : null);
  }
  const last = latest(d);
  return h("div", { class: `hero${d.you ? " you" : ""}` },
    h("div", { class: "hero-who" },
      h("div", { class: "label" }, h("span", { class: "dot" }), d.you ? "You're up" : "On the clock"),
      h("div", { class: `hero-name${String(d.up || "").length > 22 ? " longer" : String(d.up || "").length > 14 ? " long" : ""}` }, d.up || ""),
      Array.isArray(d.next) && d.next.length
        ? h("div", { class: "next" }, "Up next  ", nextOrder(d.next))
        : null),
    d.timer ? timerBox(d.timer) : null,
    last ? h("div", { class: "hero-last" }, "Last pick  ", famPic(last.family, "hero-art"),
      h("b", { class: last.you ? "you" : "" }, last.trainer || "Nobody"), ` ${last.kind === "pick" ? "picked" : last.kind === "wildcard" ? "took" : "was given"} `,
      h("b", {}, short(last.family.name))) : null);
}

function stageTrainers(d, cam) {
  const list = Array.isArray(d.trainers) ? d.trainers.filter((t) => t && t.name) : [];
  if (!list.length) return null;
  const fams = Array.isArray(d.families) ? d.families.filter((f) => f && f.by) : [];
  const most = Math.max(0, ...list.map((t) => fams.filter((f) => f.by === t.name).length));
  // the column below the webcam spot (or all of it): 1080 less the stage's padding, top line and gaps
  const tall = 1080 - 72 - 64 - 24 - (cam ? 315 + 24 : 0);
  // two columns of cards once one would leave each card too short: past 4 trainers under the webcam, past 8 without
  const two = list.length > (cam ? 4 : 8);
  const size = pickSize(two ? Math.ceil(list.length / 2) : list.length, most, two ? 264 - 32 : 560 - 32, tall);
  return h("div", { class: `trainers${two ? " two" : ""}`, style: { "--pick": `${size}px` } }, list.map((t) => {
    const here = fams.filter((f) => f.by === t.name);
    const up = d.state === "picking" && t.name === d.up;
    const newest = latest(d);
    return h("div", { class: `trainer-card${up ? " up" : ""}${t.you ? " you" : ""}` },
      h("div", { class: "tc-head" }, h("b", {}, t.name),
        h("i", {}, `${here.length} here`, Number.isInteger(t.total) ? h("span", { class: "all" }, ` · ${t.total} in all`) : null)),
      h("div", { class: "tc-picks" }, here.map((f) =>
        h("span", { class: `tc-pick${newest && newest.trainer === t.name && newest.family?.name === f.name ? " newest" : ""}` }, famPic(f, "tc-art")))));
  }));
}

function stage(d, shape) {
  fit();
  const grid = families(d, { ...shape, layout: "stage" });
  const cam = !options.hide.has("cam") && parts.draft.cam;
  return h("div", { class: "stage" },
    h("div", { class: "stage-top" }, h("b", {}, heading(d)), h("span", {}, pickCount(d))),
    h("div", { class: "stage-main" }, stageHero(d), grid || h("div", { class: "families empty" })),
    h("div", { class: "stage-side" },
      cam ? h("div", { class: `cam${options.demo ? " demo" : ""}` }, options.demo ? "Your webcam" : null) : null,
      stageTrainers(d, cam)));
}

function draftWidget(feed) {
  const d = feed.draft;
  if (!d || typeof d !== "object") return note("update");
  const shape = fitLayout(draftOptions(options, parts.draft), innerWidth, innerHeight);
  if (shape.layout === "stage") return stage(d, shape);
  const list = moves(d, shape);
  if (shape.layout === "row") {
    return h("div", { class: "panel draft row" },
      parts.titles ? h("div", { class: "where" }, h("b", {}, heading(d)), h("span", {}, pickCount(d))) : null,
      d.state === "picking" ? onClock(d) : standing(d),
      h("div", { class: "strip" }, list.map(chip)),
      families(d, shape));
  }
  const last = latest(d);
  return panel(
    parts.titles ? head(heading(d), pickCount(d)) : null,
    d.state === "picking" ? onClock(d) : standing(d),
    d.state === "picking" && Array.isArray(d.next) && d.next.length
      ? h("div", { class: "next" }, "Up next  ", nextOrder(d.next))
      : null,
    last ? h("div", { class: "latest" }, famPic(last.family, "latest-art"),
      h("div", {}, h("div", { class: "t" }, `${last.trainer || "Nobody"} ${last.kind === "pick" ? "picked" : last.kind === "wildcard" ? "took" : "was given"}`),
        h("div", { class: "f" }, last.family.name))) : null,
    list.length ? h("div", { class: "log" }, list.map(move)) : null,
    families(d, shape),
  );
}

// One of the trainer's PC boxes (the feed's `box`): the one they turned to in Discord, or each in turn.
function box(feed) {
  if (feed.hidden) return party(feed);
  const b = feed.box;
  if (!b || typeof b !== "object") return note("boxes");
  const show = parts.box;
  const cols = options.cols || 6;
  return panel(
    parts.titles ? head(b.name || "Box", Number.isInteger(b.at) && Number.isInteger(b.of) ? `${b.at} / ${b.of}` : null) : null,
    h(
      "div",
      { class: "box", style: { gridTemplateColumns: `repeat(${cols}, var(--fam))` } },
      boxSlots(b, show.slots).map((m) =>
        m
          ? h(
              "div",
              { class: `cell${m.drafted === false && !show.undrafted ? " not" : ""}`, title: m.species || "" },
              picture(m.art, "fam-art", m.species),
              m.shiny ? star() : null,
              show.level && Number.isInteger(m.level) ? h("em", { class: "lv" }, m.level) : null,
            )
          : h("div", { class: "cell empty" }),
      ),
    ),
  );
}

const WIDGETS = { party, badges, drafted, draft: draftWidget, box };
let drawn = "";
let fed = false; // a feed is on screen: a bot that stops answering for a while leaves it there

function show(node, text) {
  if (text === drawn) return;
  drawn = text;
  root.replaceChildren(node);
}

function draw(feed, text) {
  fed = true;
  if (Number.isFinite(feed.draft?.now)) skew = feed.draft.now - Date.now() / 1000;
  dress(feed);
  // the bot's time changes every feed; only a change in what's shown draws the widget again
  show(WIDGETS[widget](feed), text.replace(/"now":\d+,?/, ""));
}

let failures = 0;
async function ask() {
  let code = 0;
  try {
    const answer = await fetch(feedUrl(options.address), {
      method: "POST",
      body: options.key,
      headers: { "Content-Type": "text/plain" },
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    code = answer.status;
    if (code === 200) {
      const text = await answer.text();
      draw(JSON.parse(text), text);
    }
  } catch {
    code = code === 200 ? 500 : code;
  }
  failures = code === 200 ? 0 : failures + 1;
  const next = after(code, failures);
  if (next.note && !(fed && next.note === "offline")) {
    fed = false;
    show(note(next.note), next.note);
  }
  setTimeout(ask, widget === "box" && code === 200 ? BOX_POLL : next.wait);
}

if (!WIDGETS[widget]) {
  root.textContent = "";
} else if (options.demo) {
  const demo = options.demo === "hidden" ? { ...DEMO, party: null, hidden: DEMO.hiddenReason }
    : options.demo === "between" ? { ...DEMO, draft: DEMO_BETWEEN } : options.demo === "big" ? { ...DEMO, draft: DEMO_BIG }
    : options.demo === "late" ? { ...DEMO, draft: DEMO_LATE } : DEMO;
  draw(demo, options.demo);
} else if (!options.key || !options.address) {
  show(note("setup"), "setup");
} else {
  ask();
}
