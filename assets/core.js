// What the overlay pages decide, kept free of the page so `node --test` checks it: reading a link's options, which
// party members a source shows, how its HP and status read, and how long to wait before asking the bot again.

export const VERSION = 1;
export const POLL = 10_000; // the bot's feed: the game syncs within about 15 s of a change (poke-drafter overlay-feed.md)

const THEMES = ["bot", "dark", "light", "bare"]; // bot: the trainer's own /boxstyle looks, from the feed
const LAYOUTS = ["column", "row", "stage"];
const HIDEABLE = ["title", "hp", "item", "kos", "level", "status", "uncaught", "count",
  // the draft widget's parts
  "timer", "next", "latest", "log", "sprites", "times", "numbers", "mine", "families", "taken", "names", "cam"];

// Options come from the link's `?` part (what a streamer edits) and its `#` part (where the bot puts the key and
// address); either may hold them, the `?` part winning. The key and address are only ever read from the `#` part,
// which a browser never sends to the page's host.
export function readOptions(search, hash) {
  const fromHash = new URLSearchParams(String(hash || "").replace(/^#/, ""));
  const fromSearch = new URLSearchParams(String(search || "").replace(/^\?/, ""));
  const get = (name) => fromSearch.get(name) ?? fromHash.get(name);
  const pick = (value, allowed) => (allowed.includes(value) ? value : allowed[0]);
  const whole = (value, low, high) => {
    const n = Number.parseInt(value, 10);
    return Number.isInteger(n) && n >= low && n <= high ? n : null;
  };
  const hide = new Set(
    [fromHash.get("hide"), fromSearch.get("hide")]
      .filter(Boolean)
      .flatMap((v) => v.split(","))
      .map((v) => v.trim().toLowerCase())
      .filter((v) => HIDEABLE.includes(v)),
  );
  const slot = whole(get("slot"), 1, 6);
  const scale = Number.parseFloat(get("scale"));
  return {
    key: fromHash.get("k") || "",
    address: address(fromHash.get("a")),
    demo: fromSearch.has("demo") ? fromSearch.get("demo") || "on" : fromHash.has("demo") ? fromHash.get("demo") || "on" : "",
    theme: pick(get("theme"), THEMES),
    layout: pick(get("layout"), LAYOUTS),
    layoutGiven: LAYOUTS.includes(get("layout")),
    from: slot ?? whole(get("from"), 1, 6) ?? 1,
    to: slot ?? whole(get("to"), 1, 6) ?? 6,
    cols: whole(get("cols"), 1, 30),
    log: whole(get("log"), 0, LOG_MOST),
    rows: whole(get("rows"), 1, 12),
    scale: Number.isFinite(scale) && scale >= 0.5 && scale <= 4 ? scale : 1,
    hide,
  };
}

// The bot's address as the link gave it, only an https one (the bot never hands out another), without a
// trailing slash.
export function address(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href.replace(/\/+$/, "") : "";
  } catch {
    return "";
  }
}

const HEX = /^#[0-9a-f]{6}$/i;
const FRAMES = ["prism"];

// The draft widget's parts a trainer can hide in the bot, named as the link's `hide=` names them.
export const DRAFT_PARTS = ["timer", "next", "latest", "log", "sprites", "times", "numbers", "mine", "families", "taken", "names", "cam"];

// What a widget shows (the feed's `show`, the trainer's overlay options in the bot, poke-drafter overlay-feed.md):
// every part shown, on a panel, where a bot sends none or leaves one out, so an older bot draws as it always did.
export function visible(show) {
  const s = show && typeof show === "object" ? show : {};
  const part = (group, names) => {
    const given = s[group] && typeof s[group] === "object" ? s[group] : {};
    return Object.fromEntries(names.map((n) => [n, given[n] !== false]));
  };
  const party = s.party && typeof s.party === "object" ? s.party : {};
  return {
    titles: s.titles !== false,
    clear: s.panel === "clear",
    party: { ...part("party", ["ace", "level", "hp", "status", "item"]), species: party.names === "species" },
    badges: part("badges", ["count", "unwon"]),
    drafted: part("drafted", ["count", "marks", "uncaught"]),
    box: part("box", ["level", "undrafted", "slots"]),
    draft: { ...part("draft", DRAFT_PARTS), ...draftShape(s.draft) },
  };
}

// The draft widget's layout, log length and rows of families the trainer chose in the bot (overlay-feed.md,
// `show.draft`); null where they didn't, or the bot doesn't say.
function draftShape(given) {
  const d = given && typeof given === "object" ? given : {};
  return {
    layout: LAYOUTS.includes(d.layout) ? d.layout : null,
    length: Number.isInteger(d.length) && d.length >= 0 && d.length <= LOG_MOST ? d.length : null,
    rows: Number.isInteger(d.rows) && d.rows >= 1 && d.rows <= 12 ? d.rows : null,
  };
}

// The draft widget's layout, log length and rows of families: the link's when it gives them, else the trainer's
// from the bot.
export function draftOptions(options, draft) {
  return {
    ...options,
    layout: options.layoutGiven ? options.layout : draft?.layout || "column",
    log: options.log ?? draft?.length ?? null,
    rows: options.rows ?? draft?.rows ?? null,
  };
}

// The full-screen draft is drawn for a stream-sized source. Where it's the trainer's choice in the bot (the link names
// no layout) and the source is shaped for something else, the layout that fits it: a ticker for a short, wide source, a
// panel for a narrow one, so a source set up beside the game before the full screen came keeps working.
export function fitLayout(shape, width, height) {
  if (shape.layout !== "stage" || shape.layoutGiven || !(width > 0 && height > 0)) return shape;
  if (height < 360 && width >= height * 3) return { ...shape, layout: "row" };
  if (width < height * 1.3) return { ...shape, layout: "column" };
  return shape;
}

// The size of each pick in the full-screen draft's trainer cards (px): the largest that lets every trainer's picks this
// area fit their card, wrapping onto more rows, with `cards` cards stacked in `height` and each `width` wide inside.
export function pickSize(cards, most, width, height) {
  const head = 34; // a card's name line and padding
  const gap = 8;
  const room = (height - (cards - 1) * 10) / Math.max(1, cards) - head - 20;
  for (let size = 64; size > 20; size -= 2) {
    const across = Math.max(1, Math.floor((width + gap) / (size + gap)));
    const rows = Math.max(1, Math.ceil(most / across));
    if (rows * (size + gap) - gap <= room) return size;
  }
  return 20;
}

// A colour as CSS with some of the stream showing through, so a panel sits on the game like the overlay's own themes.
export function seeThrough(hex, alpha) {
  if (!HEX.test(hex)) return "";
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// The trainer's looks (the feed's `style`, poke-drafter overlay-feed.md) as what the page sets: CSS variables for
// their colours, their wallpaper's picture, frame, name colours and badge. Anything malformed is left out, so a
// page never draws from a value it can't trust.
export function looks(style, base) {
  if (!style || typeof style !== "object") return null;
  const c = style.colors && typeof style.colors === "object" ? style.colors : {};
  const vars = {};
  const put = (name, value) => {
    if (HEX.test(value)) vars[name] = value;
  };
  if (HEX.test(c.page)) vars["--bg"] = seeThrough(c.page, 0.9);
  put("--tile", c.tile);
  put("--well", c.well);
  put("--ink", c.ink);
  put("--soft", c.soft);
  put("--title", c.title);
  put("--count", c.accent);
  put("--line", c.rule);
  const stops = Array.isArray(style.name) ? style.name.filter((v) => HEX.test(v)).slice(0, 4) : [];
  return {
    dark: style.dark === true,
    vars,
    wallpaper: artUrl(base, style.wallpaper),
    frame: FRAMES.includes(style.frame) ? style.frame : "",
    name: stops.length > 1 ? `linear-gradient(90deg, ${stops.join(", ")})` : stops[0] || "",
    badge: style.badge === true,
    knockouts: style.knockouts !== false,
  };
}

export const feedUrl = (base) => `${base}/v1/overlay`;

// A picture the feed named; ids are the bot's 24 hex digits, anything else draws nothing.
export const artUrl = (base, id) => (typeof id === "string" && /^[0-9a-f]{24}$/.test(id) ? `${base}/v1/overlay/art/${id}.png` : "");

// The `#demo` feed's pictures, linked from PokeAPI's public sprite repository so the guide shows what a widget looks
// like without this repo holding any game art. Only paths under it, never a whole address from anywhere.
export const DEMO_ART = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/";
export const demoArt = (path) => (typeof path === "string" && /^[a-z]+(?:\/[a-z0-9-]+)*\.png$/.test(path) ? DEMO_ART + path : "");

// The party slots a source shows (`slot`, or `from` to `to`), each with its place in the party.
export function slots(party, options) {
  const low = Math.min(options.from, options.to);
  const high = Math.max(options.from, options.to);
  return (Array.isArray(party) ? party : [])
    .map((mon, index) => ({ mon, place: index + 1 }))
    .filter(({ place }) => place >= low && place <= high);
}

// HP as a share and a colour, as the games colour it: green over half, yellow over a quarter, red at or below.
// Nothing when the game didn't say, so an old connector never reads as unhurt.
export function health(hp, most) {
  if (!Number.isInteger(hp) || !Number.isInteger(most) || most <= 0 || hp < 0 || hp > most) return null;
  const share = hp / most;
  return { share, zone: hp === 0 ? "out" : share > 0.5 ? "high" : share > 0.25 ? "mid" : "low" };
}

const STATUSES = {
  POISON: "PSN",
  BURN: "BRN",
  SLEEP: "SLP",
  PARALYSIS: "PAR",
  FROZEN: "FRZ",
  FROSTBITE: "FRB",
  NUMB: "NMB",
  DIZZY: "DZY",
  LEECHED: "LCH",
};

// A status's short tag and its colour class; a status this page doesn't know shows its first three letters.
export function status(key) {
  if (typeof key !== "string" || !key) return null;
  const upper = key.toUpperCase();
  return { tag: STATUSES[upper] || upper.slice(0, 3), kind: STATUSES[upper] ? upper.toLowerCase() : "other" };
}

// How long to wait before asking again after an answer (its HTTP status, or 0 for no answer at all), and what the
// page says meanwhile. `failures` counts the misses in a row, so a bot that's down is asked less and less often.
export function after(code, failures) {
  if (code === 200) return { wait: POLL, note: null };
  if (code === 401) return { wait: 60_000, note: "replaced" };
  if (code === 404) return { wait: 60_000, note: "stopped" };
  if (code === 429) return { wait: 30_000, note: null };
  return { wait: Math.min(POLL * 2 ** Math.min(failures, 3), 60_000), note: failures >= 3 ? "offline" : null };
}

// The box widget asks more often, so a box the streamer turns to in Discord is on screen within seconds. Its feed is
// the same as every widget's, and the bot allows each key 120 a minute.
export const BOX_POLL = 3_000;

// The slots of the box on stream (the feed's `box`): each slot in order with its Pokemon or null for an empty one, or
// only the Pokemon, packed, when the trainer hides empty slots. A slot past the box's size is left out.
export function boxSlots(box, withEmpty) {
  if (!box || !Array.isArray(box.mons)) return [];
  const size = Number.isInteger(box.size) && box.size > 0 ? Math.min(box.size, 120) : 30;
  const at = new Map(box.mons.filter((m) => Number.isInteger(m.slot) && m.slot >= 0 && m.slot < size).map((m) => [m.slot, m]));
  if (!withEmpty) return [...at.keys()].sort((a, b) => a - b).map((slot) => at.get(slot));
  return Array.from({ length: size }, (_, slot) => at.get(slot) || null);
}

// What the page says when it has nothing to draw, by the note above or the link itself.
export const NOTES = {
  setup: ["Link needed", "Run /streamoverlay in your draft's Discord and paste the link it gives you here."],
  replaced: ["Link replaced", "This link was replaced, or its draft was deleted. Run /streamoverlay for a new one."],
  stopped: ["Draft not running", "The draft this link belongs to isn't running right now."],
  offline: ["Can't reach the bot", "Trying again shortly."],
  waiting: ["Waiting for your game", "Your party shows here once your game syncs with the draft bot."],
  boxes: ["Waiting for your game", "Your PC boxes show here once your game syncs with the draft bot."],
  update: ["Bot update needed", "The draft bot doesn't send the draft yet. It will after its next update."],
};

// ---------- the draft widget ----------

export const LOG_MOST = 30; // the bot sends at most this many moves (overlay-feed.md, `draft.log`)
export const LOG_SHOWN = { column: 6, row: 8 }; // moves shown unless the link sets `log`

const MOVES = ["pick", "pass", "wildcard", "given", "trade"];

// The moves a draft widget lists: the kinds this page knows, newest first, as many as the link asks for.
export function moves(draft, options) {
  const log = Array.isArray(draft?.log) ? draft.log : [];
  const most = options.log ?? LOG_SHOWN[options.layout] ?? LOG_SHOWN.column;
  return log.filter((m) => m && MOVES.includes(m.kind)).slice(0, most);
}

// The newest move that put a family somewhere (a pick, a wildcard or a family given): the widget's "latest pick".
export function latest(draft) {
  const log = Array.isArray(draft?.log) ? draft.log : [];
  return log.find((m) => m && ["pick", "wildcard", "given"].includes(m.kind) && m.family) || null;
}

// ---------- the area's families (the feed's `draft.families`, as the board shows them) ----------

export const FAMILY_COLS = { column: 6, row: 12, stage: 9 }; // families a row unless the link sets `cols`
export const FAMILY_ROWS = 4; // rows a page in the panel unless the link sets `rows`; the ticker has one
export const FAMILY_TURN = 8_000; // how long each page of a big area stays on screen

// The area's families a widget shows, in pages of `per`: the board's order (still up for grabs, then drafted here),
// the drafted ones left out when `taken` is false. An empty list for a bot that sends none.
export function familyPages(draft, taken, per) {
  const all = Array.isArray(draft?.families) ? draft.families.filter((f) => f && typeof f === "object" && f.name) : [];
  const shown = taken ? all : all.filter((f) => !f.by);
  const size = Math.max(1, per);
  const pages = [];
  for (let i = 0; i < shown.length; i += size) pages.push(shown.slice(i, i + size));
  return pages;
}

// The page on screen at `now` (milliseconds): each in turn, the same on every widget and after every redraw.
export const pageAt = (count, now) => (count > 1 ? Math.floor(now / FAMILY_TURN) % count : 0);

// Time as a clock shows it: 4:05 under an hour, 2h 14m from there, 3d 4h from a day.
export function span(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${String(m).padStart(2, "0")}m`;
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

// How long ago a move was: now, 4m, 2h, 3d.
export function ago(at, now) {
  if (!Number.isFinite(at) || !Number.isFinite(now)) return "";
  const s = Math.max(0, now - at);
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

const STOPPED = {
  paused: "Paused",
  held: "Held",
  hours: "Waiting for active hours",
  ready: "Waiting for everyone to be ready",
  first: "First turn, not timed",
  window: "Outside active hours",
  waiting: "Waiting",
};

// What the timer box says at `now` (the bot's time): a countdown to `due` while it runs, else the time left and why
// it's stopped. Nothing for no timer, or one stopped with no turn to time.
export function clock(timer, now) {
  if (!timer || typeof timer !== "object") return null;
  const running = Number.isFinite(timer.due) && !timer.stopped;
  if (running) {
    const rest = timer.due - now;
    return { text: span(rest), note: timer.kind === "speed" ? "Auto pick" : "", low: rest <= (timer.kind === "speed" ? 10 : 60), running };
  }
  if (timer.stopped === "idle" || !STOPPED[timer.stopped]) return null;
  return { text: Number.isFinite(timer.left) ? span(timer.left) : "", note: STOPPED[timer.stopped], low: false, running };
}

// The draft widget's heading: the area, or what the draft is doing when no area is being drafted.
export function heading(draft) {
  switch (draft?.state) {
    case "done":
      return "Draft complete";
    case "ended":
      return "Draft ended";
    case "between":
      return "Between areas";
    default:
      return draft?.area || "Draft";
  }
}

// The count beside the heading: the pick being made while picking ("Pick 7 of 24"), how far it got while paused.
export function pickCount(draft) {
  const p = draft?.picks;
  if (!p || !Number.isInteger(p.made) || !Number.isInteger(p.total) || p.total <= 0) return "";
  if (draft.state === "picking") return `Pick ${Math.min(p.made + 1, p.total)} of ${p.total}`;
  if (draft.state === "paused") return `${p.made} of ${p.total} picked`;
  return "";
}
