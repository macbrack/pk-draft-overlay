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
  up: "Duckie",
  you: false,
  next: [{ name: "Tangents", you: false }, { name: "Trainer", you: true }, { name: "Josh", you: false }],
  timer: { kind: "pool", due: now + 6120, left: 6120, stopped: "" },
  lined_up: null,
  log: [
    { kind: "pick", no: 6, area: AREA, at: now - 20, trainer: "Josh", you: false, family: fam("Gible", 443) },
    { kind: "pick", no: 5, area: AREA, at: now - 140, trainer: "Trainer", you: true, family: fam("Bagon", 371) },
    { kind: "wildcard", no: null, area: AREA, at: now - 200, trainer: "Tangents", you: false, family: fam("Deino", 633) },
    { kind: "pick", no: 4, area: AREA, at: now - 320, trainer: "Tangents", you: false, family: fam("Axew", 610) },
    { kind: "pick", no: 3, area: AREA, at: now - 540, trainer: "Duckie", you: false, family: fam("Dratini", 147) },
    { kind: "pick", no: 2, area: AREA, at: now - 700, trainer: "Josh", you: false, family: fam("Beldum", 374) },
    { kind: "pick", no: 1, area: AREA, at: now - 900, trainer: "Trainer", you: true, family: fam("Larvitar", 246) },
  ],
};
export const DEMO_BETWEEN = {
  ...DEMO_DRAFT, state: "between", area: "Split 4", picks: { made: 0, total: 22 }, up: null, next: [], timer: null,
  lined_up: { areas: ["Split 4"], opener: "Tangents", you: false },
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
