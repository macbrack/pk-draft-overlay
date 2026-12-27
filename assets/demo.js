// A made-up feed for `#demo`, so a streamer can place and style a widget before their draft starts. It holds no
// game's names or pictures: plain shapes stand in for the sprites and badges the bot serves on a real link.
const mon = (name, level, kos, item, hp, most, status = "", shiny = false) =>
  ({ name, species: name, level, shiny, kos, item, hp, most, status, types: [], art: null, item_art: null });

export const DEMO = {
  v: 1,
  trainer: "Trainer",
  game: "Demo",
  synced: null,
  hidden: null,
  hiddenReason: "Teams are locked for the Invitational.",
  party: [
    mon("Ace", 47, 9, "Lucky charm", 131, 146, "", true),
    mon("Bruiser", 48, 12, "Iron band", 61, 170),
    mon("Spark", 46, 4, "Smooth stone", 110, 118, "PARALYSIS"),
    mon("Digger", 47, 6, "Red ribbon", 23, 181),
    mon("Blaze", 45, 3, "Wind feather", 0, 150),
    mon("Tide", 46, 1, "Sea shell", 118, 118, "POISON"),
  ],
  badges: { won: [0, 1, 2, 3, 4, 5, 6], total: 18, art: Array(18).fill(null) },
  drafted: [true, true, true, true, true, true, true, false, true, false, true, false, false, false]
    .map((caught, i) => ({ name: `Family ${i + 1}`, caught, shiny: false, art: null })),
};
