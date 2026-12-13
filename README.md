# velmora-tideledger

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/szh1113/velmora-tideledger/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/szh1113/velmora-tideledger/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Velmora Tideledger** is a complete original fishing game on an invented lake. You are the guild's ledger-keeper with a rod: cast from the dock at three spots — Reedmere Shallows, Glassfen Mirror and Nacre Reach — strike when the bobber splashes, then fight the fish on a tension line where holding reels it in and easing off survives its surges. Twelve invented species (Tivlet, Pelune, Kethra, the gilded Vaskor…) bite differently by spot, weather and hour; golden dawn and dusk bring the rare ones up. Landed fish fill your creel, the tackle shop turns them into coins and better rod, bait and line, the Tideledger logs every catch with the day's total value, and a daily guild contract pays a bonus before the light goes at 21:00. Every name, fish, sound and pixel is generated in code: no network, no libraries, no build step — vanilla JavaScript modules, a hand-drawn canvas lake and a WebAudio synth.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No network, no downloads, no build step. Or open `game/index.html` directly from the files. Add `?seed=7` for a different lake.

- **Hold SPACE or the mouse, release** — charge and cast (far casts reach deeper water)
- **Click / SPACE on the !** — strike and hook the fish
- **Hold** — reel in · **Release** — ease the tension; keep it in the green perfect band, never past SNAP
- **1–3** — change spot · **B** — tackle shop · **L** — catch log & species dex · **H** — help · **M** — mute

## Layout

- `game/` — the game itself: `index.html` and `style.css`, plus `src/` modules with one clear job each (`data` species/spots/upgrades/contracts, `rng` seeded randomness, `engine` cast/fight/economy rules, `art` the code-drawn lake and fish, `sound` WebAudio synth, `main` boot, input, HUD, overlays and screenshot presets)
- `main.ts` — the entry program (Node 22): hands `game/` and `screenshots/` in as `/output/dossier.json`
- `screenshots/` — four real renders of the game: a leaping Aunth on the line, a cast waiting on Glassfen, the tackle shop, and the catch log
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=0pgvyg2y&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
