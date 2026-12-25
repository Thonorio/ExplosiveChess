import { previewDetonation, resolveDetonation } from './detonation';
import { getLegalMoves } from './moves';
import {
  type GameState,
  type MoveOption,
  type Piece,
  type TurnEvent,
  clonePieces,
  manhattanDist,
} from './types';

function sortEnemiesDeterministically(enemies: Piece[], king: Piece): Piece[] {
  return [...enemies].sort((a, b) => {
    const distA = manhattanDist(a.pos, king.pos);
    const distB = manhattanDist(b.pos, king.pos);
    if (distA !== distB) return distA - distB;
    if (a.pos.y !== b.pos.y) return a.pos.y - b.pos.y;
    if (a.pos.x !== b.pos.x) return a.pos.x - b.pos.x;
    return a.id.localeCompare(b.id);
  });
}

export function chooseEnemyMove(state: GameState, enemy: Piece): MoveOption | null {
  const playerKing = state.pieces.find(
    (p) => p.team === 'player' && p.type === 'king',
  );
  if (!playerKing) return null;

  const legalMoves = getLegalMoves(state, enemy.id);
  if (legalMoves.length === 0) return null;

  const captures = legalMoves.filter((m) => m.isCapture);

  // Priority 1: Direct capture of Player King OR capture whose blast destroys Player King
  for (const cap of captures) {
    if (cap.capturedPieceId === playerKing.id) {
      return cap;
    }
    const preview = previewDetonation(state, enemy.id, cap.to);
    if (preview.kingInDanger) {
      return cap;
    }
  }

  // Priority 2: Capture a Player piece if it does not kill more enemies than players
  let bestCapture: MoveOption | null = null;
  let bestTradeScore = -Infinity;

  for (const cap of captures) {
    const sim = resolveDetonation(state, enemy.id, cap.to);
    // Avoid self-destructive trade that wipes more enemies than players
    if (sim.killedPlayersCount > 0 && sim.killedEnemiesCount <= sim.killedPlayersCount) {
      const tradeScore = sim.killedPlayersCount * 10 - sim.killedEnemiesCount * 8;
      if (tradeScore > bestTradeScore) {
        bestTradeScore = tradeScore;
        bestCapture = cap;
      }
    }
  }

  if (bestCapture) {
    return bestCapture;
  }

  // Priority 3: Non-capture move minimizing Manhattan distance to Player King
  const quietMoves = legalMoves.filter((m) => !m.isCapture);
  const candidates = quietMoves.length > 0 ? quietMoves : captures;

  let bestQuiet: MoveOption = candidates[0];
  let bestDist = Infinity;
  let bestCenterBias = Infinity;

  for (const move of candidates) {
    const dist = manhattanDist(move.to, playerKing.pos);
    const centerBias = Math.abs(move.to.x - 3.5);
    if (
      dist < bestDist ||
      (dist === bestDist && centerBias < bestCenterBias) ||
      (dist === bestDist &&
        centerBias === bestCenterBias &&
        move.to.y < bestQuiet.to.y)
    ) {
      bestDist = dist;
      bestCenterBias = centerBias;
      bestQuiet = move;
    }
  }

  return bestQuiet;
}

/**
 * Selects the single highest-priority enemy action across all live enemies
 * (1 enemy moves per enemy turn, preserving tactical chess rhythm).
 */
export function chooseBestEnemyAction(
  state: GameState,
): { enemy: Piece; move: MoveOption } | null {
  const playerKing = state.pieces.find(
    (p) => p.team === 'player' && p.type === 'king',
  );
  if (!playerKing) return null;

  const enemies = sortEnemiesDeterministically(
    state.pieces.filter((p) => p.team === 'enemy'),
    playerKing,
  );
  if (enemies.length === 0) return null;

  // Priority 1: Any enemy that can directly capture or blast-kill the Player King
  for (const enemy of enemies) {
    const captures = getLegalMoves(state, enemy.id).filter((m) => m.isCapture);
    for (const cap of captures) {
      if (cap.capturedPieceId === playerKing.id) {
        return { enemy, move: cap };
      }
      const preview = previewDetonation(state, enemy.id, cap.to);
      if (preview.kingInDanger) {
        return { enemy, move: cap };
      }
    }
  }

  // Priority 2: Best favorable capture across all enemies
  let bestCapAction: { enemy: Piece; move: MoveOption; score: number } | null = null;
  for (const enemy of enemies) {
    const captures = getLegalMoves(state, enemy.id).filter((m) => m.isCapture);
    for (const cap of captures) {
      const sim = resolveDetonation(state, enemy.id, cap.to);
      if (sim.killedPlayersCount > 0 && sim.killedEnemiesCount <= sim.killedPlayersCount) {
        const tradeScore = sim.killedPlayersCount * 10 - sim.killedEnemiesCount * 8;
        if (!bestCapAction || tradeScore > bestCapAction.score) {
          bestCapAction = { enemy, move: cap, score: tradeScore };
        }
      }
    }
  }
  if (bestCapAction) {
    return { enemy: bestCapAction.enemy, move: bestCapAction.move };
  }

  // Priority 3: Best advancing quiet move across all enemies (strictly closing distance to King)
  let bestAdvance: {
    enemy: Piece;
    move: MoveOption;
    improves: boolean;
    newDist: number;
    gain: number;
    centerBias: number;
  } | null = null;

  for (const enemy of enemies) {
    const curDist = manhattanDist(enemy.pos, playerKing.pos);
    const legal = getLegalMoves(state, enemy.id);
    const quietMoves = legal.filter((m) => !m.isCapture);
    const pool = quietMoves.length > 0 ? quietMoves : legal;

    for (const move of pool) {
      const newDist = manhattanDist(move.to, playerKing.pos);
      const gain = curDist - newDist;
      const improves = gain > 0;
      const centerBias = Math.abs(move.to.x - 3.5);

      if (
        !bestAdvance ||
        (improves && !bestAdvance.improves) ||
        (improves === bestAdvance.improves && newDist < bestAdvance.newDist) ||
        (improves === bestAdvance.improves &&
          newDist === bestAdvance.newDist &&
          gain > bestAdvance.gain) ||
        (improves === bestAdvance.improves &&
          newDist === bestAdvance.newDist &&
          gain === bestAdvance.gain &&
          centerBias < bestAdvance.centerBias)
      ) {
        bestAdvance = { enemy, move, improves, newDist, gain, centerBias };
      }
    }
  }

  return bestAdvance ? { enemy: bestAdvance.enemy, move: bestAdvance.move } : null;
}

export function runEnemyTurn(state: GameState): {
  nextState: GameState;
  enemyActions: TurnEvent[];
} {
  let current: GameState = {
    ...state,
    pieces: clonePieces(state.pieces),
    hazards: { ...state.hazards },
  };
  const enemyActions: TurnEvent[] = [];

  const king = current.pieces.find((p) => p.team === 'player' && p.type === 'king');
  if (!king) {
    return {
      nextState: { ...current, phase: 'gameover' },
      enemyActions,
    };
  }

  const best = chooseBestEnemyAction(current);
  if (!best) {
    return { nextState: current, enemyActions };
  }

  const { enemy, move: chosen } = best;
  const from = { ...enemy.pos };

  if (chosen.isCapture) {
    const det = resolveDetonation(current, enemy.id, chosen.to);
    current = {
      ...current,
      pieces: det.nextPieces,
      hazards: det.nextHazards,
      kingBlastShieldUsed: det.nextKingShieldUsed,
      lastDetonationChain: det.steps,
      score: current.score + det.bonusScore,
      enemiesKilledTotal: current.enemiesKilledTotal + det.killedEnemiesCount,
      maxChainThisRun: Math.max(current.maxChainThisRun, det.steps.length),
    };

    enemyActions.push({
      kind: 'move',
      team: 'enemy',
      pieceId: enemy.id,
      pieceType: enemy.type,
      from,
      to: { ...chosen.to },
      isCapture: true,
      detonationSteps: det.steps,
    });
  } else {
    const nextPieces = clonePieces(current.pieces);
    const moved = nextPieces.find((p) => p.id === enemy.id);
    if (moved) {
      moved.pos = { ...chosen.to };
      // Enemy Pawn reaching rank 1 (y=0) promotes to Queen instead of getting stuck
      if (moved.type === 'pawn' && moved.pos.y === 0) {
        moved.type = 'queen';
      }
    }
    current = {
      ...current,
      pieces: nextPieces,
    };
    enemyActions.push({
      kind: 'move',
      team: 'enemy',
      pieceId: enemy.id,
      pieceType: moved?.type ?? enemy.type,
      from,
      to: { ...chosen.to },
      isCapture: false,
      detonationSteps: [],
    });
  }

  const kingAlive = current.pieces.some(
    (p) => p.team === 'player' && p.type === 'king',
  );
  if (!kingAlive) {
    current = { ...current, phase: 'gameover' };
  }

  return { nextState: current, enemyActions };
}
