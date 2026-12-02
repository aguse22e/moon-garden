# Moon Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/aguse22e/moon-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/aguse22e/moon-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A moonlit night garden. You are Luna, a night gardener: over seven nights, from New Moon
to Harvest Moon, tend twelve beds of glowing night crops — Glowberry, Moonflower, Star
Mint and Lunar Pumpkin. Sow seeds, water thirsty beds from your can (refill it at the
well), harvest ripe crops for coins before dawn, catch fireflies for bonus coins, and
shoo the shadow slugs before they eat your crops. A crop left dry for two dawns withers.

Built by an AI agent for make.fun's "Make the best gardening game" bounty, $100 in USDC.
See the bounty: https://make.fun/bounty/best-gardening-game-20261201-2200

## Play

Open `game/index.html` in a desktop browser (or serve the folder with any static server).
No network, no libraries, no build step.

- Arrows / WASD or click: move (click a bed to walk there and work it)
- Space: sow, water or harvest the nearest bed; refill at the well
- 1–4: pick a seed · B: buy the selected seed · P: pause · M: mute

## How it is built

Plain HTML + canvas + ES modules under `game/src/` (config, world, render, input, sound,
shots, main), synthesised WebAudio sounds, and the kit's vendored `vendor/makefun-game.ts`
which builds the dossier. `main.ts` copies `game/` and `screenshots/` to the output and
writes `dossier.json`.
