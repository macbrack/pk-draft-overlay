# Draft overlay: guide for agents and developers

The one guide for this repo; `CLAUDE.md` only imports it. README says what the widgets do; `index.html` is the guide
streamers read. `docs/roadmap.md` holds what's approved and next, and ideas awaiting MacLeod (craft:roadmap).

MacLeod owns the project. Their standards are those in macbrack/rejuvenation-plus's AGENTS.md ("How to work here"):
long-term solutions, reproduce bugs with a failing test, never break what works, docs in the same change, an
independent check before delivery. Merge your own PR once CI is green and it passed the check.

## How it fits together

Static pages on GitHub Pages (`.github/workflows/pages.yml`, on every push to `master`). Each widget page loads
`assets/overlay.js`, which asks the draft bot (macbrack/poke-drafter, `drafter/overlay.py`) for the trainer's feed
every 10 seconds and draws it, in the trainer's `/boxstyle` looks (the feed's `style`) unless the link names a
theme of the overlay's own. **The contract is poke-drafter's `docs/overlay-feed.md`**: change both together, and
never stop reading a key a bot still sends.

## Layout
- `party.html`, `badges.html`, `drafted.html`, `draft.html`: one widget each (`data-widget`); the same shell otherwise.
- `assets/core.js`: everything decided without the page (options, slots, HP, status, retry timing); `tests/` checks it.
- `assets/overlay.js`: the page: fetching and drawing. `assets/demo.js`: the `#demo` feed.
- `assets/overlay.css`: the widgets' look; colours and sizes are CSS variables streamers override in OBS (README).
- `index.html`, `assets/guide.css`: the setup guide with live demos.

## Rules
1. **The key never leaves the `#` part.** Read `k` and `a` only from `location.hash`; send the key only in the POST
   body; `referrerPolicy: no-referrer`. Never log it.
2. **Feed text is text.** Nicknames and trainer names are typed by players: build nodes and set text, never
   `innerHTML` with feed values. Pictures only by the bot's 24-hex ids, from the `https` address the link gave.
3. **No game art or other assets we can't share in the repo.** The bot serves a link's pictures; `#demo` links its
   sample sprites from PokeAPI's public sprite repository (`core.js` `demoArt`), never copies them in.
4. **Never break a published link** (MacLeod, 2026-12-27: "never break old links unless absolutely necessary"). A
   link in OBS keeps working through every update until its trainer presses New links: its page, every option and
   every value it ever took, its key, the CSS variables the guide tells streamers to set, and how it draws in the source size it was set up for. Add pages, options and
   values; never rename or drop one. A change to what a link draws by default goes in the bot, which keeps the old
   default for links handed out before it (poke-drafter `overlay-feed.md`, "Links keep working"); a page reads a
   missing feed key as an older bot sent it. `tests/links.test.js` lists what's been published: add to its lists,
   never take from them. If a break is truly unavoidable, say so to MacLeod before it ships.
5. Keep the pages dependency-free (no build step): OBS loads them as they are.

## Publishing
`pages.yml` publishes a copy of the pages with every script, stylesheet and font address stamped with the commit
(`tools/stamp.mjs`, `?v=<commit>`). GitHub Pages lets browsers and OBS keep a file 10 minutes, so without it a new
page could run beside an old cached script. Reference new assets the same way (`src="assets/..."`, `from "./..."`,
`url("...")`) so the stamp finds them; `tests/stamp.test.js` checks the real pages.

## Commands
`npm test` (Node 22+, no install). Check the look in a browser against a stand-in bot (Playwright's `page.route` on
the `a` address) or with `#demo`, in all three themes.
