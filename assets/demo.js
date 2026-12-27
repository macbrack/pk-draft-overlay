// A made-up feed for `#demo`, so a streamer can place and style a widget before their draft starts. It has no
// pictures: the pages never carry game art, which only the bot serves.
export const DEMO = {
  v: 1,
  trainer: "Trainer",
  game: "Demo",
  synced: null,
  hidden: null,
  hiddenReason: "Teams are locked for the Invitational.",
  party: [
    { name: "Gardevoir", species: "Gardevoir", level: 47, shiny: true, kos: 9, item: "Choice Specs", hp: 131, most: 146, status: "", types: ["PSYCHIC", "FAIRY"], art: null, item_art: null },
    { name: "Chompy", species: "Garchomp", level: 48, shiny: false, kos: 12, item: "Life Orb", hp: 61, most: 170, status: "", types: ["DRAGON", "GROUND"], art: null, item_art: null },
    { name: "Rotom", species: "Rotom (Wash)", level: 46, shiny: false, kos: 4, item: "Leftovers", hp: 110, most: 118, status: "PARALYSIS", types: ["ELECTRIC", "WATER"], art: null, item_art: null },
    { name: "Excadrill", species: "Excadrill", level: 47, shiny: false, kos: 6, item: "Focus Sash", hp: 23, most: 181, status: "", types: ["GROUND", "STEEL"], art: null, item_art: null },
    { name: "Talonflame", species: "Talonflame", level: 45, shiny: false, kos: 3, item: "Sharp Beak", hp: 0, most: 150, status: "", types: ["FIRE", "FLYING"], art: null, item_art: null },
    { name: "Toxapex", species: "Toxapex", level: 46, shiny: false, kos: 1, item: "Black Sludge", hp: 118, most: 118, status: "POISON", types: ["POISON", "WATER"], art: null, item_art: null },
  ],
  badges: { won: [0, 1, 2, 3, 4, 5, 6], total: 18, art: Array(18).fill(null) },
  drafted: [
    ["Ralts family", true], ["Gible family", true], ["Rotom", true], ["Drilbur family", true], ["Fletchling family", true],
    ["Mareanie family", true], ["Mimikyu", true], ["Absol", false], ["Riolu family", true], ["Gastly family", false],
    ["Scyther family", true], ["Dratini family", false], ["Larvesta family", false], ["Honedge family", false],
  ].map(([name, caught]) => ({ name, caught, shiny: false, art: null })),
};
