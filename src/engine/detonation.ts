import { hasModifier } from './modifiers';
import {
  type Coord,
  type DetonationStep,
  type GameState,
  type Piece,
  type PieceType,
  type TileHazard,
  clonePieces,
  coordKey,
  inBounds,
  sameCoord,
} from './types';

export interface DetonationResult {
  nextPieces: Piece[];
  nextHazards: Record<string, TileHazard>;
  steps: DetonationStep[];
  nextKingShieldUsed: boolean;
  killedEnemiesCount: number;
  killedPlayersCount: number;
  bonusScore: number;
  refundedPiece: PieceType | null;
}

export interface DetonationPreview {
  steps: DetonationStep[];
  allAffectedKeys: string[];
  doomedPieceIds: string[];
  damagedPieceIds: string[];
  kingInDanger: boolean;
  coreCount: number;
}

const CHAIN_STAGGER_MS = 120;

export function getBlastFootprint(center: Coord, isOvercharged: boolean): Coord[] {
  const tiles: Coord[] = [];
  for (let dx = -1; dx <= 1; dx += 1) {
    for (let dy = -1; dy <= 1; dy += 1) {
      const x = center.x + dx;
      const y = center.y + dy;
      if (inBounds(x, y)) {
        tiles.push({ x, y });
      }
    }
  }

  if (isOvercharged) {
    const crossTips: ReadonlyArray<[number, number]> = [
      [0, 2],
      [0, -2],
      [2, 0],
      [-2, 0],
    ];
    for (const [dx, dy] of crossTips) {
      const x = center.x + dx;
      const y = center.y + dy;
      if (inBounds(x, y)) {
        tiles.push({ x, y });
      }
    }
  }

  return tiles;
}

function shouldAttackerSurvive(
  state: GameState,
  attacker: Piece,
): { survives: boolean } {
  // Player buffs and attacker survival modes NEVER apply to enemy pieces
  if (attacker.team !== 'player') {
    return { survives: false };
  }
  // Player King NEVER takes damage from a capture detonation (or chain) that it initiates
  if (attacker.type === 'king') {
    return { survives: true };
  }
  if (state.blastMode === 'blast_proof_attacker') {
    return { survives: true };
  }
  if (
    attacker.type === 'knight' &&
    hasModifier(state.activeModifiers, 'blast_proof_knights')
  ) {
    return { survives: true };
  }
  return { survives: false };
}

export function resolveDetonation(
  state: GameState,
  attackerId: string,
  targetCoord: Coord,
): DetonationResult {
  let pieces = clonePieces(state.pieces);
  const hazards: Record<string, TileHazard> = { ...state.hazards };
  let kingShieldUsed = state.kingBlastShieldUsed;

  const attacker = pieces.find((p) => p.id === attackerId);
  if (!attacker) {
    return {
      nextPieces: pieces,
      nextHazards: hazards,
      steps: [],
      nextKingShieldUsed: kingShieldUsed,
      killedEnemiesCount: 0,
      killedPlayersCount: 0,
      bonusScore: 0,
      refundedPiece: null,
    };
  }

  const attackerTeam = attacker.team;
  const isPlayerInitiated = attackerTeam === 'player';
  const isOvercharged =
    isPlayerInitiated && hasModifier(state.activeModifiers, 'overcharge');
  const hasShrapnel =
    isPlayerInitiated && hasModifier(state.activeModifiers, 'shrapnel');
  const hasAegisKing = hasModifier(state.activeModifiers, 'blast_proof_king');

  const attackerOrigin = { ...attacker.pos };

  // Move attacker onto targetCoord first (the target occupant is also at targetCoord and will be hit by blast)
  attacker.pos = { ...targetCoord };

  const attackerSurvival = shouldAttackerSurvive(state, attacker);

  interface QueueItem {
    center: Coord;
    depth: number;
    useOvercharge: boolean;
  }

  const queue: QueueItem[] = [
    { center: { ...targetCoord }, depth: 0, useOvercharge: isOvercharged },
  ];
  const consumedCores = new Set<string>();

  // If the capture itself happens on a volatile core tile, consume it as the initial blast rather than double-triggering on the exact same square
  const targetKey = coordKey(targetCoord);
  if (hazards[targetKey] === 'volatile_core') {
    consumedCores.add(targetKey);
    hazards[targetKey] = 'crater';
  }

  const steps: DetonationStep[] = [];
  let chainCounter = 0;
  let killedEnemiesCount = 0;
  let killedPlayersCount = 0;
  let kingShieldActivatedThisChain = false;

  while (queue.length > 0) {
    const current = queue.shift()!;
    chainCounter += 1;

    const baseTiles = getBlastFootprint(current.center, current.useOvercharge);
    const affectedTileMap = new Map<string, Coord>();
    for (const t of baseTiles) {
      affectedTileMap.set(coordKey(t), t);
    }

    const destroyedIds: string[] = [];
    const damagedIds: string[] = [];
    const triggeredCoreCoords: Coord[] = [];
    const shrapnelOrigins: Coord[] = [];

    const applyDamageAtTile = (tile: Coord) => {
      const occupants = pieces.filter((p) => sameCoord(p.pos, tile));
      for (const piece of occupants) {
        // Player King is NEVER damaged or killed by ANY player-initiated capture explosion
        // (whether initiated by the King or by another friendly piece, across all chained cores!)
        if (isPlayerInitiated && piece.team === 'player' && piece.type === 'king') {
          continue;
        }

        // Initiating attacker survives its own capture blast & triggered chain when immune
        // (Player King always; Iron Knights; or Blast-Proof Attacker mode).
        // Non-initiating pieces (including friendly Knights) ALWAYS take full blast damage!
        if (piece.id === attackerId && attackerSurvival.survives) {
          continue;
        }

        // Aegis King protects Player King from 1 enemy indirect blast chain per floor
        // (direct enemy capture onto the King's own square remains lethal; once triggered,
        // Aegis shields the King for every subsequent step of that same enemy chain!)
        const isDirectEnemyKingCapture =
          !isPlayerInitiated &&
          current.depth === 0 &&
          sameCoord(tile, current.center);
        if (
          piece.team === 'player' &&
          piece.type === 'king' &&
          !isDirectEnemyKingCapture &&
          hasAegisKing &&
          (!kingShieldUsed || kingShieldActivatedThisChain)
        ) {
          if (!kingShieldActivatedThisChain) {
            kingShieldUsed = true;
            kingShieldActivatedThisChain = true;
            damagedIds.push(piece.id);
          }
          continue;
        }

        // Indirect blast shield
        if (piece.shielded && !sameCoord(tile, current.center)) {
          piece.shielded = false;
          damagedIds.push(piece.id);
          continue;
        }

        // Enemy pieces initiating a capture ALWAYS detonate completely (never surviving their own blast with armor!)
        const isEnemySelfDetonation = !isPlayerInitiated && piece.id === attackerId;
        // Player King initiating a direct capture shatters ALL shields and armor on the target piece,
        // preventing unwinnable King-vs-Armored-Piece standoffs!
        const isDirectPlayerKingStrike =
          isPlayerInitiated &&
          attacker.type === 'king' &&
          current.depth === 0 &&
          sameCoord(tile, current.center) &&
          piece.team === 'enemy';
        if (isDirectPlayerKingStrike) {
          piece.shielded = false;
        }
        // Direct player capture right onto an Armored Enemy Queen pierces her shield (2 dmg),
        // while indirect 3x3 splashes still crack 1 HP at a time
        const isDirectPlayerQueenStrike =
          isPlayerInitiated &&
          current.depth === 0 &&
          sameCoord(tile, current.center) &&
          piece.team === 'enemy' &&
          piece.type === 'queen';

        const damage =
          isEnemySelfDetonation || isDirectPlayerKingStrike
            ? piece.hp
            : isDirectPlayerQueenStrike
              ? 2
              : 1;

        piece.hp -= damage;
        if (piece.hp <= 0) {
          destroyedIds.push(piece.id);
          if (piece.team === 'enemy') {
            killedEnemiesCount += 1;
            if (hasShrapnel) {
              shrapnelOrigins.push({ ...piece.pos });
            }
          } else {
            killedPlayersCount += 1;
          }
        } else {
          damagedIds.push(piece.id);
        }
      }
    };

    for (const tile of baseTiles) {
      applyDamageAtTile(tile);
    }

    // Remove pieces destroyed by primary blast before applying shrapnel so we don't double-kill
    if (destroyedIds.length > 0) {
      const deadSet = new Set(destroyedIds);
      pieces = pieces.filter((p) => !deadSet.has(p.id));
    }

    // Apply Shrapnel: for every enemy killed in this blast, damage 1 tile behind it (+y)
    if (hasShrapnel && shrapnelOrigins.length > 0) {
      const shrapnelDestroyed: string[] = [];
      for (const origin of shrapnelOrigins) {
        const behind: Coord = { x: origin.x, y: origin.y + 1 };
        if (!inBounds(behind.x, behind.y)) continue;
        const bKey = coordKey(behind);
        if (!affectedTileMap.has(bKey)) {
          affectedTileMap.set(bKey, behind);
          const occupants = pieces.filter((p) => sameCoord(p.pos, behind));
          for (const piece of occupants) {
            if (isPlayerInitiated && piece.team === 'player' && piece.type === 'king') {
              continue;
            }
            if (piece.id === attackerId && attackerSurvival.survives) {
              continue;
            }
            if (
              piece.team === 'player' &&
              piece.type === 'king' &&
              hasAegisKing &&
              (!kingShieldUsed || kingShieldActivatedThisChain)
            ) {
              if (!kingShieldActivatedThisChain) {
                kingShieldUsed = true;
                kingShieldActivatedThisChain = true;
                damagedIds.push(piece.id);
              }
              continue;
            }
            piece.hp -= 1;
            if (piece.hp <= 0) {
              shrapnelDestroyed.push(piece.id);
              destroyedIds.push(piece.id);
              if (piece.team === 'enemy') killedEnemiesCount += 1;
              else killedPlayersCount += 1;
            } else {
              damagedIds.push(piece.id);
            }
          }
        }
      }
      if (shrapnelDestroyed.length > 0) {
        const deadSet = new Set(shrapnelDestroyed);
        pieces = pieces.filter((p) => !deadSet.has(p.id));
      }
    }

    // Check Volatile Cores across all affected tiles (including shrapnel tiles!)
    const allAffectedTiles = Array.from(affectedTileMap.values());
    for (const tile of allAffectedTiles) {
      const key = coordKey(tile);
      if (hazards[key] === 'volatile_core' && !consumedCores.has(key)) {
        consumedCores.add(key);
        hazards[key] = 'crater';
        triggeredCoreCoords.push({ ...tile });
        queue.push({
          center: { ...tile },
          depth: current.depth + 1,
          useOvercharge: false, // Volatile Cores always detonate in crisp 3x3
        });
      } else {
        hazards[key] = 'crater';
      }
    }

    steps.push({
      center: { ...current.center },
      affectedTiles: allAffectedTiles,
      destroyedPieceIds: destroyedIds,
      damagedPieceIds: damagedIds,
      triggeredCoreCoords,
      delayMs: current.depth * CHAIN_STAGGER_MS,
      chainIndex: chainCounter,
    });
  }

  // Prevent overlapping pieces: if attacker survived (e.g. Iron Knights / Blast-Proof Attacker / Aegis King)
  // AND an Armored target on targetCoord also survived with remaining HP, recoil attacker back to its origin square!
  const survivingAttacker = pieces.find((p) => p.id === attackerId);
  if (survivingAttacker) {
    const otherOnTarget = pieces.find(
      (p) => p.id !== attackerId && sameCoord(p.pos, targetCoord),
    );
    if (otherOnTarget) {
      const originBlocked = pieces.some(
        (p) => p.id !== attackerId && sameCoord(p.pos, attackerOrigin),
      );
      if (!originBlocked) {
        survivingAttacker.pos = { ...attackerOrigin };
      }
    } else if (
      survivingAttacker.type === 'pawn' &&
      ((survivingAttacker.team === 'player' && survivingAttacker.pos.y === 7) ||
        (survivingAttacker.team === 'enemy' && survivingAttacker.pos.y === 0))
    ) {
      survivingAttacker.type = 'queen';
    }
  }

  // Score calculation: 100 per enemy killed * chain multiplier
  const chainMultiplier = Math.max(1, steps.length);
  const bonusScore = killedEnemiesCount * 100 * chainMultiplier;

  // Recycler modifier: 3+ enemy kills in a single chain refunds a Pawn or Knight to Reserve
  let refundedPiece: PieceType | null = null;
  if (
    isPlayerInitiated &&
    hasModifier(state.activeModifiers, 'recycler') &&
    killedEnemiesCount >= 3
  ) {
    refundedPiece = killedEnemiesCount >= 4 ? 'knight' : 'pawn';
  }

  return {
    nextPieces: pieces,
    nextHazards: hazards,
    steps,
    nextKingShieldUsed: kingShieldUsed,
    killedEnemiesCount,
    killedPlayersCount,
    bonusScore,
    refundedPiece,
  };
}

export function previewDetonation(
  state: GameState,
  attackerId: string,
  targetCoord: Coord,
): DetonationPreview {
  const result = resolveDetonation(state, attackerId, targetCoord);
  const tileKeys = new Set<string>();
  const doomed = new Set<string>();
  const damaged = new Set<string>();
  let coreCount = 0;

  for (const step of result.steps) {
    for (const t of step.affectedTiles) {
      tileKeys.add(coordKey(t));
    }
    for (const id of step.destroyedPieceIds) {
      doomed.add(id);
    }
    for (const id of step.damagedPieceIds) {
      damaged.add(id);
    }
    coreCount += step.triggeredCoreCoords.length;
  }

  const playerKing = state.pieces.find(
    (p) => p.team === 'player' && p.type === 'king',
  );
  const kingInDanger = Boolean(playerKing && doomed.has(playerKing.id));

  return {
    steps: result.steps,
    allAffectedKeys: Array.from(tileKeys),
    doomedPieceIds: Array.from(doomed),
    damagedPieceIds: Array.from(damaged),
    kingInDanger,
    coreCount,
  };
}
