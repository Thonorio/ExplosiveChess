export type Team = 'player' | 'enemy';
export type PieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn';

export interface Coord {
  x: number; // 0..7 (Files A..H)
  y: number; // 0..7 (Ranks 1..8, 0 = bottom/player side, 7 = top/enemy side)
}

export interface Piece {
  id: string;
  team: Team;
  type: PieceType;
  pos: Coord;
  hp: number;          // Default 1; Armored enemies/bosses have 2
  maxHp: number;
  shielded?: boolean;  // Survives 1 indirect blast
}

export type TileHazard = 'none' | 'volatile_core' | 'crater';

export interface DetonationStep {
  center: Coord;
  affectedTiles: Coord[];
  destroyedPieceIds: string[];
  damagedPieceIds: string[];
  triggeredCoreCoords: Coord[];
  delayMs: number;     // 0 for initial capture, +120ms per chain depth
  chainIndex: number;  // 1, 2, 3...
}

export type GamePhase = 'title' | 'playing' | 'animating' | 'draft' | 'paused' | 'gameover';

export type BlastRuleMode = 'kamikaze' | 'blast_proof_attacker';

export type ModifierId =
  | 'add_knight'
  | 'add_rook'
  | 'add_bishop'
  | 'overcharge'
  | 'shrapnel'
  | 'blast_proof_king'
  | 'blast_proof_knights'
  | 'extra_cores'
  | 'recycler'
  | 'kamikaze_pawn';

export type ModifierCategory = 'Squad' | 'Blast' | 'On-Kill' | 'Defense' | 'Board' | 'Economy' | 'Tactical';

export interface ModifierDef {
  id: ModifierId;
  name: string;
  category: ModifierCategory;
  categoryBanner: string;
  description: string;
  bullets: string[];
  motto: string;
  footerTag: string;
  stackable: boolean;
}

export interface StageDef {
  floor: number;
  name: string;
  subtitle: string;
  tier: 'Skirmish' | 'Elite' | 'Mini-Boss' | 'Boss' | 'Final Boss' | 'Endless';
  coreCount: number;
  enemySummary: string;
}

export interface MoveOption {
  to: Coord;
  isCapture: boolean;
  capturedPieceId?: string;
}

export interface TurnEvent {
  kind: 'move' | 'deploy';
  team: Team;
  pieceId: string;
  pieceType: PieceType;
  from?: Coord;
  to: Coord;
  isCapture: boolean;
  detonationSteps: DetonationStep[];
  refundedPiece?: PieceType | null;
}

export interface GameState {
  phase: GamePhase;
  floor: number;
  stageName: string;
  turn: number;
  score: number;
  seed: number;
  blastMode: BlastRuleMode;
  pieces: Piece[];
  hazards: Record<string, TileHazard>; // key: `${x},${y}`
  reserve: PieceType[];                // Max 3 visible slots
  activeModifiers: ModifierId[];
  draftOptions: ModifierId[];
  lastDetonationChain: DetonationStep[];
  kingBlastShieldUsed: boolean;
  enemiesKilledTotal: number;
  maxChainThisRun: number;
  floorClearedCount: number;
}

export function coordKey(c: Coord): string {
  return `${c.x},${c.y}`;
}

export function parseCoordKey(key: string): Coord {
  const [xStr, yStr] = key.split(',');
  return { x: Number(xStr), y: Number(yStr) };
}

export function inBounds(x: number, y: number): boolean {
  return x >= 0 && x <= 7 && y >= 0 && y <= 7;
}

export function sameCoord(a: Coord, b: Coord): boolean {
  return a.x === b.x && a.y === b.y;
}

export function manhattanDist(a: Coord, b: Coord): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function clonePieces(pieces: Piece[]): Piece[] {
  return pieces.map((p) => ({
    ...p,
    pos: { ...p.pos },
  }));
}
