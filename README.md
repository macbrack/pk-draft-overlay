# Draft overlay for OBS

Stream widgets for leagues run with the Pokemon Drafter Discord bot and the
[Pokemon Draft Connector](https://github.com/macbrack/pk-draft-connector): your party, your badges and the families you
drafted, live from your game, and the draft itself as it goes, as OBS Browser Sources.

**Setup, every option and live demos: https://macbrack.github.io/pk-draft-overlay/**

## In short

1. Run `/streamoverlay` in your draft's Discord. The bot answers only you, with a link per widget.
2. In OBS, add a **Browser** source per widget and paste its link as the URL.
3. Play. The widgets follow your game within about half a minute of each change on the overworld.

HP and status need connector 1.30 or later; with an older one the party shows without HP bars.

| Widget | Shows |
|---|---|
| `party.html` | Your party: nickname, level, HP, status, held item, knockouts; shiny marked. Hidden while a tournament you're in keeps teams hidden. |
| `badges.html` | Every badge of the game, the ones you've won in colour. |
| `drafted.html` | The families you drafted, in your `/boxstyle` sort, marked once your game holds one. |
| `box.html` | One of your PC boxes as your game last synced it: the one you turn to with **Box on stream** under `/streamoverlay` (it follows within seconds), or each box in turn. Needs connector 1.31 for your boxes' names and slots; with an older one your Pokemon are laid out thirty to a box. |
| `draft.html` | The draft live, so you needn't share your Discord: by default filling the stream with whose turn it is and their timer large, the families up for grabs, every trainer's picks in the area and a webcam spot; as a panel or ticker, whose turn it is with their timer, who's next, the latest pick, a log of the newest picks, passes, wildcards and trades, and the area's families as the board lists them. |

What they show and their look are set in the bot with **Overlay options** under `/streamoverlay`: the look (your
`/boxstyle` looks by default, the draft's colours, or the overlay's own), a panel or see-through, and a show or hide
for each part (ace, shinies, knockouts, levels, HP, status, items, counts...). The bot sends them in the feed's `show`,
so a change reaches links already in OBS. A `theme` in the link wins over the look.

Options go after a `?` before the link's `#`: `party.html?theme=light&layout=row#k=...`. `theme` (`dark`, `light`,
`bare`), `layout=row`/`column`/`stage`, `slot`, `from`/`to`, `cols`, `rows`, `scale`, `hide`, `log`. The guide page lists them all. Try any widget
with `#demo` in place of the bot's part.

## Privacy

The link's key sits after the `#`, which a browser never sends to GitHub: only the draft bot sees it. It opens nothing
but what the widgets show, and **New links** under `/streamoverlay` replaces it at once. The pages hold no game art:
the bot serves the pictures from the game's own files. The `#demo` feed links sample sprites from PokeAPI's public
sprite repository instead.

Inter is used under the SIL Open Font License (`assets/OFL-Inter.txt`).
