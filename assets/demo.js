// A made-up feed for `#demo`, so a streamer can place and style a widget before their draft starts. Its pictures are
// linked from PokeAPI's public sprite repository (core.js `demoArt`), never copied here; a real link's come from the bot.
const mon = (name, dex, level, kos, item, hp, most, status = "", shiny = false) => ({
  name, species: name, level, shiny, kos, item, hp, most, status, types: [], ace: name === "Garchomp",
  art: `pokemon/${shiny ? "shiny/" : ""}${dex}.png`, item_art: null,
});

const FAMILIES = [
  ["Gardevoir", 282], ["Garchomp", 445], ["Rotom", 479], ["Excadrill", 530], ["Talonflame", 663], ["Toxapex", 748],
  ["Mimikyu", 778], ["Absol", 359], ["Lucario", 448], ["Gengar", 94], ["Scizor", 212], ["Dragonite", 149],
  ["Volcarona", 637], ["Aegislash", 681],
];
const CAUGHT = [true, true, true, true, true, true, true, false, true, false, true, false, false, false];

export const DEMO = {
  v: 1,
  trainer: "Trainer",
  game: "Demo",
  synced: null,
  hidden: null,
  hiddenReason: "Teams are locked for the Invitational.",
  party: [
    mon("Gardevoir", 282, 47, 9, "Choice Specs", 131, 146, "", true),
    mon("Garchomp", 445, 48, 12, "Life Orb", 61, 170),
    mon("Rotom", 479, 46, 4, "Leftovers", 110, 118, "PARALYSIS"),
    mon("Excadrill", 530, 47, 6, "Focus Sash", 23, 181),
    mon("Talonflame", 663, 45, 3, "Sharp Beak", 0, 150),
    mon("Toxapex", 748, 46, 1, "Black Sludge", 118, 118, "POISON"),
  ],
  badges: { won: [0, 1, 2, 3, 4, 5, 6], total: 18, art: Array.from({ length: 18 }, (_, i) => `badges/${i + 1}.png`) },
  drafted: FAMILIES.map(([name, dex], i) => ({ name, caught: CAUGHT[i], shiny: false, art: `pokemon/${dex}.png` })),
};

// The draft widget's demo: a pick timer running down, its newest moves a few minutes apart.
const now = Math.floor(Date.now() / 1000);
const fam = (name, dex) => ({ name: `${name} family`, art: `pokemon/${dex}.png` });
const AREA = "Split 3";
export const DEMO_DRAFT = {
  now,
  state: "picking",
  area: AREA,
  picks: { made: 6, total: 24 },
  up: "Player 3",
  you: false,
  next: [{ name: "Player 4", you: false }, { name: "Trainer", you: true }, { name: "Player 2", you: false }],
  timer: { kind: "pool", due: now + 6120, left: 6120, stopped: "" },
  lined_up: null,
  log: [
    { kind: "pick", no: 6, area: AREA, at: now - 20, trainer: "Player 2", you: false, family: fam("Gible", 443) },
    { kind: "pick", no: 5, area: AREA, at: now - 140, trainer: "Trainer", you: true, family: fam("Bagon", 371) },
    { kind: "wildcard", no: null, area: AREA, at: now - 200, trainer: "Player 4", you: false, family: fam("Deino", 633) },
    { kind: "pick", no: 4, area: AREA, at: now - 320, trainer: "Player 4", you: false, family: fam("Axew", 610) },
    { kind: "pick", no: 3, area: AREA, at: now - 540, trainer: "Player 3", you: false, family: fam("Dratini", 147) },
    { kind: "pick", no: 2, area: AREA, at: now - 700, trainer: "Player 2", you: false, family: fam("Beldum", 374) },
    { kind: "pick", no: 1, area: AREA, at: now - 900, trainer: "Trainer", you: true, family: fam("Larvitar", 246) },
  ],
};
// the area as its board shows it: what's left, then what's been drafted here, with who took it
const LEFT = [["Riolu", 447], ["Ralts", 280], ["Shinx", 403], ["Litwick", 607], ["Honedge", 679], ["Frigibax", 996],
  ["Goomy", 704], ["Jangmo-o", 782], ["Dreepy", 885], ["Pawniard", 624], ["Sneasel", 215], ["Magnemite", 81],
  ["Trapinch", 328], ["Snorunt", 361], ["Tinkatink", 957], ["Charcadet", 935], ["Mareanie", 747], ["Rookidee", 821]];
const families = (left) => [...left.map(([name, dex]) => ({ ...fam(name, dex), by: null, you: false })),
  ...DEMO_DRAFT.log.filter((m) => m.kind === "pick").map((m) => ({ ...m.family, by: m.trainer, you: m.you }))];
DEMO_DRAFT.families = families(LEFT);
DEMO_DRAFT.trainers = [{ name: "Trainer", you: true, total: 14 }, { name: "Player 2", you: false, total: 15 },
  { name: "Player 3", you: false, total: 14 }, { name: "Player 4", you: false, total: 15 }];
// a big area: more families than a page holds, so the widget turns its pages
const MORE = [["Chikorita", 152], ["Cyndaquil", 155], ["Totodile", 158], ["Mareep", 179], ["Wooper", 194],
  ["Murkrow", 198], ["Gligar", 207], ["Snubbull", 209], ["Teddiursa", 216], ["Slugma", 218], ["Swinub", 220],
  ["Houndour", 228], ["Phanpy", 231], ["Treecko", 252], ["Torchic", 255], ["Mudkip", 258], ["Poochyena", 261],
  ["Lotad", 270], ["Seedot", 273], ["Taillow", 276], ["Wingull", 278], ["Shroomish", 285], ["Slakoth", 287],
  ["Makuhita", 296], ["Aron", 304], ["Meditite", 307], ["Electrike", 309], ["Carvanha", 318], ["Numel", 322],
  ["Spoink", 325], ["Swablu", 333], ["Barboach", 339], ["Corphish", 341], ["Baltoy", 343], ["Lileep", 345],
  ["Anorith", 347], ["Feebas", 349], ["Shuppet", 353], ["Duskull", 355], ["Spheal", 363], ["Clamperl", 366],
  ["Starly", 396]];
export const DEMO_BIG = { ...DEMO_DRAFT, picks: { made: 6, total: 48 }, families: families([...LEFT, ...MORE]),
  trainers: [...DEMO_DRAFT.trainers, { name: "Player 5", you: false, total: 13 }, { name: "Player 6", you: false, total: 14 }] };
// late in the big area: every trainer holds a full row of its families
const SIX = ["Trainer", "Player 2", "Player 3", "Player 4", "Player 5", "Player 6"];
export const DEMO_LATE = { ...DEMO_BIG, picks: { made: 42, total: 48 },
  families: DEMO_BIG.families.map((f, i) => (f.by || i >= 36 ? f : { ...f, by: SIX[i % 6], you: i % 6 === 0 }))
    .sort((a, b) => Number(Boolean(a.by)) - Number(Boolean(b.by))),
  trainers: SIX.map((name, i) => ({ name, you: i === 0, total: 20 + i })) };
export const DEMO_BETWEEN = {
  ...DEMO_DRAFT, state: "between", area: "Split 4", picks: { made: 0, total: 22 }, up: null, next: [], timer: null,
  lined_up: { areas: ["Split 4"], opener: "Player 4", you: false }, families: families(LEFT).filter((f) => !f.by),
};
DEMO.draft = DEMO_DRAFT;
// a PC box: a few Pokemon in their slots, one of another trainer's families greyed where the trainer greys them
const BOXED = [["Lucario", 448, 0, 41], ["Absol", 359, 1, 38], ["Mimikyu", 778, 3, 40], ["Gengar", 94, 7, 44],
  ["Scizor", 212, 8, 39], ["Pikachu", 25, 13, 22, false], ["Dragonite", 149, 20, 47], ["Volcarona", 637, 27, 45]];
DEMO.box = {
  index: 2, name: "Keepers", size: 30, at: 3, of: 12,
  mons: BOXED.map(([species, dex, slot, level, drafted = true]) =>
    ({ slot, species, level, shiny: species === "Absol", drafted, art: `pokemon/${species === "Absol" ? "shiny/" : ""}${dex}.png` })),
};
