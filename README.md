# golden-hour-derby

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/GlaryMa/golden-hour-derby/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/GlaryMa/golden-hour-derby/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**GOLDEN HOUR DERBY** — a 3v3 street soccer match at dusk, on one
screen. You are RED. Chase the ball, shoot at the blue goal, and win
the derby before the 90-second clock runs out — first to 3 goals ends
it early.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8095 — or open `game/index.html` directly in a desktop browser. No build step, no network requests, no accounts. Sound is synthesised live with WebAudio (M mutes).

## How to play

| Input | Action |
|---|---|
| **WASD / Arrow keys** | Move your nearest player (marked with a gold arrow) |
| **Space** | Shoot at the blue goal |
| **Mouse click** | Kick the ball toward that spot |
| **Enter** | Start / play again |
| **P** | Pause · **M** | Mute |

- **The match** — 90 seconds on the clock, first to 3 goals wins outright, otherwise the best score at full time takes it. After every goal the teams reset to the centre spot.
- **Your team** — you control the red outfield player nearest the ball (the gold arrow follows the switch); the keeper minds the goal on his own. Blue is fully computer-controlled: their nearest man hunts the ball and shoots when he gets close.
- **The ball** — real physics: it rolls, slows, bounces off the walls, and only counts when it crosses the line inside a goal mouth. Aim for the far corner — the keeper tracks the ball.
- **Full time** — the results screen shows the final score, the match time, and how many shots each side had.

## What's inside

- `game/index.html` + `game/style.css` — the page and its frame.
- `game/src/config.js` — every tuning number (pitch, goals, speeds, match length).
- `game/src/game.js` — the state machine: phases, ball physics, the blue AI, keepers, goals and kickoffs.
- `game/src/render.js` — the sunset pitch (striped grass, goals with nets, players, scoreboard), title / goal / full-time screens. Pure canvas vector art, no image files.
- `game/src/audio.js` — synthesised sound effects (kick thump, bounce, goal whistle, full-time whistle), no audio files.
- `game/src/input.js` — keyboard + mouse input (edge-triggered, so a tap fires once).
- `game/src/shots.js` — deterministic staged screenshots: the game plays itself through the real step function and freezes at the shot frame.
- `screenshots/` — four real frames from the running game: the cover (mid-match, score on the board, clock running), title, goal, full time.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
