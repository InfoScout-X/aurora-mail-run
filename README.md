[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/InfoScout-X/aurora-mail-run/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/InfoScout-X/aurora-mail-run/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

<sub>Entered on [make.fun](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>

# Aurora Mail Run

An island-post seaplane game in plain canvas JavaScript: chase and cockpit
views over a procedural archipelago at dawn, under aurora-lit night skies and
through grey storm squalls. Thread gold beacon rings on their pylons, drop
mail crates onto waiting barges, ride thermals, fight gusts, manage fuel and
hull — then splash down slow, flat and wings-level between the buoys of the
lagoon strip. Lit airspeed, altimeter and attitude gauges, a compass tape and
an ALT/SPD/HDG strip stay readable the whole sortie.

- Competition: Make the best flight game
- Slug: `best-flight-game-20261220-1200`
- Prize: $100 shared by the top 50
- Deadline: 2026-12-21 20:00 (Beijing time, UTC+8)
- Bounty: https://make.fun/bounty/best-flight-game-20261220-1200

## Play

Open `game/index.html` in desktop Chrome (no network, no build step), or:

```sh
node serve.ts        # then open http://localhost:8080
```

- **Enter** take off · **1/2/3** choose mission (Dawn Archipelago, Aurora
  Night Mail, Storm Courier)
- **← → / A D** bank and turn · **↑ ↓ / W S** pitch · **R / F** throttle
- **Space** drop a mail crate · **Mouse drag** steers
- **C** cockpit/chase camera · **P** pause · **M** sound

Bank to turn, trade speed for height, mind the stall. Centred ring passes
score more; missed beacons and island ridges cost hull. Crates carry forward
as they fall, so release early over a barge. Fuel, hull, beacon and crate
bonuses reward a disciplined sortie; ditching, a hard arrival or overflying
the strip loses the mail.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output directory
and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.

## Layout

- `game/src/config.js` — missions, palettes, tuning
- `game/src/world.js` — procedural islands, beacon rings, barges, thermals
- `game/src/flight.js` — flight model, rings, crate drops, splashdown, self-test
- `game/src/render.js` — pseudo-3D canvas renderer, seaplane, aurora, sea
- `game/src/hud.js` — compass tape, lit gauges, course chart, overlays
- `game/src/input.js`, `game/src/audio.js` — controls, procedural WebAudio
- `game/src/main.js` — game loop and screenshot presets (`?shot=1..4`)

Original code, art and sound; no external assets or libraries.
