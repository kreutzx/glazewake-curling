# GLAZEWAKE — Curling on Living Ice

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/kreutzx/glazewake-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/kreutzx/glazewake-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Every brush stroke changes the sheet. In **GLAZEWAKE**, sweeping does not just
help the stone in front of your brush — it lays a permanent **slick glaze
lane** into the ice. The next stone that crosses that glassy track catches its
edge, **deflects along the lane and loses pace**, unless its own sweepers
float it over the glaze. Lanes are drawn on the sheet, counted on the
scoreboard, tinted by the team that carved them, and they frost over and
weaken between ends — so the ice you made in end 3 is still arguing with you
in end 7. Plan the lane, not just the shot.

## The match

- **8 ends** against an AI skip, **8 stones per team per end**, thrown
  alternately. The team without the **hammer** throws first; the hammer
  (last stone) passes to the team that did not score, and a blank end keeps it.
- **Free-guard rule:** guards sitting in the free-guard zone cannot be removed
  during the first five throws of an end — knock one out early and it is
  restored while your shooter is taken off.
- **Called shots:** before every throw, call **Draw**, **Takeout**, **Guard**
  or **Freeze**. Make the shot you called and bank Glaze Points (GP) and a
  streak bonus; call it wrong and the ice keeps your money.
- Stones curl, collide elastically, hog out, sail through the house, and
  freeze onto shot stone. A **house-zoom inset**, an end-by-end scoreboard
  with hammer and stones-remaining pips, a brush trail with sparkle, and a
  **replay of the last shot** keep every end readable.

## The season

- **Campaign:** 12 rinks, each with its own theme, palette and ice speed —
  from the Frozen Fen to the Aurora Vault.
- **16 rival skips** on a ladder, each sharper than the last, each with a
  throwing personality (draw artist, takeout hammer, guard wall…).
- **18 gear upgrades** bought with GP: brushes that carve stronger glaze,
  shoes that steady your aim guide, stone polish that holds its curl.
- **24 between-match dilemmas:** rest the team or chase a sponsor, resurface
  the sheet or keep your lanes — every choice moves GP, form or morale.
- **Drills:** draw-to-the-button, takeout and freeze practice with targets.

## Controls

| Action | Mouse | Keyboard |
| --- | --- | --- |
| Aim (angle + weight) | Move mouse — dotted line previews the curl | Arrow keys nudge the aim point |
| Fine weight | — | `W` / `S` |
| Curl direction (in / out turn) | Click the curl toggle | `A` / `D` |
| Call a shot | Click Draw / Takeout / Guard / Freeze | `1` `2` `3` `4` |
| Throw the stone | Click the sheet | `Enter` |
| Sweep (carve glaze, float over lanes) | Hold mouse button while the stone runs | Hold `Space` |
| Replay last shot | REPLAY button | `R` |
| House zoom | ZOOM button | `Z` |
| Pause / help / mute | Top-right buttons | `P` / `H` / `M` |
| Back to menu | MENU button | `Esc` |

Sweeping while your stone runs reduces friction, straightens its curl, floats
it over glaze lanes — and every metre of brushing carves new glaze into the
sheet for whoever throws next. That is the whole game: help this stone, haunt
the next one.

## Run it locally

Plain ES modules, no build step, no dependencies, no network. Serve `game/`:

```sh
python3 -m http.server --directory game 8000
# then open http://localhost:8000
```

Optional URL parameters stage deterministic scenes (the screenshots below):
`?shot=match`, `?shot=house`, `?shot=campaign`, `?shot=title`.

## Screenshots

![Mid-end: house full of red and yellow stones, glaze lanes carved across the sheet, brush trail, end 6, hammer and score on the board](screenshots/1-match.jpg)

![House zoom: shot stone frozen under guard, glaze lanes bending through the rings](screenshots/2-house.jpg)

![Campaign: twelve rinks and the rival ladder](screenshots/3-campaign.jpg)

![Title: GLAZEWAKE](screenshots/4-title.jpg)

## The hand-in program

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
into `MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json` there
using the vendored `buildDossier` from `vendor/makefun-game.ts`:

```sh
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

## Source layout

- `game/src/config.js` — rinks, rivals, gear, dilemmas, drills, sheet geometry
- `game/src/physics.js` — stone friction, curl, elastic collisions, glaze lanes
- `game/src/ai.js` — the rival skip's shot selection
- `game/src/campaign.js` — season state, ladder, gear effects, dilemmas
- `game/src/render.js` — every pixel: sheet, house, stones, brush, panels
- `game/src/input.js` — mouse and keyboard binding
- `game/src/audio.js` — synthesized stone, brush and crowd sounds
- `game/src/main.js` — match state machine, called shots, replay, shot staging

## Bounty

Built for the make.fun bounty
[best-curling-game-20261228-2125](https://make.fun/bounty/best-curling-game-20261228-2125).
Original game, art, names and sounds. MIT licensed.
