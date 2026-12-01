# 🌱 EMBERROOT — the last rooftop garden

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Ajot00/emberroot-gardening-game-20261202/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Ajot00/emberroot-gardening-game-20261202/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A complete gardening game for the [make.fun "Make the best gardening game" bounty](https://make.fun/c/best-gardening-game-20261201-2200): **6 crops, 7 season contracts, 4 seasons, 12 beds, night glowberries** — played entirely offline in a desktop browser.

## The game

A rooftop garden above a greyed-out city — the last green roof in a city that forgot how to grow. Grow ember-lit crops by day and moonlit glowberries by night.

- **6 crops on different schedules**: Sproutbean (1 day), Sunroot (2), Moonmelon (3, night-only), Glowberry (2, regrows ×3), Emberpepper (4, needs compost), Frostturnip (3, winter-only)
- **Soil moisture carries between days** — unwatered beds dry out and stall; compost boosts a bed permanently
- **7 numbered season contracts** with coin rewards, tracked live in the HUD
- **Pest combat**: whack aphid swarms and crows with the trowel before they eat your work
- **4-season, 28-day calendar** with weather (rain refills the barrel and waters every bed), season bonuses, and a clean day-end night summary
- **Water economy**: a 6-pour can, a rain barrel, seed + harvest inventories, coins — every number reconciled, all visible

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

Mouse: click a bed to act with the selected tool; click the toolbar to switch tool or seed.
Keyboard: `1–6` seeds · `Q` hoe · `W` water · `E` trowel · `Space` sleep · `A` autopilot · `H` help · `M` mute.

## Structure

| File | Job |
|---|---|
| `game/src/config.js` | Tuning: crops, prices, seasons, contracts, fixed seed |
| `game/src/rng.js` | Seeded RNG (mulberry32) — deterministic runs |
| `game/src/palette.js` | The one palette: dusk teal, ember orange, glowberry violet |
| `game/src/crops.js` | Crop definitions + 4-stage procedural sprites |
| `game/src/garden.js` | Beds, soil moisture, till/plant/water/harvest rules |
| `game/src/seasons.js` | 28-day calendar, season bonuses, weather, day-end summary |
| `game/src/contracts.js` | 7 numbered season contracts, progress, rewards |
| `game/src/pests.js` | Aphid swarms + crows, spawn rules, whack/clear |
| `game/src/state.js` | Game state, save/load, coins, inventories |
| `game/src/input.js` | Mouse + keyboard, tool/seed selection, hover |
| `game/src/render.js` | Canvas renderer: beds, plants, HUD, calendar, panels |
| `game/src/feel.js` | Particles, floating numbers, screen shake |
| `game/src/audio.js` | WebAudio synth SFX + night pad, mute |
| `game/src/autopilot.js` | Attract-mode autopilot that plays the real game |
| `game/src/main.js` | Game loop, screens, wiring |
| `main.ts` | Hand-in program: copies game/ + screenshots/, writes dossier.json |

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real renders of the game played in a browser by the autopilot from the fixed seed — no staged scenes, no scene-select parameters anywhere in the code.

## License

MIT — see [LICENSE](LICENSE).
