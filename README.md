# Ember Clash: Harbour Duel

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Depars7/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Depars7/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the make.fun bounty "Make the best two-player fighting game". BRAM the Ember Brawler vs SERA the Frost Duelist, duelling on a lantern pier at dusk over the harbour. Best of 3 rounds, 60-second timer.

## How it plays

- **Two fighters, one keyboard, one screen.** P1: `A`/`D` move, `W` jump, `S` block, `F` light, `G` heavy, `H` special (Ember Wave projectile), `J` uppercut (Ember Uppercut launcher). P2: arrow keys move/jump/block, `,` light, `.` heavy, `/` special (Frost Shard projectile), `M` dash (Frost Step). Click or `Enter` to start, `R` for a rematch, `N` to mute.
- **Four moves each, with distinct reach and recovery — and the two fighters do not mirror each other:** a fast short light punch (6 dmg), a slow long heavy strike (12 dmg), and a lunging special that launches a travelling wave (14 dmg, blockable, cooldown). On top of that, each fighter has a signature move no other fighter has: **Bram's Ember Uppercut** (10 dmg, launches the enemy into the air for a juggle, long recovery if it whiffs) and **Sera's Frost Step** (a fast dash that passes through the opponent and cannot be hit while dashing — a cross-up, not an attack).
- **Feel:** hit-stop freezes the fight for a few frames on every landed blow, trauma-based screen shake, hit sparks at the contact point, damage numbers, knockback, and a trailing white damage bar on each health bar.
- **Inputs that come out when you mean them:** discrete presses are buffered for 0.15 s, so an attack pressed during recovery still fires.
- **A block that reads:** holding block shows a bright shield arc; blocked hits chip 1 damage and show a `BLOCK` popup instead of a health chunk.
- **A round that ends with a winner:** KO slow-motion, a big `K.O.` banner, the loser flat on the pier, round pips, and a match winner screen.
- **Sound:** every effect is synthesized in code with WebAudio (thuds, block clinks, KO boom, a moody bass loop) — no audio files, no network.

## Run it

```sh
python3 -m http.server --directory game
# open http://localhost:8000
```

Or hand it in the way the bounty expects:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/index.html` — the page (1280×720 canvas, classic scripts, no modules, no network)
- `game/src/config.js` — every tunable number: move data, fighters, controls, stage palette
- `game/src/input.js` — named actions over raw keys + the 0.15 s press buffer
- `game/src/audio.js` — WebAudio synth SFX + bass loop (music ducks under the KO boom)
- `game/src/fighter.js` — one fighter's state machine (idle/walk/jump/block/attack/hitstun/ko)
- `game/src/combat.js` — hit resolution, projectiles, hit-stop, sparks, damage numbers
- `game/src/stage.js` — the Dusk Harbour lantern pier, drawn in code
- `game/src/render.js` — the fighters, HUD (health bars, timer, round pips), banners
- `game/src/main.js` — game loop, match flow, `?shot=` staging for screenshots, `?autoplay=1` bot
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output`, writes `dossier.json`
- `screenshots/` — four real renders of the game: mid-fight (cover), special, block, KO

---

<sub>Entered on [make.fun](https://make.fun/?ref=msejxs9e&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
