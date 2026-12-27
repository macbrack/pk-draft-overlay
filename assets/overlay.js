// The overlay page: asks the bot for the trainer's feed and draws one widget (the page's `data-widget`). Everything
// the feed says is set as text, never as markup: trainer names and nicknames are typed by players.
import { NOTES, after, artUrl, demoArt, feedUrl, health, looks, readOptions, slots, status, visible } from "./core.js";
import { DEMO } from "./demo.js";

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
    else if (name === "style") Object.assign(node.style, value);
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

const WIDGETS = { party, badges, drafted };
let drawn = "";
let fed = false; // a feed is on screen: a bot that stops answering for a while leaves it there

function show(node, text) {
  if (text === drawn) return;
  drawn = text;
  root.replaceChildren(node);
}

function draw(feed, text) {
  fed = true;
  dress(feed);
  show(WIDGETS[widget](feed), text);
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
  setTimeout(ask, next.wait);
}

if (!WIDGETS[widget]) {
  root.textContent = "";
} else if (options.demo) {
  draw(options.demo === "hidden" ? { ...DEMO, party: null, hidden: DEMO.hiddenReason } : DEMO, options.demo);
} else if (!options.key || !options.address) {
  show(note("setup"), "setup");
} else {
  ask();
}
