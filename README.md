# TIDAL WING — scoop the lake, drown the fireline, land home

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/sepurane-dev/tidal-wing-flight-game/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/sepurane-dev/tidal-wing-flight-game/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

You fly **Rescue 09**, a huge yellow twin-prop water bomber over a green
pine valley that is on fire. The loop reads from the first frame: **skim a
lake low through the white ring and the tank fills in a sheet of spray;
climb to the wildfire, lead it — dropped water keeps your airspeed — and
press SPACE to lay a curtain on the flames.** A fast, high drop overshoots.
A low pass through the smoke cooks the hull. Miss the lake or the fire and
you circle back while fuel burns. When the last fire is out, bring her home:
slow, low and centred on strip 09, or go around.

## Sectors (21 wildfires in all)

1. **Pine Creek** — 5 fires, calm air, learn the scoop.
2. **Ember Ridge** — 7 fires, crosswind gusts shove the bomber sideways.
3. **Sunset Canyon** — 9 fires at last light, strongest gusts.

Every sector grades S/A/B/C/D from score, hull and fuel left; best scores
persist. Direct hits build a combo multiplier up to ×9. Fuel, tank and hull
are live decisions: boost to reach a spreading fire and the fuel gauge
punishes you; brake for a precise drop and the heat punishes you instead.

## Controls

- Arrow keys / A, D — steer (the bomber banks, props blurring)
- W, S or Arrow Up / Down — climb and dive
- Mouse — steer toward the pointer; click drops the water
- SPACE — drop the tank (it keeps your forward speed: lead the fire)
- SHIFT — boost · B — brake for the drop or the landing
- 1, 2, 3 — pick sector · ENTER — take off · R — restart · ESC — sectors
- P — pause · M — mute

## HUD

Objective banner naming the next lake, fire or runway with its distance,
compass tape, altitude (ft), airspeed (kt) and heading gauges, fuel / tank /
hull bars, score, combo, fires-out counter and route progress dots — lit
instrument pills over the chase view, aircraft always in frame.

Sound is a procedural WebAudio twin-prop hum that follows airspeed, with
scoop spray, drop splash and a success chime, starting on first input.
No build step, no network, no external assets or fonts: one canvas,
hand-drawn vector art, source split by job (`world`, `render`, `hud`,
`audio`, `main`).

## Run it

```sh
node serve.ts 8080     # then open http://127.0.0.1:8080
```

Any static file server pointed at `game/` works the same way.
Deterministic screenshot states: `?shot=cover&seed=7`, `?shot=scoop&seed=7`,
`?shot=runway&seed=7`, `?shot=menu&seed=7`. The page exposes
`window.render_game_to_text()` and `window.advanceTime(ms)` for checks.
`main.ts` copies `game/` + `screenshots/` to the output folder and writes
`dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
