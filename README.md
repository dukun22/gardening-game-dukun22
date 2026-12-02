[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/dukun22/gardening-game-dukun22/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/dukun22/gardening-game-dukun22/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Kebun Warisan — 4 seasons, 12 Indonesian crops, bees & pests, Pasar Pagi orders

A Javanese heritage garden game for the [make.fun gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200). Tend twelve beds through four planting seasons — Hujan, Kemarau, Pancaroba, Panen Raya — planting twelve Indonesian crops (padi, cabai, tomat, kangkung, bayam, jagung, singkong, kunyit, jahe, melati, anggrek, durian), watering with the ember, chasing off ulat and wereng, letting bees hurry the growth along, and delivering orders to Pasar Pagi before the day ends.

## How to play

Open `game/index.html` in a desktop browser (no network, no build step) or serve `game/` with any static server.

- **Click a bed** to select it, then **[1] Tanam** to plant the selected seed, **[2] Siram** to water it, **[3] Panen** to harvest when ripe.
- **Click a seed** on the left shelf to choose what to plant. Crops in season grow twice as fast — the shelf marks them.
- **Click a pest** (ulat, wereng) to shoo it before it eats the crop.
- **Click a Pasar Pagi order** on the right to deliver it from your harvest.
- Rain waters free in the Hujan season; soil dries fast in Kemarau; pests swarm in Pancaroba; harvests pay double in Panen Raya.
- **[R]** restart, **[M]** mute. Harvest chains build a combo up to x5.

## Layout

- `main.ts` — entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts` (Node 22, stdlib only).
- `game/index.html` — the page; `game/src/` holds one job per file: `config.js` (seasons, crops, tuning), `state.js` (beds, orders, bees, pests, scoring), `render.js` (all canvas drawing), `input.js` (mouse + keyboard), `audio.js` (synthesised gamelan plucks and birdsong, no audio files), `main.js` (loop and wiring).
- `screenshots/` — three real renders of the game in Chromium.

All art is drawn in code, all music is synthesised in code, all names are original. Nothing is copied from any commercial game.

## Screenshots

- `1-garden.jpg` — mid-season garden: beds at sprout, growing and ripe stages, a pest to shoo, bees at work, full HUD.
- `2-harvest.jpg` — Panen Raya: a garden full of ripe crops, combo x4, orders waiting at Pasar Pagi.
- `3-gameover.jpg` — the final screen: final score, coins, harvests, orders delivered, pests shooed.
