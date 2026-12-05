# AGENTS.md

Vanilla HTML5 Canvas Asteroids clone. No frameworks, no bundler, no dependencies, no tests, no lint config — nothing to install or build.

## Running

- Open `index.html` directly in a browser, or serve with `npx serve .` (then http://localhost:3000).
- There is no build step: edits to `game.js` take effect on browser refresh.

## Gotchas

- **All game code lives in `game.js`** (~420 lines, single file, loaded by `index.html` via `<script src>` with no modules). Don't split into modules unless asked.
- **Canvas size is duplicated**: `W`/`H` constants in `game.js` must match `width`/`height` on the `<canvas id="canvas">` element in `index.html` (currently 800×600). Change both together.
- **Language is Spanish**: README, code comments, HUD strings (`NIVEL`, `PUNTAJE`), and `index.html`'s `lang="es"`. Keep new comments and UI strings in Spanish.
- `'use strict'` at the top of `game.js`; globals (`ctx`, game state variables) are file-level and mutated in place.
- Input uses `e.code` (`'Space'`, `'ArrowUp'`, ...), with a `justPressed` map for edge-triggered keys — use `pressed()` for one-shot actions, `keys[]` for held keys.
