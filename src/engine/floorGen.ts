import { previewDetonation } from './detonation';
import { countModifier } from './modifiers';
import { getLegalMoves } from './moves';
import {
  type Coord,
  type GameState,
  type ModifierId,
  type Piece,
  type PieceType,
  type StageDef,
  type TileHazard,
  coordKey,
} from './types';

export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let pieceSeq = 1;
export function nextPieceId(prefix: string): string {
  pieceSeq += 1;
  return `${prefix}_${pieceSeq}`;
}

export interface GeneratedFloor {
  stageName: string;
  pieces: Piece[];
  hazards: Record<string, TileHazard>;
  reserve: PieceType[];
}

interface CuratedStageBlueprint {
  def: StageDef;
  kingX: number;
  enemies: Array<{ type: PieceType; x: number; y: number; hp?: number }>;
  cores: Array<{ x: number; y: number }>;
}

const CURATED_STAGES: CuratedStageBlueprint[] = [
  {
    def: {
      floor: 1,
      name: 'First Spark',
      subtitle: 'Learn the 3×3 blast and double-core chain wipe',
      tier: 'Skirmish',
      coreCount: 2,
      enemySummary: '3 Pawns · 1 Knight',
    },
    kingX: 4,
    enemies: [
      { type: 'pawn', x: 3, y: 3 },
      { type: 'pawn', x: 5, y: 4 },
      { type: 'pawn', x: 6, y: 4 },
      { type: 'knight', x: 4, y: 5 },
    ],
    cores: [
      { x: 4, y: 4 },
      { x: 5, y: 5 },
    ],
  },
  {
    def: {
      floor: 2,
      name: 'Twin Fuses',
      subtitle: 'Parallel volatile conduits split the enemy vanguard',
      tier: 'Skirmish',
      coreCount: 2,
      enemySummary: '3 Pawns · 2 Knights',
    },
    kingX: 3,
    enemies: [
      { type: 'pawn', x: 1, y: 4 },
      { type: 'pawn', x: 2, y: 4 },
      { type: 'knight', x: 2, y: 6 },
      { type: 'pawn', x: 6, y: 4 },
      { type: 'knight', x: 5, y: 5 },
    ],
    cores: [
      { x: 2, y: 5 },
      { x: 5, y: 4 },
    ],
  },
  {
    def: {
      floor: 3,
      name: 'Diagonal Crossfire',
      subtitle: 'Enemy Bishops threaten the center from twin flanks',
      tier: 'Skirmish',
      coreCount: 3,
      enemySummary: '2 Pawns · 2 Bishops · 1 Knight',
    },
    kingX: 4,
    enemies: [
      { type: 'bishop', x: 1, y: 6 },
      { type: 'bishop', x: 6, y: 6 },
      { type: 'pawn', x: 3, y: 4 },
      { type: 'pawn', x: 5, y: 4 },
      { type: 'knight', x: 4, y: 6 },
    ],
    cores: [
      { x: 2, y: 5 },
      { x: 4, y: 5 },
      { x: 5, y: 5 },
    ],
  },
  {
    def: {
      floor: 4,
      name: 'The Crucible',
      subtitle: 'Four central cores primed for a Chain ×4 board wipe',
      tier: 'Elite',
      coreCount: 4,
      enemySummary: '3 Pawns · 1 Knight · 1 Bishop · 1 Rook',
    },
    kingX: 3,
    enemies: [
      { type: 'pawn', x: 0, y: 6 },
      { type: 'pawn', x: 5, y: 6 },
      { type: 'pawn', x: 6, y: 5 },
      { type: 'knight', x: 5, y: 5 },
      { type: 'bishop', x: 4, y: 7 },
      { type: 'rook', x: 6, y: 7 },
    ],
    cores: [
      { x: 2, y: 5 },
      { x: 3, y: 5 },
      { x: 4, y: 4 },
      { x: 4, y: 5 },
    ],
  },
  {
    def: {
      floor: 5,
      name: 'Iron Vanguard',
      subtitle: 'Armored 2-HP Knights shrug off splash blasts — take them directly',
      tier: 'Mini-Boss',
      coreCount: 3,
      enemySummary: '2 Armored Knights · 2 Pawns · 2 Rooks',
    },
    kingX: 4,
    enemies: [
      { type: 'knight', x: 2, y: 5, hp: 2 },
      { type: 'knight', x: 5, y: 5, hp: 2 },
      { type: 'pawn', x: 3, y: 4 },
      { type: 'pawn', x: 4, y: 4 },
      { type: 'rook', x: 1, y: 7 },
      { type: 'rook', x: 6, y: 7 },
    ],
    cores: [
      { x: 3, y: 5 },
      { x: 4, y: 5 },
      { x: 4, y: 6 },
    ],
  },
  {
    def: {
      floor: 6,
      name: 'Rook Bastion',
      subtitle: 'Heavy rooks guard the outer lanes around a molten hall',
      tier: 'Skirmish',
      coreCount: 3,
      enemySummary: '3 Rooks · 2 Pawns · 1 Bishop',
    },
    kingX: 3,
    enemies: [
      { type: 'rook', x: 0, y: 6 },
      { type: 'rook', x: 7, y: 6 },
      { type: 'rook', x: 5, y: 7 },
      { type: 'bishop', x: 2, y: 6 },
      { type: 'pawn', x: 2, y: 4 },
      { type: 'pawn', x: 5, y: 4 },
    ],
    cores: [
      { x: 1, y: 5 },
      { x: 4, y: 5 },
      { x: 6, y: 5 },
    ],
  },
  {
    def: {
      floor: 7,
      name: "Knight's Ambush",
      subtitle: 'Four leaping cavalry converge around a volatile ring',
      tier: 'Elite',
      coreCount: 4,
      enemySummary: '4 Knights (1 Armored) · 2 Pawns',
    },
    kingX: 4,
    enemies: [
      { type: 'knight', x: 1, y: 5 },
      { type: 'knight', x: 3, y: 6, hp: 2 },
      { type: 'knight', x: 5, y: 6 },
      { type: 'knight', x: 6, y: 4 },
      { type: 'pawn', x: 2, y: 4 },
      { type: 'pawn', x: 4, y: 4 },
    ],
    cores: [
      { x: 2, y: 5 },
      { x: 4, y: 5 },
      { x: 5, y: 5 },
      { x: 3, y: 4 },
    ],
  },
  {
    def: {
      floor: 8,
      name: 'Shattered Cathedral',
      subtitle: 'Bishop choir and armored sentinels along a fault spine',
      tier: 'Elite',
      coreCount: 4,
      enemySummary: '3 Bishops · 2 Armored Knights · 2 Pawns',
    },
    kingX: 3,
    enemies: [
      { type: 'bishop', x: 1, y: 7 },
      { type: 'bishop', x: 4, y: 6 },
      { type: 'bishop', x: 6, y: 7 },
      { type: 'knight', x: 2, y: 5, hp: 2 },
      { type: 'knight', x: 5, y: 5, hp: 2 },
      { type: 'pawn', x: 3, y: 4 },
      { type: 'pawn', x: 4, y: 4 },
    ],
    cores: [
      { x: 2, y: 6 },
      { x: 3, y: 5 },
      { x: 5, y: 6 },
      { x: 4, y: 5 },
    ],
  },
  {
    def: {
      floor: 9,
      name: 'Furnace Ring',
      subtitle: 'An inner citadel encircled by four interconnected cores',
      tier: 'Elite',
      coreCount: 4,
      enemySummary: '2 Armored Rooks · 2 Knights · 3 Pawns',
    },
    kingX: 4,
    enemies: [
      { type: 'rook', x: 2, y: 6, hp: 2 },
      { type: 'rook', x: 6, y: 6, hp: 2 },
      { type: 'knight', x: 3, y: 5 },
      { type: 'knight', x: 5, y: 5 },
      { type: 'pawn', x: 2, y: 4 },
      { type: 'pawn', x: 4, y: 4 },
      { type: 'pawn', x: 6, y: 4 },
    ],
    cores: [
      { x: 3, y: 6 },
      { x: 5, y: 6 },
      { x: 3, y: 4 },
      { x: 5, y: 4 },
    ],
  },
  {
    def: {
      floor: 10,
      name: 'Obsidian Queen',
      subtitle: 'Boss encounter — pierce the Armored Queen with a direct strike or chain',
      tier: 'Boss',
      coreCount: 4,
      enemySummary: 'Armored Queen · 2 Rooks · 2 Bishops · 2 Pawns',
    },
    kingX: 3,
    enemies: [
      { type: 'queen', x: 5, y: 7, hp: 2 },
      { type: 'rook', x: 1, y: 7 },
      { type: 'rook', x: 7, y: 6 },
      { type: 'bishop', x: 2, y: 6 },
      { type: 'bishop', x: 6, y: 5 },
      { type: 'pawn', x: 4, y: 5 },
      { type: 'pawn', x: 5, y: 4 },
    ],
    cores: [
      { x: 2, y: 5 },
      { x: 4, y: 6 },
      { x: 5, y: 6 },
      { x: 6, y: 6 },
    ],
  },
  {
    def: {
      floor: 11,
      name: 'Powder Keg',
      subtitle: 'Five volatile cores pack the center — ignite from afar',
      tier: 'Elite',
      coreCount: 5,
      enemySummary: '2 Knights · 2 Bishops · 1 Rook · 3 Pawns',
    },
    kingX: 4,
    enemies: [
      { type: 'rook', x: 0, y: 7 },
      { type: 'bishop', x: 2, y: 7 },
      { type: 'bishop', x: 6, y: 7 },
      { type: 'knight', x: 1, y: 5, hp: 2 },
      { type: 'knight', x: 6, y: 5 },
      { type: 'pawn', x: 2, y: 4 },
      { type: 'pawn', x: 4, y: 5 },
      { type: 'pawn', x: 5, y: 4 },
    ],
    cores: [
      { x: 2, y: 5 },
      { x: 3, y: 5 },
      { x: 4, y: 4 },
      { x: 5, y: 5 },
      { x: 3, y: 6 },
    ],
  },
  {
    def: {
      floor: 12,
      name: 'Twin Citadels',
      subtitle: 'Armored Rook fortresses linked by a molten suspension bridge',
      tier: 'Elite',
      coreCount: 4,
      enemySummary: '3 Armored Rooks · 2 Knights · 3 Pawns',
    },
    kingX: 3,
    enemies: [
      { type: 'rook', x: 1, y: 6, hp: 2 },
      { type: 'rook', x: 6, y: 6, hp: 2 },
      { type: 'rook', x: 5, y: 7, hp: 2 },
      { type: 'knight', x: 2, y: 5 },
      { type: 'knight', x: 5, y: 5 },
      { type: 'pawn', x: 1, y: 4 },
      { type: 'pawn', x: 4, y: 4 },
      { type: 'pawn', x: 6, y: 4 },
    ],
    cores: [
      { x: 2, y: 6 },
      { x: 3, y: 5 },
      { x: 4, y: 5 },
      { x: 5, y: 6 },
    ],
  },
  {
    def: {
      floor: 13,
      name: 'Cavalry Charge',
      subtitle: 'Heavy armored knights thunder down the middle files',
      tier: 'Mini-Boss',
      coreCount: 4,
      enemySummary: '4 Armored Knights · 2 Bishops · 2 Pawns',
    },
    kingX: 4,
    enemies: [
      { type: 'knight', x: 1, y: 5, hp: 2 },
      { type: 'knight', x: 3, y: 6, hp: 2 },
      { type: 'knight', x: 5, y: 6, hp: 2 },
      { type: 'knight', x: 6, y: 5, hp: 2 },
      { type: 'bishop', x: 2, y: 7 },
      { type: 'bishop', x: 6, y: 7 },
      { type: 'pawn', x: 2, y: 4 },
      { type: 'pawn', x: 5, y: 4 },
    ],
    cores: [
      { x: 2, y: 5 },
      { x: 4, y: 5 },
      { x: 5, y: 5 },
      { x: 4, y: 6 },
    ],
  },
  {
    def: {
      floor: 14,
      name: 'Molten Gauntlet',
      subtitle: 'Survive the crossfire of Queen, Rooks, and five cores',
      tier: 'Boss',
      coreCount: 5,
      enemySummary: 'Armored Queen · 2 Armored Rooks · 2 Bishops · 3 Pawns',
    },
    kingX: 3,
    enemies: [
      { type: 'queen', x: 6, y: 7, hp: 2 },
      { type: 'rook', x: 0, y: 7, hp: 2 },
      { type: 'rook', x: 4, y: 7, hp: 2 },
      { type: 'bishop', x: 1, y: 6 },
      { type: 'bishop', x: 5, y: 6 },
      { type: 'pawn', x: 2, y: 4 },
      { type: 'pawn', x: 4, y: 4 },
      { type: 'pawn', x: 6, y: 4 },
    ],
    cores: [
      { x: 1, y: 5 },
      { x: 3, y: 5 },
      { x: 4, y: 5 },
      { x: 5, y: 5 },
      { x: 2, y: 6 },
    ],
  },
  {
    def: {
      floor: 15,
      name: "Sovereign's Reckoning",
      subtitle: 'Final Boss — shatter the Grand Obsidian Queen and her Royal Guard',
      tier: 'Final Boss',
      coreCount: 5,
      enemySummary: 'Armored Grand Queen · 2 Armored Rooks · 2 Armored Knights · 2 Bishops',
    },
    kingX: 4,
    enemies: [
      { type: 'queen', x: 2, y: 7, hp: 2 },
      { type: 'rook', x: 0, y: 7, hp: 2 },
      { type: 'rook', x: 7, y: 7, hp: 2 },
      { type: 'knight', x: 2, y: 5, hp: 2 },
      { type: 'knight', x: 5, y: 5, hp: 2 },
      { type: 'bishop', x: 1, y: 6 },
      { type: 'bishop', x: 6, y: 6 },
      { type: 'pawn', x: 3, y: 4 },
      { type: 'pawn', x: 5, y: 4 },
    ],
    cores: [
      { x: 1, y: 5 },
      { x: 3, y: 6 },
      { x: 4, y: 5 },
      { x: 5, y: 6 },
      { x: 6, y: 5 },
    ],
  },
];

export const STAGE_CATALOG: StageDef[] = CURATED_STAGES.map((s) => s.def);

export function getStageDef(floor: number): StageDef {
  const curated = CURATED_STAGES[floor - 1];
  if (curated) return curated.def;
  return {
    floor,
    name: `Endless Abyss ${floor - 15}`,
    subtitle: 'Infinite procedural escalation with Armored Queens',
    tier: 'Endless',
    coreCount: 5,
    enemySummary: 'Armored Queen + Endless Elite Squad',
  };
}

function makePiece(
  team: 'player' | 'enemy',
  type: PieceType,
  pos: Coord,
  hp = 1,
): Piece {
  return {
    id: nextPieceId(`${team[0]}_${type}`),
    team,
    type,
    pos: { ...pos },
    hp,
    maxHp: hp,
  };
}

function isKingThreatenedOnTurn1(
  pieces: Piece[],
  kingId: string,
  hazards: Record<string, TileHazard>,
): boolean {
  const probeState: GameState = {
    phase: 'playing',
    floor: 1,
    stageName: 'Probe',
    turn: 1,
    score: 0,
    seed: 1,
    blastMode: 'kamikaze',
    pieces,
    hazards,
    reserve: [],
    activeModifiers: [],
    draftOptions: [],
    lastDetonationChain: [],
    kingBlastShieldUsed: false,
    enemiesKilledTotal: 0,
    maxChainThisRun: 0,
    floorClearedCount: 0,
  };

  for (const enemy of pieces) {
    if (enemy.team !== 'enemy') continue;
    const moves = getLegalMoves(probeState, enemy.id);
    for (const m of moves) {
      if (!m.isCapture) continue;
      if (m.capturedPieceId === kingId) return true;
      const preview = previewDetonation(probeState, enemy.id, m.to);
      if (preview.kingInDanger) return true;
    }
  }
  return false;
}

function getBaselineSquad(floor: number): PieceType[] {
  if (floor === 1) {
    return ['knight', 'rook', 'pawn'];
  }
  if (floor <= 5) {
    return ['rook', 'knight', 'pawn', 'bishop'];
  }
  return ['rook', 'knight', 'pawn', 'bishop', 'rook'];
}

function getSquadSlots(floor: number, kingX: number): Coord[] {
  const raw: Coord[] =
    floor === 1
      ? [
          { x: 2, y: 1 },
          { x: 6, y: 1 },
          { x: 4, y: 1 },
          { x: 1, y: 1 },
          { x: 5, y: 1 },
          { x: 3, y: 1 },
          { x: 3, y: 0 },
          { x: 5, y: 0 },
        ]
      : [
          { x: kingX - 3, y: 1 },
          { x: kingX - 2, y: 1 },
          { x: kingX - 1, y: 1 },
          { x: kingX + 2, y: 1 },
          { x: kingX + 1, y: 1 },
          { x: kingX, y: 1 },
          { x: kingX + 3, y: 1 },
          { x: kingX - 1, y: 0 },
          { x: kingX + 1, y: 0 },
          { x: kingX - 2, y: 0 },
          { x: kingX + 2, y: 0 },
          { x: 0, y: 1 },
          { x: 7, y: 1 },
        ];

  const seen = new Set<string>([coordKey({ x: kingX, y: 0 })]);
  const slots: Coord[] = [];
  for (const c of raw) {
    if (c.x < 0 || c.x > 7 || c.y < 0 || c.y > 7) continue;
    const k = coordKey(c);
    if (seen.has(k)) continue;
    seen.add(k);
    slots.push(c);
  }
  return slots;
}

export function generateFloor(
  floor: number,
  carryOverPlayerPieces: Piece[],
  currentReserve: PieceType[],
  activeModifiers: ModifierId[],
  seed: number,
): GeneratedFloor {
  const rng = createRng(seed + floor * 7919);
  const hazards: Record<string, TileHazard> = {};
  const extraCoreCount = countModifier(activeModifiers, 'extra_cores') * 2;
  const curated = CURATED_STAGES[floor - 1];
  const stageDef = getStageDef(floor);

  const kingX = curated ? curated.kingX : rng() < 0.5 ? 3 : 4;
  const kingPos: Coord = { x: kingX, y: 0 };

  const playerPieces: Piece[] = [];
  const king = makePiece('player', 'king', kingPos, 1);
  playerPieces.push(king);

  let reserve = [...currentReserve];

  // Every stage always starts with its full restored Strike Squad (sacrificed kamikaze pieces
  // reform between floors so you never enter a stage missing pieces!).
  const baseline = getBaselineSquad(floor);
  const squadTypes: PieceType[] = [...baseline];

  if (carryOverPlayerPieces.length === 0) {
    // Fresh start or direct Stage Select: assign starter reserve for this floor tier
    if (floor === 1) {
      reserve = ['pawn'];
    } else if (floor <= 5) {
      reserve = ['pawn', 'knight'];
    } else {
      reserve = ['pawn', 'knight', 'rook'];
    }
  } else {
    // Advancing from a cleared floor: preserve any promoted Queens and extra surviving pieces
    // beyond the baseline squad, while guaranteeing you always have at least the full baseline.
    const nonKingSurvivors = carryOverPlayerPieces.filter(
      (p) => p.team === 'player' && p.type !== 'king',
    );
    const survivingQueens = nonKingSurvivors.filter((p) => p.type === 'queen');
    for (let q = 0; q < survivingQueens.length; q += 1) {
      const upgradeIdx = squadTypes.indexOf('pawn');
      if (upgradeIdx !== -1) {
        squadTypes[upgradeIdx] = 'queen';
      } else {
        squadTypes.push('queen');
      }
    }

    // If the player kept more non-king pieces alive than the baseline size, carry the surplus forward
    if (nonKingSurvivors.length > squadTypes.length) {
      const counts = new Map<PieceType, number>();
      for (const t of squadTypes) {
        counts.set(t, (counts.get(t) ?? 0) + 1);
      }
      for (const survivor of nonKingSurvivors) {
        if (squadTypes.length >= 7) break;
        const have = counts.get(survivor.type) ?? 0;
        if (have > 0) {
          counts.set(survivor.type, have - 1);
        } else {
          squadTypes.push(survivor.type);
        }
      }
    }

    if (reserve.length === 0) {
      reserve.push('pawn');
    }
  }

  const squadSlots = getSquadSlots(floor, kingX);
  squadTypes.slice(0, squadSlots.length).forEach((type, idx) => {
    playerPieces.push(makePiece('player', type, squadSlots[idx], 1));
  });

  const occupied = new Set<string>(playerPieces.map((p) => coordKey(p.pos)));
  const enemies: Piece[] = [];

  if (curated) {
    // Seed curated volatile cores before checking Turn-1 enemy blast-kill threats
    for (const c of curated.cores) {
      const k = coordKey(c);
      if (!occupied.has(k)) {
        hazards[k] = 'volatile_core';
      }
    }

    // Place every curated stage enemy with full direct + blast-kill Turn-1 King safety verification
    for (const spec of curated.enemies) {
      let candidate = makePiece('enemy', spec.type, { x: spec.x, y: spec.y }, spec.hp ?? 1);
      const trial = [...playerPieces, ...enemies, candidate];
      if (occupied.has(coordKey(candidate.pos)) || isKingThreatenedOnTurn1(trial, king.id, hazards)) {
        const safe = findSafeEnemyTile(
          spec.type,
          spec.hp ?? 1,
          playerPieces,
          enemies,
          occupied,
          king.id,
          hazards,
          rng,
        );
        if (safe) {
          candidate = safe;
        } else {
          // Last-resort fallback: place on furthest unoccupied back-rank square so no enemy is ever dropped
          const fallback = findAnyUnoccupiedBackRankTile(spec.type, spec.hp ?? 1, occupied);
          if (fallback) candidate = fallback;
          else continue;
        }
      }
      occupied.add(coordKey(candidate.pos));
      enemies.push(candidate);
      // Clear core if an enemy landed on top of one
      if (hazards[coordKey(candidate.pos)] === 'volatile_core') {
        delete hazards[coordKey(candidate.pos)];
      }
    }

    if (extraCoreCount > 0) {
      placeExtraCores(hazards, [...playerPieces, ...enemies], extraCoreCount, rng);
    }

    return {
      stageName: stageDef.name,
      pieces: [...playerPieces, ...enemies],
      hazards,
      reserve,
    };
  }

  // Floor 16+: Endless Abyss procedural scaling
  const count = Math.min(11, 8 + Math.floor((floor - 15) / 2));
  const pool: PieceType[] = ['pawn', 'knight', 'bishop', 'rook'];
  const enemySpecs: Array<{ type: PieceType; hp: number }> = [
    { type: 'queen', hp: 2 },
    { type: 'rook', hp: 2 },
  ];
  for (let i = 2; i < count; i += 1) {
    const type = pool[Math.floor(rng() * pool.length)];
    const hp = (type === 'knight' || type === 'rook') && rng() < 0.45 ? 2 : 1;
    enemySpecs.push({ type, hp });
  }

  for (const spec of enemySpecs) {
    const placed = findSafeEnemyTile(spec.type, spec.hp, playerPieces, enemies, occupied, king.id, hazards, rng);
    if (placed) {
      occupied.add(coordKey(placed.pos));
      enemies.push(placed);
    }
  }

  placeExtraCores(hazards, [...playerPieces, ...enemies], 5 + extraCoreCount, rng);

  return {
    stageName: stageDef.name,
    pieces: [...playerPieces, ...enemies],
    hazards,
    reserve,
  };
}

function findSafeEnemyTile(
  type: PieceType,
  hp: number,
  playerPieces: Piece[],
  enemies: Piece[],
  occupied: Set<string>,
  kingId: string,
  hazards: Record<string, TileHazard>,
  rng: () => number,
): Piece | null {
  // Deterministic exhaustive candidate list (preferred ranks first, then broader upper half)
  const preferred: Coord[] = [];
  const secondary: Coord[] = [];
  const minY = type === 'pawn' ? 3 : 4;
  const maxY = type === 'pawn' ? 5 : 7;

  for (let y = 3; y <= 7; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      const k = coordKey({ x, y });
      if (occupied.has(k)) continue;
      if (y >= minY && y <= maxY) preferred.push({ x, y });
      else secondary.push({ x, y });
    }
  }

  const shuffle = (arr: Coord[]) => {
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
  };
  shuffle(preferred);
  shuffle(secondary);

  for (const pos of [...preferred, ...secondary]) {
    const candidate = makePiece('enemy', type, pos, hp);
    const trial = [...playerPieces, ...enemies, candidate];
    if (isKingThreatenedOnTurn1(trial, kingId, hazards)) continue;
    return candidate;
  }
  return null;
}

function findAnyUnoccupiedBackRankTile(
  type: PieceType,
  hp: number,
  occupied: Set<string>,
): Piece | null {
  for (let y = 7; y >= 3; y -= 1) {
    for (let x = 0; x < 8; x += 1) {
      const pos = { x, y };
      if (!occupied.has(coordKey(pos))) {
        return makePiece('enemy', type, pos, hp);
      }
    }
  }
  return null;
}

function placeExtraCores(
  hazards: Record<string, TileHazard>,
  pieces: Piece[],
  count: number,
  rng: () => number,
): void {
  const occupied = new Set<string>(pieces.map((p) => coordKey(p.pos)));
  let placed = 0;
  let attempts = 0;

  while (placed < count && attempts < 140) {
    attempts += 1;
    const x = 1 + Math.floor(rng() * 6);
    const y = 3 + Math.floor(rng() * 4);
    const key = coordKey({ x, y });
    if (occupied.has(key) || hazards[key] === 'volatile_core') continue;
    hazards[key] = 'volatile_core';
    placed += 1;
  }
}
