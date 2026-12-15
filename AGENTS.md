# AGENTS.md

## Project Overview

Classic **Asteroids** arcade clone implemented in pure HTML5 Canvas and vanilla JavaScript. Players pilot a ship in a toroidal 800×600 playfield, destroying splitting asteroids across progressively harder levels with 3 lives and respawn invincibility.

## Tech Stack & Structure

- **Tech stack:** HTML5 Canvas (2D context), vanilla JavaScript (ES6+, `'use strict'`), inline CSS. Zero dependencies, no bundler, no build step.
- **Files:**
  - `index.html` — Entry point hosting the `<canvas id="canvas" width="800" height="600">` and loading `game.js`.
  - `game.js` — All game logic, entities (`Bullet`, `Asteroid`, `Ship`, `Particle`), state management (`playing`, `dead`, `gameover`), input handling, HUD/overlay rendering, and the `requestAnimationFrame` loop.
  - `favicon.svg` — Vector favicon.
  - `README.md` — Project description, controls, and scoring (Spanish).

## Commands

There is no package manager, build, lint, or test setup.

- **Run locally:** Open `index.html` directly in a browser, or serve statically with:
  ```bash
  npx serve .
  ```
  Then open `http://localhost:3000`.

## Conventions & Constraints

- **No bundler / ES modules:** `game.js` is loaded via a plain `<script src="game.js"></script>` tag; keep browser compatibility with direct `file://` opening unless the project is explicitly migrated to modules or a bundler.
- **Game loop & physics:** Fixed canvas dimensions (`W = 800`, `H = 600`) with delta-time `dt` clamped to `0.05`s. Positions wrap toroidally via `wrap(v, max)`.
- **Entity lifecycle:** Entities use a `.dead` flag and are filtered out during `update(dt)`.
- **UI language:** On-screen HUD/overlay copy (`NIVEL`, `PUNTAJE`, `ESPACIO PARA REINICIAR`) and `index.html` (`lang="es"`) are in Spanish.
- **Controls:** Arrow keys (`ArrowLeft`, `ArrowRight`, `ArrowUp`) and `Space` (preventDefault is applied to arrow keys and Space).
- **Note on README:** `README.md` mentions power-ups and a shooting star asteroid type, which are not currently implemented in `game.js`.

## Maintenance

Keep this `AGENTS.md` updated concisely whenever changes alter the project's architecture, tech stack, key commands, top-level structure, or conventions. Do not modify it for minor edits or bugfixes.
