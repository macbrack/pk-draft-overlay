// What the overlay pages decide, kept free of the page so `node --test` checks it: reading a link's options, which
// party members a source shows, how its HP and status read, and how long to wait before asking the bot again.

export const VERSION = 1;
export const POLL = 10_000; // the bot's feed: the game syncs within about 15 s of a change (poke-drafter overlay-feed.md)

const THEMES = ["bot", "dark", "light", "bare"]; // bot: the trainer's own /boxstyle looks, from the feed
const LAYOUTS = ["column", "row"];
const HIDEABLE = ["title", "hp", "item", "kos", "level", "status", "uncaught", "count"];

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
    from: slot ?? whole(get("from"), 1, 6) ?? 1,
    to: slot ?? whole(get("to"), 1, 6) ?? 6,
    cols: whole(get("cols"), 1, 30),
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
  };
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

// What the page says when it has nothing to draw, by the note above or the link itself.
export const NOTES = {
  setup: ["Link needed", "Run /streamoverlay in your draft's Discord and paste the link it gives you here."],
  replaced: ["Link replaced", "This link was replaced, or its draft was deleted. Run /streamoverlay for a new one."],
  stopped: ["Draft not running", "The draft this link belongs to isn't running right now."],
  offline: ["Can't reach the bot", "Trying again shortly."],
  waiting: ["Waiting for your game", "Your party shows here once your game syncs with the draft bot."],
};
