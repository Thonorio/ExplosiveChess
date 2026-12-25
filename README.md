# Volatile Chess

![License: CC BY-NC 4.0](https://img.shields.io/badge/License-CC_BY--NC_4.0-C8A258.svg)

A fast-paced 3D tactical chess roguelike set on an 8×8 dark basalt and antique-bronze monolith. Every capture detonates a **3×3 molten blast**, chaining through **Volatile Cores** to wipe the board in cascading explosions.

> **Project Note:** This repository was created as an exploratory prototype to evaluate and benchmark AI-assisted software development workflows, covering iterative game design, deterministic simulation logic, automated testing, and 3D web rendering.

## Screenshots

### Front Page & Mode Select
![Volatile Chess Front Page](docs/screenshots/title-screen.png)

### Active Gameplay — Floor 04 (The Crucible)
![Volatile Chess Gameplay Arena](docs/screenshots/gameplay-arena.png)

### First-Match Rules Briefing
![Volatile Chess How to Play Briefing](docs/screenshots/how-to-play.png)

### Stage Select (15 Curated Stages + Endless Abyss)
![Volatile Chess Stage Select](docs/screenshots/stage-select.png)

## Features & Core Rules

- **3×3 Capture Detonations** — Pieces move and capture like classic chess. Every capture triggers a 3×3 blast footprint around the target square.
- **Volatile Core Chains** — Blasts hitting glowing bronze Cores trigger staggered secondary detonations for multi-kill board wipes. Hover any capture to preview the full chain before committing.
- **Royal Decree & Shields** — Your King never takes damage from any player-initiated explosion or chain. Shields and armor only protect against adjacent explosions (and immune attacker self-blasts); any direct capture strips all shields and armor instantly.
- **Two Detonation Rule Modes** — Switch between **Kamikaze Classic** (attacking pieces sacrifice themselves on capture) and **Blast-Proof Squad** (your capturing pieces survive their own blasts while enemies still detonate).
- **15 Curated Stages + Endless Abyss** — Play through Floors 1–15 with 3-card upgrade drafts after every clear, jump straight to any specific stage, or enter **Endless Abyss (Floor 16+)**.
- **Reserve Dock** — Press `1–3` to deploy reserve pieces adjacent to your King.
- **First-Match Briefing** — Automatically displays a concise **How to Play** overlay on a player's first match (re-openable anytime from the Front Page or Pause Menu).
- **Deterministic Engine & Tests** — Pure TypeScript rules engine covered by unit tests under `src/engine/__tests__/engine.test.ts`.

## Controls

| Input | Action |
| --- | --- |
| Click Piece / Tile | Select piece, move, or capture |
| Hover Capture Target | Preview 3×3 blast & Volatile Core chain |
| `1` / `2` / `3` | Select Reserve piece or pick Draft upgrade |
| `R` | Instant restart |
| `P` / `Esc` | Pause / close active modal |
| `M` | Toggle synthesized audio |
| `Enter` / `Space` | Start run from Title / dismiss Rules briefing |

## Local Development

```bash
npm install
npm run dev      # Start dev server on http://localhost:3000
npm test         # Run pure engine unit tests
npm run lint     # Type-check with TypeScript
npm run build    # Build production bundle
```

## Run with Docker

Spin up the compiled production `dist/` bundle in any environment using the multi-stage `Dockerfile` (Node 22 build → lightweight Nginx):

```bash
# Using Docker Compose (serves on http://localhost:3000)
docker compose up --build

# Or use a custom port
PORT=8080 docker compose up --build

# Or with plain Docker CLI
docker build -t volatile-chess .
docker run --rm -p 3000:80 volatile-chess
```

## Desktop App (Windows `.exe`, macOS `.dmg`, Linux `.AppImage`)

Volatile Chess includes a secure Electron wrapper (`electron/main.cjs`) and `electron-builder` configuration so it can run as a standalone offline desktop app (with persistent local high scores and zero open ports).

- **Pre-packaged Bundle:** Download and extract `dist-package/volatile-chess-v0.0.0.zip`, then double-click `play-windows.bat` (Windows) or run `./play.sh` (macOS/Linux).
- **Automated GitHub Releases:** Open the **Actions → Build Desktop App** workflow to trigger a build anytime, or push a version tag (`git tag v1.0.0 && git push --tags`) to automatically compile and attach a **Windows portable `.exe`**, **Windows installer `.exe`**, **macOS `.dmg`**, and **Linux `.AppImage`** to a GitHub Release.
- **Build a portable Windows `.exe` locally:**

```bash
npm run desktop:win
# Output appears in release/Volatile Chess-0.0.0-portable.exe
```

## License

This project is licensed under the **[Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)](./LICENSE)** license.

- **Free / Non-Commercial Use:** You may clone, share, modify, and build upon this project for non-commercial purposes as long as you give appropriate attribution, link to the license, and indicate if changes were made.
- **Commercial / Paid Use:** Selling, monetizing, or distributing paid versions or clones requires separate written permission from the copyright holder (with attribution as agreed).
