import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseEnemyMove, runEnemyTurn } from '../ai';
import { getBlastFootprint, previewDetonation, resolveDetonation } from '../detonation';
import { generateFloor } from '../floorGen';
import {
  applyDraftModifier,
  createInitialState,
  executeDeployReserve,
  executePlayerMove,
  restartRun,
} from '../game';
import { getLegalMoves, getValidDeployCoords } from '../moves';
import { type GameState, type Piece, coordKey } from '../types';

function makeTestState(overrides: Partial<GameState> = {}): GameState {
  return {
    phase: 'playing',
    floor: 1,
    stageName: 'Test Stage',
    turn: 1,
    score: 0,
    seed: 42,
    blastMode: 'kamikaze',
    pieces: [],
    hazards: {},
    reserve: [],
    activeModifiers: [],
    draftOptions: [],
    lastDetonationChain: [],
    kingBlastShieldUsed: false,
    enemiesKilledTotal: 0,
    maxChainThisRun: 0,
    floorClearedCount: 0,
    ...overrides,
  };
}

function makePiece(
  id: string,
  team: 'player' | 'enemy',
  type: Piece['type'],
  x: number,
  y: number,
  hp = 1,
): Piece {
  return { id, team, type, pos: { x, y }, hp, maxHp: hp };
}

test('all 6 chess piece movement rules on 8x8', () => {
  // Pawn forward + diagonal capture + Breach Pawn 2-step
  const pawnState = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_pawn', 'player', 'pawn', 3, 2),
      makePiece('e_pawn_diag', 'enemy', 'pawn', 4, 3),
    ],
  });
  const pawnMoves = getLegalMoves(pawnState, 'p_pawn');
  assert.equal(pawnMoves.length, 2);
  assert.ok(pawnMoves.some((m) => m.to.x === 3 && m.to.y === 3 && !m.isCapture));
  assert.ok(pawnMoves.some((m) => m.to.x === 4 && m.to.y === 3 && m.isCapture));

  const breachState = makeTestState({
    ...pawnState,
    activeModifiers: ['kamikaze_pawn'],
  });
  const breachMoves = getLegalMoves(breachState, 'p_pawn');
  assert.ok(breachMoves.some((m) => m.to.x === 3 && m.to.y === 4 && !m.isCapture));

  // Knight L-jumps (8 moves from center)
  const knightState = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_knight', 'player', 'knight', 4, 4),
    ],
  });
  assert.equal(getLegalMoves(knightState, 'p_knight').length, 8);

  // Rook blocked by friendly and capturing enemy
  const rookState = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_rook', 'player', 'rook', 3, 3),
      makePiece('p_block', 'player', 'pawn', 3, 5),
      makePiece('e_target', 'enemy', 'pawn', 5, 3),
    ],
  });
  const rookMoves = getLegalMoves(rookState, 'p_rook');
  assert.ok(!rookMoves.some((m) => m.to.x === 3 && m.to.y >= 5));
  assert.ok(rookMoves.some((m) => m.to.x === 5 && m.to.y === 3 && m.isCapture));
  assert.ok(!rookMoves.some((m) => m.to.x === 6 && m.to.y === 3));

  // Bishop diagonals
  const bishopState = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_bishop', 'player', 'bishop', 3, 3),
    ],
  });
  assert.equal(getLegalMoves(bishopState, 'p_bishop').length, 12); // (0,0) occupied by friendly king

  // Queen combines rook + bishop (from (3,3) on empty board = 27)
  const queenState = makeTestState({
    pieces: [makePiece('p_queen', 'player', 'queen', 3, 3)],
  });
  assert.equal(getLegalMoves(queenState, 'p_queen').length, 27);

  // King can always initiate captures in default kamikaze mode (no self-damage on own capture!)
  const kingState = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 4, 4),
      makePiece('e_adj', 'enemy', 'pawn', 4, 5),
    ],
  });
  const kingMovesKamikaze = getLegalMoves(kingState, 'p_king');
  assert.ok(kingMovesKamikaze.some((m) => m.to.x === 4 && m.to.y === 5 && m.isCapture));
});

test('3x3 blast footprint clamps cleanly at board corners and expands with Overcharge', () => {
  const corner = getBlastFootprint({ x: 0, y: 0 }, false);
  assert.equal(corner.length, 4);

  const center = getBlastFootprint({ x: 4, y: 4 }, false);
  assert.equal(center.length, 9);

  const overcharged = getBlastFootprint({ x: 4, y: 4 }, true);
  assert.equal(overcharged.length, 13);
  assert.ok(overcharged.some((c) => c.x === 4 && c.y === 6));
  assert.ok(overcharged.some((c) => c.x === 6 && c.y === 4));
});

test('recursive multi-core chain detonation resolves with 120ms staggers and no infinite loops', () => {
  const state = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_rook', 'player', 'rook', 2, 1),
      makePiece('e_1', 'enemy', 'pawn', 2, 3),
      makePiece('e_2', 'enemy', 'pawn', 4, 4),
      makePiece('e_3', 'enemy', 'pawn', 6, 4),
    ],
    hazards: {
      // Adjacent cores that overlap each other's 3x3 zones (would infinite loop without visited tracking)
      [coordKey({ x: 3, y: 3 })]: 'volatile_core',
      [coordKey({ x: 4, y: 3 })]: 'volatile_core',
      [coordKey({ x: 5, y: 4 })]: 'volatile_core',
    },
  });

  const preview = previewDetonation(state, 'p_rook', { x: 2, y: 3 });
  assert.equal(preview.steps.length, 4); // Initial + 3 chained cores
  assert.equal(preview.steps[0].delayMs, 0);
  assert.equal(preview.steps[1].delayMs, 120);
  assert.equal(preview.steps[2].delayMs, 240);
  assert.equal(preview.steps[3].delayMs, 360);
  assert.ok(preview.doomedPieceIds.includes('e_1'));
  assert.ok(preview.doomedPieceIds.includes('e_2'));
  assert.ok(preview.doomedPieceIds.includes('e_3'));
  assert.ok(preview.doomedPieceIds.includes('p_rook')); // Kamikaze destroys attacker

  const resolved = resolveDetonation(state, 'p_rook', { x: 2, y: 3 });
  assert.equal(resolved.killedEnemiesCount, 3);
  assert.equal(resolved.nextHazards[coordKey({ x: 3, y: 3 })], 'crater');
  assert.equal(resolved.nextHazards[coordKey({ x: 5, y: 4 })], 'crater');
});

test('modifiers: Iron Knights, Aegis King, Shrapnel, Recycler, and Armored 2-HP enemies', () => {
  // Iron Knights survive own capture blast
  const knightState = makeTestState({
    activeModifiers: ['blast_proof_knights', 'recycler'],
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_knight', 'player', 'knight', 2, 2),
      makePiece('e_1', 'enemy', 'pawn', 3, 4),
      makePiece('e_2', 'enemy', 'pawn', 4, 4),
      makePiece('e_3', 'enemy', 'pawn', 2, 4),
      makePiece('e_armored', 'enemy', 'knight', 3, 5, 2),
    ],
  });

  const det = resolveDetonation(knightState, 'p_knight', { x: 3, y: 4 });
  assert.ok(det.nextPieces.some((p) => p.id === 'p_knight'));
  const armoredSurvivor = det.nextPieces.find((p) => p.id === 'e_armored');
  assert.ok(armoredSurvivor);
  assert.equal(armoredSurvivor!.hp, 1); // Took 1 of 2 HP
  assert.equal(det.killedEnemiesCount, 3);
  assert.equal(det.refundedPiece, 'pawn'); // Recycler refunded a pawn for 3 kills

  // Aegis King absorbs 1 enemy indirect splash chain (even across 2 overlapping blast steps!)
  const aegisState = makeTestState({
    activeModifiers: ['blast_proof_king'],
    pieces: [
      makePiece('p_king', 'player', 'king', 4, 2),
      makePiece('p_pawn', 'player', 'pawn', 4, 3),
      makePiece('e_rook', 'enemy', 'rook', 4, 6),
    ],
    hazards: {
      [coordKey({ x: 3, y: 3 })]: 'volatile_core', // Step 2 ALSO overlaps King at (4,2)!
    },
  });
  const aegisDet = resolveDetonation(aegisState, 'e_rook', { x: 4, y: 3 });
  assert.equal(aegisDet.steps.length, 2);
  assert.ok(
    aegisDet.nextPieces.some((p) => p.id === 'p_king'),
    'Aegis King must survive ALL steps of a single enemy splash chain',
  );
  assert.equal(aegisDet.nextKingShieldUsed, true);

  // Shrapnel damages +y tile behind killed enemy and triggers a volatile core there
  const shrapnelState = makeTestState({
    activeModifiers: ['shrapnel'],
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_rook', 'player', 'rook', 4, 1),
      makePiece('e_1', 'enemy', 'pawn', 4, 3),
      makePiece('e_far', 'enemy', 'pawn', 4, 6),
    ],
    hazards: {
      // At (4, 5), just outside 3x3 around (4,3), wait: enemy is at (4,4) so behind is (4,5)!
      [coordKey({ x: 4, y: 5 })]: 'volatile_core',
    },
  });
  // Place an enemy at (4,4) inside 3x3 of (4,3); shrapnel hits (4,5) core which hits (4,6)!
  shrapnelState.pieces.push(makePiece('e_mid', 'enemy', 'pawn', 4, 4));
  const shrapDet = resolveDetonation(shrapnelState, 'p_rook', { x: 4, y: 3 });
  assert.equal(shrapDet.steps.length, 2);
  assert.equal(shrapDet.killedEnemiesCount, 3);
});

test('Enemy AI priority: King kill > favorable capture > Manhattan closing', () => {
  // Priority 1: Capture Player King
  const killKingState = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 4, 0),
      makePiece('p_pawn', 'player', 'pawn', 2, 2),
      makePiece('e_rook', 'enemy', 'rook', 4, 5),
    ],
  });
  const move1 = chooseEnemyMove(killKingState, killKingState.pieces[2]);
  assert.ok(move1);
  assert.deepEqual(move1!.to, { x: 4, y: 0 });
  assert.equal(move1!.isCapture, true);

  // Priority 3: Close Manhattan distance toward King when no captures; tie-break toward center files (3..4)
  const approachState = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 4, 0),
      makePiece('e_rook', 'enemy', 'rook', 1, 3),
    ],
  });
  const move3 = chooseEnemyMove(approachState, approachState.pieces[1]);
  assert.ok(move3);
  assert.equal(move3!.isCapture, false);
  // Both (1,0) and (4,3) have Manhattan distance 3 to King (4,0); tie-break prefers center file x=4
  assert.deepEqual(move3!.to, { x: 4, y: 3 });

  // Enemy capturing Player King sets gameover
  const turnRes = runEnemyTurn(killKingState);
  assert.equal(turnRes.nextState.phase, 'gameover');
});

test('full floor clear -> draft -> modifier application -> reserve deploy -> instant restart', () => {
  const clearableState = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_rook', 'player', 'rook', 4, 1),
      makePiece('e_last', 'enemy', 'pawn', 4, 4),
    ],
    reserve: ['knight'],
  });

  // Deploy reserve adjacent to King
  const deployCoords = getValidDeployCoords(clearableState);
  assert.equal(deployCoords.length, 3); // (0,1), (1,0), (1,1)
  const afterDeploy = executeDeployReserve(clearableState, 0, { x: 1, y: 0 });
  assert.equal(afterDeploy.nextState.reserve.length, 0);
  assert.ok(
    afterDeploy.nextState.pieces.some(
      (p) => p.team === 'player' && p.type === 'knight' && p.pos.x === 1 && p.pos.y === 0,
    ),
  );

  // Clear last enemy -> enters draft phase with 3 distinct options
  const afterClear = executePlayerMove(clearableState, 'p_rook', { x: 4, y: 4 });
  assert.equal(afterClear.nextState.phase, 'draft');
  assert.equal(afterClear.nextState.draftOptions.length, 3);
  assert.equal(new Set(afterClear.nextState.draftOptions).size, 3);

  // Pick first draft option -> advances to Floor 2
  const chosenMod = afterClear.nextState.draftOptions[0];
  const floor2 = applyDraftModifier(afterClear.nextState, chosenMod);
  assert.equal(floor2.phase, 'playing');
  assert.equal(floor2.floor, 2);
  assert.ok(floor2.activeModifiers.includes(chosenMod));

  // Instant restart resets to Floor 1
  const restarted = restartRun(floor2);
  assert.equal(restarted.phase, 'playing');
  assert.equal(restarted.floor, 1);
  assert.equal(restarted.score, 0);
  assert.equal(restarted.activeModifiers.length, 0);
});

test('all 15 curated stages plus Endless Abyss floors 16..18 guarantee turn-1 King safety', () => {
  for (let floor = 1; floor <= 18; floor += 1) {
    const gen = generateFloor(floor, [], ['pawn'], ['extra_cores'], 9001);
    assert.ok(gen.stageName.length > 0, `Floor ${floor} must have a stage name`);
    const king = gen.pieces.find((p) => p.team === 'player' && p.type === 'king');
    assert.ok(king, `Floor ${floor} must spawn a Player King`);
    const enemies = gen.pieces.filter((p) => p.team === 'enemy');
    assert.ok(enemies.length >= 4, `Floor ${floor} must spawn enemies`);

    const probe = makeTestState({
      floor,
      stageName: gen.stageName,
      pieces: gen.pieces,
      hazards: gen.hazards,
    });
    for (const enemy of enemies) {
      const moves = getLegalMoves(probe, enemy.id);
      for (const m of moves) {
        if (!m.isCapture) continue;
        assert.ok(
          m.capturedPieceId !== king!.id,
          `Floor ${floor} (${gen.stageName}) enemy ${enemy.type} directly captures King on turn 1`,
        );
        const blast = previewDetonation(probe, enemy.id, m.to);
        assert.ok(
          !blast.kingInDanger,
          `Floor ${floor} (${gen.stageName}) enemy ${enemy.type} at (${enemy.pos.x},${enemy.pos.y}) blast-kills King via (${m.to.x},${m.to.y}) on turn 1`,
        );
      }
    }
  }

  // Boss & Final Boss checks
  const floor10 = createInitialState({ startFloor: 10, startInPlaying: true });
  assert.equal(floor10.stageName, 'Obsidian Queen');
  assert.ok(floor10.pieces.some((p) => p.team === 'enemy' && p.type === 'queen' && p.hp === 2));

  const floor15 = createInitialState({ startFloor: 15, startInPlaying: true });
  assert.equal(floor15.stageName, "Sovereign's Reckoning");
  assert.ok(floor15.pieces.some((p) => p.team === 'enemy' && p.type === 'queen' && p.hp === 2));

  // Initial state sanity check
  const init = createInitialState({ startInPlaying: true });
  assert.equal(init.floor, 1);
  assert.equal(init.phase, 'playing');
  assert.equal(Object.values(init.hazards).filter((h) => h === 'volatile_core').length, 2);
});

test('mechanics fixes: 1-enemy-per-turn, armored recoil (no stacking), pawn opening & promotion, and anti-softlock', () => {
  // 1. Only 1 enemy moves per enemy turn (no simultaneous board-wide swarm)
  const multiEnemyState = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 4, 0),
      makePiece('e_1', 'enemy', 'pawn', 1, 6),
      makePiece('e_2', 'enemy', 'pawn', 4, 5),
      makePiece('e_3', 'enemy', 'rook', 7, 7),
    ],
  });
  const enemyTurnRes = runEnemyTurn(multiEnemyState);
  assert.equal(enemyTurnRes.enemyActions.length, 1);

  // 2. Direct capture by an Iron Knight onto a 2-HP Armored Rook shatters ALL shields/armor immediately
  //    and the surviving Iron Knight takes the target square cleanly (no stacking)
  const armorClash = makeTestState({
    activeModifiers: ['blast_proof_knights'],
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_knight', 'player', 'knight', 2, 2),
      makePiece('e_boss', 'enemy', 'rook', 3, 4, 2),
    ],
  });
  const armorDet = resolveDetonation(armorClash, 'p_knight', { x: 3, y: 4 });
  const kAfter = armorDet.nextPieces.find((p) => p.id === 'p_knight');
  const bossAfter = armorDet.nextPieces.find((p) => p.id === 'e_boss');
  assert.ok(kAfter);
  assert.equal(bossAfter, undefined, 'Direct capture must shatter all armor and destroy the Rook immediately');
  assert.deepEqual(kAfter!.pos, { x: 3, y: 4 });

  // 3. Pawn 2-square opening from rank 1 AND automatic promotion to Queen on rank 7
  const homePawnState = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_home', 'player', 'pawn', 3, 1),
      makePiece('p_promo', 'player', 'pawn', 5, 6),
      makePiece('e_far', 'enemy', 'pawn', 7, 6),
    ],
  });
  const homeMoves = getLegalMoves(homePawnState, 'p_home');
  assert.ok(homeMoves.some((m) => m.to.x === 3 && m.to.y === 3 && !m.isCapture));

  const afterPromo = executePlayerMove(homePawnState, 'p_promo', { x: 5, y: 7 });
  const promoted = afterPromo.nextState.pieces.find((p) => p.id === 'p_promo');
  assert.ok(promoted);
  assert.equal(promoted!.type, 'queen');

  // 4. Anti-softlock: sacrificing the last non-king piece with empty reserve grants 1 emergency Pawn
  const softlockState = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_rook', 'player', 'rook', 4, 2),
      makePiece('e_near', 'enemy', 'pawn', 4, 5),
      makePiece('e_far', 'enemy', 'pawn', 7, 7),
    ],
    reserve: [],
  });
  const afterSac = executePlayerMove(softlockState, 'p_rook', { x: 4, y: 5 });
  assert.equal(afterSac.nextState.phase, 'playing');
  assert.deepEqual(afterSac.nextState.reserve, ['pawn']);
});

test('stage transitions always restore full Strike Squad, preserve promoted Queens, and spawn every curated enemy with zero overlaps', () => {
  // 1. Advancing from Floor 1 -> Floor 2 after sacrificing all non-king pieces STILL starts Floor 2 with full Strike Squad (5 player pieces)
  const floor1Start = createInitialState({ startInPlaying: true, startFloor: 1, seed: 777 });
  assert.equal(floor1Start.pieces.filter((p) => p.team === 'player').length, 4); // King + Knight + Rook + Pawn

  // Simulate clearing Floor 1 where ONLY the King survived
  const kingOnlyDraft: GameState = {
    ...floor1Start,
    phase: 'draft',
    pieces: floor1Start.pieces.filter((p) => p.team === 'player' && p.type === 'king'),
    draftOptions: ['overcharge', 'shrapnel', 'extra_cores'],
  };
  const floor2FromRun = applyDraftModifier(kingOnlyDraft, 'overcharge');
  const floor2Fresh = createInitialState({ startInPlaying: true, startFloor: 2, seed: 777 });

  const runPlayerTypes = floor2FromRun.pieces
    .filter((p) => p.team === 'player')
    .map((p) => p.type)
    .sort();
  const freshPlayerTypes = floor2Fresh.pieces
    .filter((p) => p.team === 'player')
    .map((p) => p.type)
    .sort();
  assert.deepEqual(runPlayerTypes, freshPlayerTypes);
  assert.equal(runPlayerTypes.length, 5); // King + Rook + Knight + Pawn + Bishop

  // 2. Surviving promoted Queen carries over into the next stage
  const queenCarry = generateFloor(
    3,
    [
      makePiece('p_king', 'player', 'king', 4, 0),
      makePiece('p_queen', 'player', 'queen', 4, 7),
    ],
    ['pawn'],
    [],
    555,
  );
  assert.ok(
    queenCarry.pieces.some((p) => p.team === 'player' && p.type === 'queen'),
    'Promoted Queen must carry over into the next stage',
  );
  assert.equal(queenCarry.pieces.filter((p) => p.team === 'player').length, 5);

  // 3. Every curated stage 1..15 spawns full player squad, full enemy squad (matching stage count), and zero overlapping squares
  const expectedEnemyCounts = [4, 5, 5, 6, 6, 6, 6, 7, 7, 7, 8, 8, 8, 8, 9];
  for (let floor = 1; floor <= 15; floor += 1) {
    const gen = generateFloor(floor, [makePiece('p_k', 'player', 'king', 4, 0)], ['pawn'], ['extra_cores'], 2025 + floor);
    const players = gen.pieces.filter((p) => p.team === 'player');
    const enemies = gen.pieces.filter((p) => p.team === 'enemy');
    const minExpectedPlayers = floor === 1 ? 4 : floor <= 5 ? 5 : 6;

    assert.ok(
      players.length >= minExpectedPlayers,
      `Floor ${floor} expected >= ${minExpectedPlayers} player pieces, got ${players.length}`,
    );
    assert.equal(
      enemies.length,
      expectedEnemyCounts[floor - 1],
      `Floor ${floor} expected ${expectedEnemyCounts[floor - 1]} enemies, got ${enemies.length}`,
    );

    const coords = gen.pieces.map((p) => coordKey(p.pos));
    assert.equal(
      new Set(coords).size,
      coords.length,
      `Floor ${floor} had overlapping piece coordinates!`,
    );
  }
});

test('King initiated capture takes zero damage across chains (ending Rook-vs-King loops) while non-immune Knights always explode in blast radii', () => {
  // 1. King vs chasing Rook endgame: King captures adjacent Rook, triggers 3x3 + Volatile Core chain, survives intact and clears floor!
  const rookVsKing = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 4, 3),
      makePiece('e_rook', 'enemy', 'rook', 4, 4),
      makePiece('e_support', 'enemy', 'pawn', 6, 4),
    ],
    hazards: {
      [coordKey({ x: 5, y: 4 })]: 'volatile_core',
    },
  });
  const preview = previewDetonation(rookVsKing, 'p_king', { x: 4, y: 4 });
  assert.equal(preview.kingInDanger, false);
  assert.equal(preview.steps.length, 2); // Initial 3x3 + chained Volatile Core!
  assert.ok(!preview.doomedPieceIds.includes('p_king'));

  const res = executePlayerMove(rookVsKing, 'p_king', { x: 4, y: 4 });
  assert.equal(res.nextState.phase, 'draft'); // Floor cleared cleanly!
  const kingAfter = res.nextState.pieces.find((p) => p.id === 'p_king');
  assert.ok(kingAfter);
  assert.equal(kingAfter!.hp, 1);
  assert.deepEqual(kingAfter!.pos, { x: 4, y: 4 });

  // 2. King initiating a direct capture deletes ALL shields & armor on the target piece and destroys it outright,
  //    while an indirect armored enemy on the blast edge still takes normal 1 HP damage
  const kingVsArmored = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 4, 3),
      { ...makePiece('e_armored_rook', 'enemy', 'rook', 4, 4, 3), shielded: true },
      makePiece('e_side_armor', 'enemy', 'knight', 5, 4, 2),
    ],
  });
  const armoredDet = resolveDetonation(kingVsArmored, 'p_king', { x: 4, y: 4 });
  const kingAfterShatter = armoredDet.nextPieces.find((p) => p.id === 'p_king');
  const rookAfterShatter = armoredDet.nextPieces.find((p) => p.id === 'e_armored_rook');
  const sideArmorAfter = armoredDet.nextPieces.find((p) => p.id === 'e_side_armor');
  assert.ok(kingAfterShatter, 'King must survive its own shield-shattering capture');
  assert.equal(kingAfterShatter!.hp, 1);
  assert.deepEqual(kingAfterShatter!.pos, { x: 4, y: 4 });
  assert.equal(
    rookAfterShatter,
    undefined,
    'King direct capture must delete all shields/armor and destroy the target immediately',
  );
  assert.ok(sideArmorAfter, 'Indirect armored enemy on blast edge should still absorb 1 hit');
  assert.equal(sideArmorAfter!.hp, 1);

  // 3. Initiation is all that matters: ANY player-initiated capture (even a 2-step Volatile Core chain
  //    triggered by another friendly piece!) NEVER damages or kills the Player King, whereas an
  //    enemy-initiated splash blast DOES kill the Player King (unless Aegis King blocks it)!
  const friendlyDoubleBlastNearKing = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 4, 3),
      makePiece('p_rook', 'player', 'rook', 2, 4),
      makePiece('e_pawn', 'enemy', 'pawn', 4, 4),
    ],
    hazards: {
      [coordKey({ x: 3, y: 4 })]: 'volatile_core', // Triggers a 2nd overlapping blast on King at (4,3)!
    },
  });
  const kingSafeOnPlayerChain = resolveDetonation(friendlyDoubleBlastNearKing, 'p_rook', { x: 4, y: 4 });
  assert.equal(kingSafeOnPlayerChain.steps.length, 2);
  assert.ok(
    kingSafeOnPlayerChain.nextPieces.some((p) => p.id === 'p_king'),
    'Player King must NEVER die from any player-initiated capture or multi-step chain',
  );

  const enemySplashNoAegis = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 4, 3),
      makePiece('p_pawn', 'player', 'pawn', 4, 4),
      makePiece('e_rook', 'enemy', 'rook', 4, 7),
    ],
  });
  const enemySplashKillsKing = resolveDetonation(enemySplashNoAegis, 'e_rook', { x: 4, y: 4 });
  assert.ok(
    !enemySplashKillsKing.nextPieces.some((p) => p.id === 'p_king'),
    'Enemy-initiated splash blast must still kill Player King without Aegis King',
  );

  const enemySplashWithAegis = makeTestState({
    activeModifiers: ['blast_proof_king'],
    pieces: [
      makePiece('p_king', 'player', 'king', 4, 3),
      makePiece('p_pawn', 'player', 'pawn', 4, 4),
      makePiece('e_rook', 'enemy', 'rook', 4, 7),
    ],
  });
  const splashDet = resolveDetonation(enemySplashWithAegis, 'e_rook', { x: 4, y: 4 });
  assert.ok(splashDet.nextPieces.some((p) => p.id === 'p_king'));
  assert.equal(splashDet.nextKingShieldUsed, true);

  // 4. Player Knight standing inside ANY blast radius ALWAYS explodes (unless it is the attacking Iron Knight)
  // 4a. Friendly Knight in another ally's 3x3 blast (even when Iron Knights is active!)
  const knightInAllyBlast = makeTestState({
    activeModifiers: ['blast_proof_knights'],
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_knight', 'player', 'knight', 3, 4),
      makePiece('p_rook', 'player', 'rook', 4, 1),
      makePiece('e_1', 'enemy', 'pawn', 4, 4),
    ],
  });
  const allyBlastDet = resolveDetonation(knightInAllyBlast, 'p_rook', { x: 4, y: 4 });
  assert.ok(
    !allyBlastDet.nextPieces.some((p) => p.id === 'p_knight'),
    'Non-attacking Player Knight inside blast radius must explode even with Iron Knights',
  );

  // 4b. Friendly Knight in Kamikaze mode (no Iron Knights) explodes on its OWN capture
  const kamikazeKnight = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_knight', 'player', 'knight', 2, 3),
      makePiece('e_1', 'enemy', 'pawn', 4, 4),
    ],
  });
  const kamikazeDet = resolveDetonation(kamikazeKnight, 'p_knight', { x: 4, y: 4 });
  assert.ok(
    !kamikazeDet.nextPieces.some((p) => p.id === 'p_knight'),
    'Kamikaze Knight must explode on its own capture blast',
  );

  // 4c. Friendly Knight standing in a chained Volatile Core blast explodes cleanly
  const knightInChainBlast = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_rook', 'player', 'rook', 2, 1),
      makePiece('p_knight', 'player', 'knight', 5, 5),
      makePiece('e_1', 'enemy', 'pawn', 2, 4),
    ],
    hazards: {
      [coordKey({ x: 3, y: 4 })]: 'volatile_core',
      [coordKey({ x: 4, y: 4 })]: 'volatile_core',
    },
  });
  const chainDet = resolveDetonation(knightInChainBlast, 'p_rook', { x: 2, y: 4 });
  assert.ok(
    !chainDet.nextPieces.some((p) => p.id === 'p_knight'),
    'Player Knight inside a chained Volatile Core blast radius must explode',
  );

  // 4d. Iron Knight initiating a capture next to a Volatile Core survives its OWN entire chain
  const ironKnightChain = makeTestState({
    activeModifiers: ['blast_proof_knights'],
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_knight', 'player', 'knight', 2, 3),
      makePiece('e_1', 'enemy', 'pawn', 4, 4),
      makePiece('e_2', 'enemy', 'pawn', 6, 4),
    ],
    hazards: {
      [coordKey({ x: 5, y: 4 })]: 'volatile_core',
    },
  });
  const ironChainDet = resolveDetonation(ironKnightChain, 'p_knight', { x: 4, y: 4 });
  assert.ok(
    ironChainDet.nextPieces.some((p) => p.id === 'p_knight'),
    'Iron Knight initiating a capture must survive its own triggered chain',
  );
  assert.equal(ironChainDet.killedEnemiesCount, 2);
});

test('all player buffs and Blast-Proof Attacker mode apply ONLY to player pieces and NEVER to enemies', () => {
  // 1. Blast-Proof Attacker mode protects Player Rook/Knight, but Enemy Rook & Enemy Knight STILL explode on their captures!
  const blastProofModeEnemyCapture = makeTestState({
    blastMode: 'blast_proof_attacker',
    activeModifiers: [
      'blast_proof_knights',
      'blast_proof_king',
      'overcharge',
      'shrapnel',
      'kamikaze_pawn',
      'recycler',
    ],
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_pawn', 'player', 'pawn', 4, 3),
      makePiece('p_far_overcharge', 'player', 'pawn', 4, 1), // 2 tiles away (would die if enemy got Overcharge!)
      makePiece('e_rook', 'enemy', 'rook', 4, 6),
      makePiece('e_knight', 'enemy', 'knight', 2, 4),
    ],
  });

  // Enemy Rook captures player pawn at (4, 3): MUST die in its own blast and MUST NOT trigger Overcharge at (4, 1)!
  const enemyRookDet = resolveDetonation(blastProofModeEnemyCapture, 'e_rook', { x: 4, y: 3 });
  assert.ok(
    !enemyRookDet.nextPieces.some((p) => p.id === 'e_rook'),
    'Enemy Rook must NEVER receive Blast-Proof Attacker invulnerability',
  );
  assert.ok(
    enemyRookDet.nextPieces.some((p) => p.id === 'p_far_overcharge'),
    'Enemy Rook must NEVER receive player Overcharge blast expansion',
  );

  // Enemy Knight captures player pawn at (4, 3): MUST die even with Iron Knights + Blast-Proof Attacker active!
  const enemyKnightDet = resolveDetonation(blastProofModeEnemyCapture, 'e_knight', { x: 4, y: 3 });
  assert.ok(
    !enemyKnightDet.nextPieces.some((p) => p.id === 'e_knight'),
    'Enemy Knight must NEVER receive Iron Knights or Blast-Proof Attacker invulnerability',
  );

  // Meanwhile, Player Rook capturing Enemy Rook in Blast-Proof Attacker mode DOES survive!
  const playerRookMode = makeTestState({
    blastMode: 'blast_proof_attacker',
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_rook', 'player', 'rook', 4, 2),
      makePiece('e_rook', 'enemy', 'rook', 4, 6),
    ],
  });
  const playerRookDet = resolveDetonation(playerRookMode, 'p_rook', { x: 4, y: 6 });
  assert.ok(
    playerRookDet.nextPieces.some((p) => p.id === 'p_rook'),
    'Player Rook must survive its own capture when Blast-Proof Attacker is enabled',
  );
  assert.ok(!playerRookDet.nextPieces.some((p) => p.id === 'e_rook'));

  // 2. Enemy Pawns never get Breach Pawn 2-step move off non-home ranks
  const enemyPawnMidBoard = makeTestState({
    activeModifiers: ['kamikaze_pawn'],
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('e_pawn', 'enemy', 'pawn', 3, 5), // off home rank (y=6)
    ],
  });
  const enemyPawnMoves = getLegalMoves(enemyPawnMidBoard, 'e_pawn');
  assert.equal(enemyPawnMoves.length, 1);
  assert.deepEqual(enemyPawnMoves[0].to, { x: 3, y: 4 });
});

test('Armored Enemy Queens are balanced: direct player capture shatters 2-HP shield, indirect splash strips 1 HP, and enemy Queen dies on its own capture', () => {
  // 1. Direct player capture right onto a 2-HP Armored Queen kills her immediately (2 damage)
  const directQueenHit = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_rook', 'player', 'rook', 4, 1),
      makePiece('e_queen', 'enemy', 'queen', 4, 5, 2),
    ],
  });
  const directDet = resolveDetonation(directQueenHit, 'p_rook', { x: 4, y: 5 });
  assert.ok(
    !directDet.nextPieces.some((p) => p.id === 'e_queen'),
    'Direct capture onto a 2-HP Armored Queen must shatter her shield and destroy her',
  );

  // 2. Indirect 3x3 splash strips 1 HP (shield still resists 1 edge splash)
  const splashQueenHit = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_rook', 'player', 'rook', 3, 1),
      makePiece('e_pawn', 'enemy', 'pawn', 3, 5),
      makePiece('e_queen', 'enemy', 'queen', 4, 5, 2),
    ],
  });
  const splashDet = resolveDetonation(splashQueenHit, 'p_rook', { x: 3, y: 5 });
  const survivingQueen = splashDet.nextPieces.find((p) => p.id === 'e_queen');
  assert.ok(survivingQueen);
  assert.equal(survivingQueen!.hp, 1);

  // 3. Armored 2-HP Enemy Queen initiating a capture ALWAYS detonates and dies in her own blast
  const enemyQueenAttack = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_pawn', 'player', 'pawn', 4, 3),
      makePiece('e_queen', 'enemy', 'queen', 4, 7, 2),
    ],
  });
  const enemySelfDet = resolveDetonation(enemyQueenAttack, 'e_queen', { x: 4, y: 3 });
  assert.ok(
    !enemySelfDet.nextPieces.some((p) => p.id === 'e_queen'),
    'Armored Enemy Queen must die from her own capture detonation',
  );

  // 4. ANY direct capture strips ALL shields & armor (even a Pawn capturing a 3-HP shielded enemy),
  //    and enemy direct captures also shatter shields on player targets — shields ONLY block indirect blasts
  const pawnDirectVsHeavyShield = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      makePiece('p_pawn', 'player', 'pawn', 3, 4),
      { ...makePiece('e_tank', 'enemy', 'rook', 4, 5, 3), shielded: true },
      { ...makePiece('e_adj', 'enemy', 'pawn', 5, 5, 1), shielded: true },
    ],
  });
  const pawnDirectDet = resolveDetonation(pawnDirectVsHeavyShield, 'p_pawn', { x: 4, y: 5 });
  assert.equal(
    pawnDirectDet.nextPieces.find((p) => p.id === 'e_tank'),
    undefined,
    'Pawn direct capture must delete all shields/armor on target and destroy it immediately',
  );
  const adjShielded = pawnDirectDet.nextPieces.find((p) => p.id === 'e_adj');
  assert.ok(adjShielded, 'Adjacent shielded enemy must survive 1 indirect splash hit');
  assert.equal(adjShielded!.shielded, false);

  const enemyDirectVsShieldedPlayer = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 0, 0),
      { ...makePiece('p_rook', 'player', 'rook', 4, 4, 2), shielded: true },
      makePiece('e_rook', 'enemy', 'rook', 4, 7),
    ],
  });
  const enemyDirectDet = resolveDetonation(enemyDirectVsShieldedPlayer, 'e_rook', { x: 4, y: 4 });
  assert.equal(
    enemyDirectDet.nextPieces.find((p) => p.id === 'p_rook'),
    undefined,
    'Direct capture onto a shielded player piece must strip all shields and destroy it immediately',
  );
});

test('enemy captures exploding adjacent or via chain near Player King kill the King (gameover), while friendly blasts do not', () => {
  // 1. Enemy capturing adjacent friendly pawn blasts the Player King and triggers gameover
  const adjacentEnemyBlast = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 4, 2),
      makePiece('p_pawn', 'player', 'pawn', 4, 3),
      makePiece('e_rook', 'enemy', 'rook', 4, 7),
    ],
  });
  const enemyAdjRes = runEnemyTurn(adjacentEnemyBlast);
  assert.equal(enemyAdjRes.nextState.phase, 'gameover');
  assert.ok(!enemyAdjRes.nextState.pieces.some((p) => p.id === 'p_king'));

  // 2. Enemy capture triggering a Volatile Core chain next to Player King kills it (gameover)
  const chainedEnemyBlast = makeTestState({
    pieces: [
      makePiece('p_king', 'player', 'king', 4, 2),
      makePiece('p_pawn', 'player', 'pawn', 2, 3),
      makePiece('e_rook', 'enemy', 'rook', 2, 7),
    ],
    hazards: {
      [coordKey({ x: 3, y: 3 })]: 'volatile_core',
    },
  });
  const enemyChainRes = runEnemyTurn(chainedEnemyBlast);
  assert.equal(enemyChainRes.nextState.phase, 'gameover');
  assert.ok(!enemyChainRes.nextState.pieces.some((p) => p.id === 'p_king'));

  // 3. Once Aegis King is already spent, an enemy splash next to Player King kills it (gameover)
  const spentAegisState = makeTestState({
    activeModifiers: ['blast_proof_king'],
    kingBlastShieldUsed: true,
    pieces: [
      makePiece('p_king', 'player', 'king', 4, 2),
      makePiece('p_pawn', 'player', 'pawn', 4, 3),
      makePiece('e_rook', 'enemy', 'rook', 4, 7),
    ],
  });
  const spentAegisRes = runEnemyTurn(spentAegisState);
  assert.equal(spentAegisRes.nextState.phase, 'gameover');
  assert.ok(!spentAegisRes.nextState.pieces.some((p) => p.id === 'p_king'));
});





