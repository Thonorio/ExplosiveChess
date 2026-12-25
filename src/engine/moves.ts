import { hasModifier } from './modifiers';
import {
  type Coord,
  type GameState,
  type MoveOption,
  type Piece,
  inBounds,
} from './types';

function pieceAt(pieces: Piece[], x: number, y: number): Piece | undefined {
  return pieces.find((p) => p.pos.x === x && p.pos.y === y);
}

const ROOK_DIRS: ReadonlyArray<[number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const BISHOP_DIRS: ReadonlyArray<[number, number]> = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

const QUEEN_DIRS: ReadonlyArray<[number, number]> = [...ROOK_DIRS, ...BISHOP_DIRS];

const KNIGHT_OFFSETS: ReadonlyArray<[number, number]> = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
];

export function canPlayerKingCapture(_state?: GameState): boolean {
  // Player King can always initiate captures without taking damage from its own capture blast
  return true;
}

export function getLegalMoves(state: GameState, pieceId: string): MoveOption[] {
  const piece = state.pieces.find((p) => p.id === pieceId);
  if (!piece) return [];

  const moves: MoveOption[] = [];
  const { x, y } = piece.pos;

  const trySlide = (dirs: ReadonlyArray<[number, number]>) => {
    for (const [dx, dy] of dirs) {
      let cx = x + dx;
      let cy = y + dy;
      while (inBounds(cx, cy)) {
        const occ = pieceAt(state.pieces, cx, cy);
        if (!occ) {
          moves.push({ to: { x: cx, y: cy }, isCapture: false });
        } else {
          if (occ.team !== piece.team) {
            moves.push({
              to: { x: cx, y: cy },
              isCapture: true,
              capturedPieceId: occ.id,
            });
          }
          break;
        }
        cx += dx;
        cy += dy;
      }
    }
  };

  switch (piece.type) {
    case 'pawn': {
      const dir = piece.team === 'player' ? 1 : -1;
      const ny = y + dir;
      if (inBounds(x, ny) && !pieceAt(state.pieces, x, ny)) {
        moves.push({ to: { x, y: ny }, isCapture: false });

        // Standard chess 2-square opening from home rank, OR anytime with Breach Pawn modifier
        const isHomeRank = piece.team === 'player' ? y === 1 : y === 6;
        const canDoubleStep =
          isHomeRank ||
          (piece.team === 'player' &&
            hasModifier(state.activeModifiers, 'kamikaze_pawn'));
        if (canDoubleStep) {
          const ny2 = y + dir * 2;
          if (inBounds(x, ny2) && !pieceAt(state.pieces, x, ny2)) {
            moves.push({ to: { x, y: ny2 }, isCapture: false });
          }
        }
      }

      // Diagonal captures
      for (const dx of [-1, 1]) {
        const cx = x + dx;
        if (!inBounds(cx, ny)) continue;
        const occ = pieceAt(state.pieces, cx, ny);
        if (occ && occ.team !== piece.team) {
          moves.push({
            to: { x: cx, y: ny },
            isCapture: true,
            capturedPieceId: occ.id,
          });
        }
      }
      break;
    }

    case 'knight': {
      for (const [dx, dy] of KNIGHT_OFFSETS) {
        const cx = x + dx;
        const cy = y + dy;
        if (!inBounds(cx, cy)) continue;
        const occ = pieceAt(state.pieces, cx, cy);
        if (!occ) {
          moves.push({ to: { x: cx, y: cy }, isCapture: false });
        } else if (occ.team !== piece.team) {
          moves.push({
            to: { x: cx, y: cy },
            isCapture: true,
            capturedPieceId: occ.id,
          });
        }
      }
      break;
    }

    case 'rook': {
      trySlide(ROOK_DIRS);
      break;
    }

    case 'bishop': {
      trySlide(BISHOP_DIRS);
      break;
    }

    case 'queen': {
      trySlide(QUEEN_DIRS);
      break;
    }

    case 'king': {
      const allowCapture = piece.team === 'enemy' || canPlayerKingCapture(state);
      for (const [dx, dy] of QUEEN_DIRS) {
        const cx = x + dx;
        const cy = y + dy;
        if (!inBounds(cx, cy)) continue;
        const occ = pieceAt(state.pieces, cx, cy);
        if (!occ) {
          moves.push({ to: { x: cx, y: cy }, isCapture: false });
        } else if (occ.team !== piece.team && allowCapture) {
          moves.push({
            to: { x: cx, y: cy },
            isCapture: true,
            capturedPieceId: occ.id,
          });
        }
      }
      break;
    }
  }

  return moves;
}

export function getValidDeployCoords(state: GameState): Coord[] {
  const king = state.pieces.find((p) => p.team === 'player' && p.type === 'king');
  if (!king) return [];

  const coords: Coord[] = [];
  for (let dx = -1; dx <= 1; dx += 1) {
    for (let dy = -1; dy <= 1; dy += 1) {
      if (dx === 0 && dy === 0) continue;
      const cx = king.pos.x + dx;
      const cy = king.pos.y + dy;
      if (!inBounds(cx, cy)) continue;
      if (!pieceAt(state.pieces, cx, cy)) {
        coords.push({ x: cx, y: cy });
      }
    }
  }
  return coords;
}
