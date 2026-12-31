# Hammer & House — Pebble Ice Curling

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![make.fun rank](https://make.fun/badge/best-curling-game-20261228-2125/pumagin/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![make.fun reward](https://make.fun/badge/best-curling-game-20261228-2125/pumagin/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

A complete curling match in the browser, seen from above the sheet: pebble
ice, the house with its blue, white and red rings, granite stones with red
and yellow handles, brush trails behind the sweepers, and a scoreboard that
shows the end, the hammer and the score at a glance. You throw red against
the opposing skip's yellow over 2, 4 or 8 ends, at club, provincial or world
difficulty.

## How it plays

- **Real ends.** Eight stones a side, alternating deliveries. The team
  without the hammer throws first; the hammer throws last. Only the team
  with the stone nearest the button scores — one point per stone lying
  closer than the opponent's best. Score and you give up the hammer; blank
  the end and the hammer stays.
- **Curl and weight.** A stone bends sideways as it slows, more the slower
  it gets, so you aim off the broom and let the handle bring it back. Called
  shots (guard, draw, button, hit, peel) set the weight; arrow keys fine-tune
  line and release speed. A dotted preview shows the unswept line and where
  the stone comes to rest (P toggles it).
- **Sweeping matters.** Hold Space or S, or scrub the mouse, while your
  stone slides: the brushes cut friction and straighten the curl, carrying
  the stone farther on the line you called. The skip's sweepers work hers
  the same way.
- **Rules that bite.** Free guards are protected for the first five stones —
  knock one out and it is restored while your stone is pulled. A delivery
  that stops short of the hog line without touching a stone is removed, and
  stones past the back line or off the side are out.
- **An opponent who reads the house.** The skip tries draws, guards and
  takeouts through the same physics you play on, then throws the line that
  leaves her counting — with honest error that shrinks as difficulty rises.
- **Sound from the ice.** Granite rumble, the click of a hit, brush strokes
  and a scoring chime, all synthesized with WebAudio. M mutes.

## Controls

| Input | Action |
|---|---|
| Mouse | Set the line (aim at the broom) |
| 1–5 | Called shots: guard / draw / button / hit / peel |
| ↑ / ↓ | Fine-tune weight |
| ← / → | Fine-tune line |
| A / D | Left / right handle (curl direction) |
| Space or click | Deliver the stone |
| Hold Space / S, or scrub mouse | Sweep |
| P | Toggle the preview line |
| H | Rulebook |
| R | Restart the end |
| M | Mute |

Demo positions for screenshots and the curious: `?scene=cover`, `?scene=aim`,
`?scene=sweep`, `?scene=score`.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Or serve `game/` with any static file server and open `index.html`. The game
is plain HTML, CSS and ES modules on a 2D canvas — no build step, no network,
no libraries.

Hand-in build (copies `game/` and `screenshots/` out and writes the dossier):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html`, `game/style.css` — page shell
- `game/src/physics.js` — sheet geometry, friction, curl, collisions, shot simulation
- `game/src/scoring.js` — counting an end, hammer rotation, shot narration
- `game/src/ai-opponent.js` — the opposing skip's shot selection and sweeping
- `game/src/input-aim.js` — line, weight, handle and the aim preview
- `game/src/render-sheet.js` — ice, house, stones, brush trails, sweepers
- `game/src/render-hud.js` — scoreboard, shot controls, menu/help/end panels
- `game/src/audio.js` — synthesized rink sounds
- `game/src/demo-scenes.js` — staged demo positions (`?scene=…`)
- `game/src/main.js` — match flow, input, render loop
- `main.ts` — hand-in program; `vendor/makefun-game.ts` — kit dossier library
- `screenshots/` — real renders of the game

MIT licensed; see `LICENSE`.
