# VOLATILE CHESS — Complete Engineering & Design Specification

## 1. Project Overview
**Volatile Chess** is a fast-paced, turn-based 3D browser roguelike played on a standard **8×8 chessboard**. Pieces follow classic chess movement, but **every capture triggers a 3×3 detonation** centered on the target square, destroying all pieces (enemy and friendly) inside the blast radius.

### Core Design Pillars
1. **Seconds-Long Blitz Loop:** No slow 16-vs-16 openings. Each floor drops a compact Player Strike Squad into a tight tactical skirmish designed to be cleared in 2–6 moves (5–20 seconds).
2. **Chain Reactions:** Boards contain **Volatile Core** tiles. When a blast hits a Volatile Core, it triggers a secondary 3×3 detonation after a 120ms stagger, enabling 1-move board wipes.
3. **Zero-Friction Restart (`< 300ms`):** Death is instant and painless. Pressing `R` or `Space` immediately resets to Floor 1 with zero loading screens or fade-outs.
4. **Pure Engine Separation:** All game logic lives in a pure, deterministic TypeScript module (`/src/engine`) with zero Three.js or React imports, verified by a full unit-test suite.

---

## 2. Core Data Models (`src/engine/types.ts`)
- `Team`: `'player' | 'enemy'`
- `PieceType`: `'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn'`
- `TileHazard`: `'none' | 'volatile_core' | 'crater'`
- `GamePhase`: `'title' | 'playing' | 'animating' | 'draft' | 'paused' | 'gameover'`
- `BlastRuleMode`: `'kamikaze' | 'blast_proof_attacker'`

---

## 3. Core Rules & Modifiers
- Standard 8×8 chess movement (Player pawns move `+y`, Enemy pawns move `-y`; King cannot initiate capture in `kamikaze` mode unless shielded by Aegis King).
- Captures trigger a 3×3 detonation (or 5×5 cross with `overcharge`) and recursively chain through `volatile_core` tiles at 120ms staggers.
- 10 Roguelike Modifiers: `add_knight`, `add_rook`, `add_bishop`, `overcharge`, `shrapnel`, `blast_proof_king`, `blast_proof_knights`, `extra_cores`, `recycler`, `kamikaze_pawn`.
- Procedural floor generation scaling from Floor 1 to Floor 15+ with guaranteed turn-1 King safety.

---

## 4. 3D Basalt & Brass Monolith, Juice & Web Audio
- Fixed elevated camera with subtle mouse parallax, deep indigo-charcoal void (`#11161F`), basalt & brushed brass board monolith, procedural composite chess pieces, hover 3×3 + chain previews, 50ms hit-stop, damped camera shake, molten crater depressions, rising ember particles, `CHAIN ×N` floating callouts, and procedural Web Audio SFX.
