# Starlight Drift III — The Ember Wake

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/sina22331/starlight-drift-v3/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/sina22331/starlight-drift-v3/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A warm, unhurried space exploration game for the [make.fun best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200). Fly the survey cutter *Cinderwing* through the Ember Wake — nine hand-painted worlds in three rings around the bloated orange giant Kestrel: the lava beds of Ashfall, the still glass of Mirrorsea, the drifting Rookery Reef, the humming Hollow Spire, the frost flowers of Frostbloom, the blinking Mute Relay, bright Solace, warm-hearted Emberheart, and the great banded, ringed giant Vermilion.

Scan them, mine their reefs, catch stardust in the comet tails, and scoop fuel from Kestrel's corona — slowly, while the heat climbs. Take expedition contracts from the Ember Anchorage board, and spend what you earn on a better engine, a bigger tank, a deeper scanner, a tougher scoop array. Chart all twelve sites and deep space opens: new signals keep answering, further and further out, each one lighting the next, until the Ember Choir itself sings.

There is no game over here. Fuel is a decision, not a punishment: run dry and the tug tows you home, gently. Overheat in the corona and Kestrel just throws you clear.

## Run it

Serve `game/` with any static server and open it in a desktop browser:

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

No build step, no network requests: every script is a file under `game/` and the music is synthesized live with WebAudio.

## Play

- **W / ↑** — thrust (burns fuel; coasting is free, so every burn is a choice)
- **A / D** — steer, **S** — brake
- **E** — scan the nearest site in range; scan again at a reef to mine ore
- **Click a world** (on the map or in the star-chart list) — set a navigation beacon
- **F** — dock at Ember Anchorage to refuel, sell ore and stardust, buy upgrades
- **Fly into Kestrel's corona** — scoop fuel while the heat gauge climbs; vent before it blows
- **Fly through a comet tail** — gather stardust, worth 5 CR a mote
- **ENTER** — enter deep space once the chart is complete
- **M** — toggle the ambient music

The star chart (top left) lists every site and its distance — click one to set a beacon. The discovery log (bottom left) records everything you find. Contracts (bottom right) pay credits for focused flying: chart a ring, recover relics, follow the three wake anomalies, haul stardust.

## What is original

Everything here is original: the Ember Wake and its nine named worlds, the star Kestrel, the cutter Cinderwing, Ember Anchorage, the comet belt and the wake anomalies, the contract board, and the music — a slow synthesized pad in D minor with sparse pentatonic plucks, written for this game. All art is procedural canvas painting; there are no borrowed images, sounds or names.

## Layout

- `game/index.html` — the page, HUD panels and styles
- `game/src/main.js` — bootstrap, game state and the game loop
- `game/src/world.js` — the Ember Wake: star, sites, anomalies, comets, nebulae, deep-space signals
- `game/src/ship.js` — cutter physics, fuel, the solar scoop and its heat, the rescue tow
- `game/src/scan.js` — scanning, discoveries and reef mining
- `game/src/contracts.js` — the expedition contract board
- `game/src/render.js` — all canvas painting: sky, star, worlds, station, ship, effects
- `game/src/audio.js` — synthesized ambient music and chimes (WebAudio, no files)
- `game/src/ui.js` — HUD, discovery log, contracts, dock panel, banners
- `game/src/input.js` — keyboard and mouse input
- `game/src/shots.js` — deterministic `?shot=` scenes used for the screenshots
- `game/src/rng.js` — seeded random numbers
- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game in a browser

## License

MIT — see [LICENSE](LICENSE).
