import { runEnemyTurn } from './ai';
import { resolveDetonation } from './detonation';
import { createRng, generateFloor, nextPieceId } from './floorGen';
import { rollDraftOptions } from './modifiers';
import { getLegalMoves, getValidDeployCoords } from './moves';
import {
  type BlastRuleMode,
  type Coord,
  type GameState,
  type ModifierId,
  type TurnEvent,
  clonePieces,
  sameCoord,
} from './types';

export interface CreateInitialOptions {
  seed?: number;
  blastMode?: BlastRuleMode;
  startInPlaying?: boolean;
  startFloor?: number;
}

export function createInitialState(options: CreateInitialOptions = {}): GameState {
  const seed = options.seed ?? 1337;
  const blastMode = options.blastMode ?? 'kamikaze';
  const startFloor = Math.max(1, options.startFloor ?? 1);
  const generated = generateFloor(startFloor, [], [], [], seed);

  return {
    phase: options.startInPlaying ? 'playing' : 'title',
    floor: startFloor,
    stageName: generated.stageName,
    turn: 1,
    score: 0,
    seed,
    blastMode,
    pieces: generated.pieces,
    hazards: generated.hazards,
    reserve: generated.reserve,
    activeModifiers: [],
    draftOptions: [],
    lastDetonationChain: [],
    kingBlastShieldUsed: false,
    enemiesKilledTotal: 0,
    maxChainThisRun: 0,
    floorClearedCount: 0,
  };
}

function finalizePostAction(state: GameState, ensureReinforcement = false): GameState {
  const kingAlive = state.pieces.some(
    (p) => p.team === 'player' && p.type === 'king',
  );
  if (!kingAlive) {
    return { ...state, phase: 'gameover' };
  }

  const enemiesAlive = state.pieces.some((p) => p.team === 'enemy');
  if (!enemiesAlive) {
    const rng = createRng(state.seed + state.floor * 1013 + state.turn * 37);
    const draftOptions = rollDraftOptions(state.activeModifiers, rng, 3);
    return {
      ...state,
      phase: 'draft',
      draftOptions,
      floorClearedCount: state.floorClearedCount + 1,
      score: state.score + state.floor * 250,
    };
  }

  // Prevent kamikaze softlock: if player starts their turn with ONLY their King and empty reserve,
  // auto-forge 1 emergency Pawn into reserve so the player can always fight back.
  if (ensureReinforcement && state.phase === 'playing') {
    const playerPiecesCount = state.pieces.filter((p) => p.team === 'player').length;
    if (playerPiecesCount === 1 && state.reserve.length === 0) {
      return {
        ...state,
        reserve: ['pawn'],
      };
    }
  }

  return state;
}

/**
 * Resolves ONLY the player's move (and any triggered detonation chain) without running the enemy turn yet.
 * Used by the store to animate player move/detonations BEFORE the enemy responds.
 */
export function executePlayerAction(
  state: GameState,
  pieceId: string,
  to: Coord,
): { nextState: GameState; events: TurnEvent[]; valid: boolean } {
  if (state.phase !== 'playing') {
    return { nextState: state, events: [], valid: false };
  }

  const piece = state.pieces.find((p) => p.id === pieceId && p.team === 'player');
  if (!piece) {
    return { nextState: state, events: [], valid: false };
  }

  const legal = getLegalMoves(state, piece.id);
  const chosen = legal.find((m) => sameCoord(m.to, to));
  if (!chosen) {
    return { nextState: state, events: [], valid: false };
  }

  const events: TurnEvent[] = [];
  const from = { ...piece.pos };
  let workingState: GameState = {
    ...state,
    turn: state.turn + 1,
    pieces: clonePieces(state.pieces),
    hazards: { ...state.hazards },
    reserve: [...state.reserve],
    lastDetonationChain: [],
  };

  if (chosen.isCapture) {
    const det = resolveDetonation(workingState, piece.id, chosen.to);
    const nextReserve = [...workingState.reserve];
    if (det.refundedPiece && nextReserve.length < 3) {
      nextReserve.push(det.refundedPiece);
    }

    workingState = {
      ...workingState,
      pieces: det.nextPieces,
      hazards: det.nextHazards,
      reserve: nextReserve,
      kingBlastShieldUsed: det.nextKingShieldUsed,
      lastDetonationChain: det.steps,
      score: workingState.score + det.bonusScore,
      enemiesKilledTotal: workingState.enemiesKilledTotal + det.killedEnemiesCount,
      maxChainThisRun: Math.max(workingState.maxChainThisRun, det.steps.length),
    };

    events.push({
      kind: 'move',
      team: 'player',
      pieceId: piece.id,
      pieceType: piece.type,
      from,
      to: { ...chosen.to },
      isCapture: true,
      detonationSteps: det.steps,
      refundedPiece: det.refundedPiece,
    });
  } else {
    const moved = workingState.pieces.find((p) => p.id === piece.id);
    if (moved) {
      moved.pos = { ...chosen.to };
      // Player Pawn reaching rank 8 (y=7) promotes to Queen
      if (moved.type === 'pawn' && moved.pos.y === 7) {
        moved.type = 'queen';
      }
    }
    events.push({
      kind: 'move',
      team: 'player',
      pieceId: piece.id,
      pieceType: moved?.type ?? piece.type,
      from,
      to: { ...chosen.to },
      isCapture: false,
      detonationSteps: [],
    });
  }

  workingState = finalizePostAction(workingState, false);
  return { nextState: workingState, events, valid: true };
}

/**
 * Resolves ONLY deploying a reserve piece without running the enemy turn yet.
 */
export function executeDeployAction(
  state: GameState,
  reserveIndex: number,
  to: Coord,
): { nextState: GameState; events: TurnEvent[]; valid: boolean } {
  if (state.phase !== 'playing') {
    return { nextState: state, events: [], valid: false };
  }

  if (reserveIndex < 0 || reserveIndex >= state.reserve.length) {
    return { nextState: state, events: [], valid: false };
  }

  const validTiles = getValidDeployCoords(state);
  if (!validTiles.some((c) => sameCoord(c, to))) {
    return { nextState: state, events: [], valid: false };
  }

  const pieceType = state.reserve[reserveIndex];
  const nextReserve = state.reserve.filter((_, i) => i !== reserveIndex);
  const newPieceId = nextPieceId(`p_${pieceType}`);
  const nextPieces = clonePieces(state.pieces);
  nextPieces.push({
    id: newPieceId,
    team: 'player',
    type: pieceType,
    pos: { ...to },
    hp: 1,
    maxHp: 1,
  });

  const events: TurnEvent[] = [
    {
      kind: 'deploy',
      team: 'player',
      pieceId: newPieceId,
      pieceType,
      to: { ...to },
      isCapture: false,
      detonationSteps: [],
    },
  ];

  const workingState: GameState = {
    ...state,
    turn: state.turn + 1,
    pieces: nextPieces,
    reserve: nextReserve,
    lastDetonationChain: [],
  };

  return { nextState: workingState, events, valid: true };
}

/**
 * Executes the Enemy Phase (1 best enemy responds) and checks post-enemy win/loss + anti-softlock.
 */
export function executeEnemyPhase(
  state: GameState,
): { nextState: GameState; events: TurnEvent[] } {
  if (state.phase !== 'playing') {
    return { nextState: state, events: [] };
  }
  const enemyTurn = runEnemyTurn(state);
  const afterEnemy = finalizePostAction(enemyTurn.nextState, true);
  return { nextState: afterEnemy, events: enemyTurn.enemyActions };
}

/**
 * Synchronous full-turn helper (Player move + Enemy response).
 */
export function executePlayerMove(
  state: GameState,
  pieceId: string,
  to: Coord,
): { nextState: GameState; events: TurnEvent[] } {
  const playerRes = executePlayerAction(state, pieceId, to);
  if (!playerRes.valid || playerRes.nextState.phase !== 'playing') {
    return { nextState: playerRes.nextState, events: playerRes.events };
  }

  const enemyRes = executeEnemyPhase(playerRes.nextState);
  return {
    nextState: enemyRes.nextState,
    events: [...playerRes.events, ...enemyRes.events],
  };
}

/**
 * Synchronous full-turn helper (Reserve deploy + Enemy response).
 */
export function executeDeployReserve(
  state: GameState,
  reserveIndex: number,
  to: Coord,
): { nextState: GameState; events: TurnEvent[] } {
  const deployRes = executeDeployAction(state, reserveIndex, to);
  if (!deployRes.valid || deployRes.nextState.phase !== 'playing') {
    return { nextState: deployRes.nextState, events: deployRes.events };
  }

  const enemyRes = executeEnemyPhase(deployRes.nextState);
  return {
    nextState: enemyRes.nextState,
    events: [...deployRes.events, ...enemyRes.events],
  };
}

export function applyDraftModifier(
  state: GameState,
  modifierId: ModifierId,
): GameState {
  if (state.phase !== 'draft') return state;
  if (!state.draftOptions.includes(modifierId)) return state;

  const nextModifiers = [...state.activeModifiers, modifierId];
  const nextReserve = [...state.reserve];

  if (modifierId === 'add_knight' && nextReserve.length < 3) {
    nextReserve.push('knight');
  } else if (modifierId === 'add_rook' && nextReserve.length < 3) {
    nextReserve.push('rook');
  } else if (modifierId === 'add_bishop' && nextReserve.length < 3) {
    nextReserve.push('bishop');
  }

  const nextFloor = state.floor + 1;
  const survivingPlayerPieces = state.pieces.filter((p) => p.team === 'player');
  const generated = generateFloor(
    nextFloor,
    survivingPlayerPieces,
    nextReserve,
    nextModifiers,
    state.seed,
  );

  return {
    ...state,
    phase: 'playing',
    floor: nextFloor,
    stageName: generated.stageName,
    turn: 1,
    pieces: generated.pieces,
    hazards: generated.hazards,
    reserve: generated.reserve,
    activeModifiers: nextModifiers,
    draftOptions: [],
    lastDetonationChain: [],
    kingBlastShieldUsed: false,
  };
}

export function restartRun(
  state: GameState,
  seed?: number,
): GameState {
  return createInitialState({
    seed: seed ?? ((state.seed + 97) % 999983) + 1,
    blastMode: state.blastMode,
    startInPlaying: true,
  });
}
