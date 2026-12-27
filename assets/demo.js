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
