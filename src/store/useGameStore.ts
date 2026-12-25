import { create } from 'zustand';
import { audio } from '../audio/synth';
import { type DetonationPreview, previewDetonation } from '../engine/detonation';
import {
  applyDraftModifier,
  createInitialState,
  executeDeployAction,
  executeEnemyPhase,
  executePlayerAction,
  restartRun,
} from '../engine/game';
import { getLegalMoves, getValidDeployCoords } from '../engine/moves';
import {
  type BlastRuleMode,
  type Coord,
  type GameState,
  type ModifierId,
  type MoveOption,
  type TurnEvent,
  sameCoord,
} from '../engine/types';

const STORAGE_KEY = 'volatile_chess_records_v1';
const RULES_SEEN_KEY = 'volatile_chess_rules_seen_v1';

function loadRulesSeen(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(RULES_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function saveRulesSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RULES_SEEN_KEY, '1');
  } catch {
    // Ignore storage quota errors
  }
}

interface PersistedRecords {
  bestFloor: number;
  bestScore: number;
  fastestClearSec: number | null;
}

function loadRecords(): PersistedRecords {
  if (typeof window === 'undefined') {
    return { bestFloor: 1, bestScore: 0, fastestClearSec: null };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bestFloor: 1, bestScore: 0, fastestClearSec: null };
    const parsed = JSON.parse(raw) as Partial<PersistedRecords>;
    return {
      bestFloor: typeof parsed.bestFloor === 'number' ? parsed.bestFloor : 1,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      fastestClearSec:
        typeof parsed.fastestClearSec === 'number' ? parsed.fastestClearSec : null,
    };
  } catch {
    return { bestFloor: 1, bestScore: 0, fastestClearSec: null };
  }
}

function saveRecords(records: PersistedRecords): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

export interface ChainCallout {
  id: number;
  text: string;
  subtext?: string;
  coord: Coord;
  chainIndex: number;
  createdAt: number;
}

export interface RunSnapshot {
  floor: number;
  score: number;
  enemiesKilled: number;
  maxChain: number;
  elapsedSec: number;
}

interface GameStore {
  game: GameState;
  turnActor: 'player' | 'enemy';
  selectedPieceId: string | null;
  selectedReserveIndex: number | null;
  hoveredCoord: Coord | null;
  legalMoves: MoveOption[];
  validDeployCoords: Coord[];
  blastPreview: DetonationPreview | null;
  activeEvents: TurnEvent[];
  eventBatchId: number;
  boardResetId: number;
  chainCallouts: ChainCallout[];
  muted: boolean;
  floorStartTimeMs: number;
  runStartTimeMs: number;
  lastFloorClearSec: number | null;
  endSnapshot: RunSnapshot | null;
  records: PersistedRecords;
  stageSelectOpen: boolean;
  launchMode: 'campaign' | 'endless';
  rulesOpen: boolean;
  rulesFirstTime: boolean;

  setStageSelectOpen: (open: boolean) => void;
  setLaunchMode: (mode: 'campaign' | 'endless') => void;
  openRules: () => void;
  dismissRules: () => void;
  startStage: (floor: number) => void;
  retryCurrentFloor: () => void;
  startGame: () => void;
  restart: () => void;
  returnToTitle: () => void;
  togglePause: () => void;
  toggleMute: () => void;
  setBlastMode: (mode: BlastRuleMode) => void;
  selectCoord: (coord: Coord) => void;
  hoverCoord: (coord: Coord | null) => void;
  selectReserve: (index: number) => void;
  clearSelection: () => void;
  pickDraft: (modifierId: ModifierId) => void;
  pushCallout: (callout: Omit<ChainCallout, 'id' | 'createdAt'>) => void;
  pruneCallouts: () => void;
}

let calloutSeq = 1;
let pendingOverlayTimer: number | null = null;
let pendingEnemyTimer: number | null = null;

function clearPendingTimers(): void {
  if (pendingOverlayTimer !== null) {
    window.clearTimeout(pendingOverlayTimer);
    pendingOverlayTimer = null;
  }
  if (pendingEnemyTimer !== null) {
    window.clearTimeout(pendingEnemyTimer);
    pendingEnemyTimer = null;
  }
}

function detectLaunchParams(): { autostart: boolean; startFloor: number } {
  if (typeof window === 'undefined') return { autostart: false, startFloor: 1 };
  const params = new URLSearchParams(window.location.search);
  const stageRaw = Number(params.get('stage'));
  const startFloor =
    Number.isFinite(stageRaw) && stageRaw >= 1 ? Math.floor(stageRaw) : 1;
  return {
    autostart: params.get('autostart') === '1' || params.has('stage'),
    startFloor,
  };
}

const initialLaunch = detectLaunchParams();
const initialRecords = loadRecords();

export const useGameStore = create<GameStore>((set, get) => ({
  game: createInitialState({
    startInPlaying: initialLaunch.autostart,
    startFloor: initialLaunch.startFloor,
  }),
  turnActor: 'player',
  selectedPieceId: null,
  selectedReserveIndex: null,
  hoveredCoord: null,
  legalMoves: [],
  validDeployCoords: [],
  blastPreview: null,
  activeEvents: [],
  eventBatchId: 0,
  boardResetId: 0,
  chainCallouts: [],
  muted: false,
  floorStartTimeMs: Date.now(),
  runStartTimeMs: Date.now(),
  lastFloorClearSec: null,
  endSnapshot: null,
  records: initialRecords,
  stageSelectOpen: false,
  launchMode: 'campaign',
  rulesOpen: false,
  rulesFirstTime: false,

  setStageSelectOpen: (open: boolean) => {
    audio.unlock();
    audio.playUiClick(open ? 1020 : 840);
    set({ stageSelectOpen: open });
  },

  setLaunchMode: (mode: 'campaign' | 'endless') => {
    audio.unlock();
    audio.playUiClick(mode === 'endless' ? 920 : 1040);
    set({ launchMode: mode });
  },

  openRules: () => {
    audio.unlock();
    audio.playUiClick(960);
    set({ rulesOpen: true, rulesFirstTime: false });
  },

  dismissRules: () => {
    audio.unlock();
    audio.playUiClick(1040);
    saveRulesSeen();
    const { game, rulesFirstTime } = get();
    const now = Date.now();
    const shouldResetTimer = rulesFirstTime && game.phase === 'playing' && game.turn === 1;
    set({
      rulesOpen: false,
      rulesFirstTime: false,
      ...(shouldResetTimer ? { floorStartTimeMs: now, runStartTimeMs: now } : {}),
    });
  },

  startStage: (floor: number) => {
    clearPendingTimers();
    audio.unlock();
    audio.playUiClick(980);
    const now = Date.now();
    const current = get().game;
    const nextGame = createInitialState({
      seed: ((current.seed + floor * 31) % 999983) + 1,
      blastMode: current.blastMode,
      startInPlaying: true,
      startFloor: floor,
    });
    const shouldShowRules = !loadRulesSeen();
    set({
      game: nextGame,
      turnActor: 'player',
      stageSelectOpen: false,
      rulesOpen: shouldShowRules,
      rulesFirstTime: shouldShowRules,
      selectedPieceId: null,
      selectedReserveIndex: null,
      hoveredCoord: null,
      legalMoves: [],
      validDeployCoords: [],
      blastPreview: null,
      activeEvents: [],
      eventBatchId: get().eventBatchId + 1,
      boardResetId: get().boardResetId + 1,
      chainCallouts: [],
      floorStartTimeMs: now,
      runStartTimeMs: now,
      lastFloorClearSec: null,
      endSnapshot: null,
    });
  },

  retryCurrentFloor: () => {
    const floor = get().endSnapshot?.floor ?? get().game.floor;
    get().startStage(Math.max(1, floor));
  },

  startGame: () => {
    if (get().launchMode === 'endless' && get().game.phase === 'title') {
      get().startStage(16);
      return;
    }
    clearPendingTimers();
    audio.unlock();
    audio.playUiClick(980);
    const now = Date.now();
    const current = get().game;
    const nextGame =
      current.phase === 'title'
        ? { ...current, phase: 'playing' as const }
        : restartRun(current);

    const shouldShowRules = !loadRulesSeen();
    set({
      game: nextGame,
      turnActor: 'player',
      stageSelectOpen: false,
      rulesOpen: shouldShowRules,
      rulesFirstTime: shouldShowRules,
      selectedPieceId: null,
      selectedReserveIndex: null,
      hoveredCoord: null,
      legalMoves: [],
      validDeployCoords: [],
      blastPreview: null,
      activeEvents: [],
      eventBatchId: get().eventBatchId + 1,
      boardResetId: get().boardResetId + 1,
      chainCallouts: [],
      floorStartTimeMs: now,
      runStartTimeMs: now,
      endSnapshot: null,
    });
  },

  restart: () => {
    clearPendingTimers();
    audio.unlock();
    audio.playUiClick(880);
    const now = Date.now();
    const nextGame = restartRun(get().game);
    set({
      game: nextGame,
      turnActor: 'player',
      stageSelectOpen: false,
      selectedPieceId: null,
      selectedReserveIndex: null,
      hoveredCoord: null,
      legalMoves: [],
      validDeployCoords: [],
      blastPreview: null,
      activeEvents: [],
      eventBatchId: get().eventBatchId + 1,
      boardResetId: get().boardResetId + 1,
      chainCallouts: [],
      floorStartTimeMs: now,
      runStartTimeMs: now,
      lastFloorClearSec: null,
      endSnapshot: null,
    });
  },

  returnToTitle: () => {
    clearPendingTimers();
    audio.playUiClick(740);
    const nextGame = createInitialState({
      blastMode: get().game.blastMode,
      startInPlaying: false,
    });
    set({
      game: nextGame,
      turnActor: 'player',
      stageSelectOpen: false,
      rulesOpen: false,
      rulesFirstTime: false,
      selectedPieceId: null,
      selectedReserveIndex: null,
      hoveredCoord: null,
      legalMoves: [],
      validDeployCoords: [],
      blastPreview: null,
      activeEvents: [],
      eventBatchId: get().eventBatchId + 1,
      boardResetId: get().boardResetId + 1,
      chainCallouts: [],
      endSnapshot: null,
    });
  },

  togglePause: () => {
    const { game } = get();
    if (game.phase === 'playing') {
      audio.playUiClick(780);
      set({
        game: { ...game, phase: 'paused' },
        selectedPieceId: null,
        selectedReserveIndex: null,
        legalMoves: [],
        validDeployCoords: [],
        blastPreview: null,
      });
    } else if (game.phase === 'paused') {
      audio.playUiClick(1040);
      set({ game: { ...game, phase: 'playing' } });
    }
  },

  toggleMute: () => {
    const next = !get().muted;
    audio.setMuted(next);
    if (!next) {
      audio.unlock();
      audio.playUiClick(1100);
    }
    set({ muted: next });
  },

  setBlastMode: (mode: BlastRuleMode) => {
    audio.playUiClick(1020);
    const { game, selectedPieceId, hoveredCoord } = get();
    const updatedGame: GameState = { ...game, blastMode: mode };
    const legalMoves = selectedPieceId ? getLegalMoves(updatedGame, selectedPieceId) : [];
    let blastPreview: DetonationPreview | null = null;
    if (selectedPieceId && hoveredCoord) {
      const cap = legalMoves.find((m) => m.isCapture && sameCoord(m.to, hoveredCoord));
      if (cap) {
        blastPreview = previewDetonation(updatedGame, selectedPieceId, hoveredCoord);
      }
    }
    set({
      game: updatedGame,
      legalMoves,
      blastPreview,
    });
  },

  clearSelection: () => {
    set({
      selectedPieceId: null,
      selectedReserveIndex: null,
      legalMoves: [],
      validDeployCoords: [],
      blastPreview: null,
    });
  },

  selectReserve: (index: number) => {
    audio.unlock();
    const { game, selectedReserveIndex } = get();
    if (game.phase !== 'playing') return;
    if (index < 0 || index >= game.reserve.length) return;

    if (selectedReserveIndex === index) {
      get().clearSelection();
      return;
    }

    audio.playUiClick(1060);
    const validDeployCoords = getValidDeployCoords(game);
    set({
      selectedPieceId: null,
      selectedReserveIndex: index,
      legalMoves: [],
      validDeployCoords,
      blastPreview: null,
    });
  },

  hoverCoord: (coord: Coord | null) => {
    const { game, selectedPieceId, legalMoves, hoveredCoord } = get();
    if (
      hoveredCoord &&
      coord &&
      hoveredCoord.x === coord.x &&
      hoveredCoord.y === coord.y
    ) {
      return;
    }
    if (!hoveredCoord && !coord) return;

    let blastPreview: DetonationPreview | null = null;
    if (game.phase === 'playing' && selectedPieceId && coord) {
      const move = legalMoves.find((m) => m.isCapture && sameCoord(m.to, coord));
      if (move) {
        blastPreview = previewDetonation(game, selectedPieceId, coord);
      }
    }

    set({ hoveredCoord: coord, blastPreview });
  },

  selectCoord: (coord: Coord) => {
    audio.unlock();
    const state = get();
    const { game, selectedPieceId, selectedReserveIndex, legalMoves, validDeployCoords } = state;
    if (game.phase !== 'playing') return;

    // 1. If deploying from reserve and clicked a valid deploy tile
    if (selectedReserveIndex !== null) {
      if (validDeployCoords.some((c) => sameCoord(c, coord))) {
        const result = executeDeployAction(game, selectedReserveIndex, coord);
        if (result.valid) {
          commitStagedPlayerAction(result.nextState, result.events, set, get);
        }
        return;
      }
    }

    // 2. If a piece is selected and clicked a legal move destination
    if (selectedPieceId) {
      const targetMove = legalMoves.find((m) => sameCoord(m.to, coord));
      if (targetMove) {
        const result = executePlayerAction(game, selectedPieceId, coord);
        if (result.valid) {
          commitStagedPlayerAction(result.nextState, result.events, set, get);
        }
        return;
      }
    }

    // 3. Otherwise check if clicked on a friendly player piece to select/toggle it
    const clickedPiece = game.pieces.find(
      (p) => p.team === 'player' && sameCoord(p.pos, coord),
    );
    if (clickedPiece) {
      if (clickedPiece.id === selectedPieceId) {
        get().clearSelection();
        return;
      }
      audio.playUiClick(1180);
      const nextMoves = getLegalMoves(game, clickedPiece.id);
      set({
        selectedPieceId: clickedPiece.id,
        selectedReserveIndex: null,
        legalMoves: nextMoves,
        validDeployCoords: [],
        blastPreview: null,
      });
      return;
    }

    // 4. Clicked empty non-legal square -> deselect
    get().clearSelection();
  },

  pickDraft: (modifierId: ModifierId) => {
    clearPendingTimers();
    audio.unlock();
    const { game, records } = get();
    if (game.phase !== 'draft') return;
    if (!game.draftOptions.includes(modifierId)) return;

    audio.playDraftPick();
    const nextGame = applyDraftModifier(game, modifierId);
    const updatedRecords: PersistedRecords = {
      bestFloor: Math.max(records.bestFloor, nextGame.floor),
      bestScore: Math.max(records.bestScore, nextGame.score),
      fastestClearSec: records.fastestClearSec,
    };
    saveRecords(updatedRecords);

    set({
      game: nextGame,
      turnActor: 'player',
      selectedPieceId: null,
      selectedReserveIndex: null,
      hoveredCoord: null,
      legalMoves: [],
      validDeployCoords: [],
      blastPreview: null,
      activeEvents: [],
      eventBatchId: get().eventBatchId + 1,
      boardResetId: get().boardResetId + 1,
      chainCallouts: [],
      floorStartTimeMs: Date.now(),
      records: updatedRecords,
    });
  },

  pushCallout: (callout) => {
    const entry: ChainCallout = {
      ...callout,
      id: calloutSeq++,
      createdAt: Date.now(),
    };
    set((s) => ({ chainCallouts: [...s.chainCallouts.slice(-5), entry] }));
  },

  pruneCallouts: () => {
    const now = Date.now();
    set((s) => {
      const filtered = s.chainCallouts.filter((c) => now - c.createdAt < 1200);
      return filtered.length === s.chainCallouts.length
        ? s
        : { chainCallouts: filtered };
    });
  },
}));

function getEventsDetonationStats(events: TurnEvent[]): {
  hasDetonation: boolean;
  maxChainDelayMs: number;
} {
  let hasDetonation = false;
  let maxChainDelayMs = 0;
  for (const ev of events) {
    if (ev.detonationSteps.length > 0) {
      hasDetonation = true;
      const last = ev.detonationSteps[ev.detonationSteps.length - 1];
      maxChainDelayMs = Math.max(maxChainDelayMs, last.delayMs);
    }
  }
  return { hasDetonation, maxChainDelayMs };
}

function updateRunRecords(
  prev: GameStore,
  nextState: GameState,
): {
  nextRecords: PersistedRecords;
  lastFloorClearSec: number | null;
  endSnapshot: RunSnapshot | null;
} {
  const now = Date.now();
  const nextRecords: PersistedRecords = {
    bestFloor: Math.max(prev.records.bestFloor, nextState.floor),
    bestScore: Math.max(prev.records.bestScore, nextState.score),
    fastestClearSec: prev.records.fastestClearSec,
  };

  let lastFloorClearSec = prev.lastFloorClearSec;
  if (nextState.phase === 'draft') {
    const clearSec = Math.max(0.1, (now - prev.floorStartTimeMs) / 1000);
    lastFloorClearSec = clearSec;
    if (
      nextRecords.fastestClearSec === null ||
      clearSec < nextRecords.fastestClearSec
    ) {
      nextRecords.fastestClearSec = Number(clearSec.toFixed(1));
    }
  }

  let endSnapshot = prev.endSnapshot;
  if (nextState.phase === 'gameover') {
    endSnapshot = {
      floor: nextState.floor,
      score: nextState.score,
      enemiesKilled: nextState.enemiesKilledTotal,
      maxChain: nextState.maxChainThisRun,
      elapsedSec: Math.max(0.1, (now - prev.runStartTimeMs) / 1000),
    };
  }

  saveRecords(nextRecords);
  return { nextRecords, lastFloorClearSec, endSnapshot };
}

/**
 * Staged turn orchestrator:
 * 1. Immediately animates ONLY the player's move / deploy + staggered 120ms chain detonations.
 * 2. If enemies survive, waits a crisp readable beat and then runs the 1-enemy response move!
 */
function commitStagedPlayerAction(
  afterPlayerState: GameState,
  playerEvents: TurnEvent[],
  set: (partial: Partial<GameStore>) => void,
  get: () => GameStore,
): void {
  clearPendingTimers();

  const prev = get();
  const firstEvent = playerEvents[0];
  if (firstEvent) {
    if (firstEvent.kind === 'deploy') {
      audio.playDeploy();
    } else {
      audio.playMove(firstEvent.pieceType === 'knight');
    }
  }

  const { hasDetonation, maxChainDelayMs } = getEventsDetonationStats(playerEvents);
  const { nextRecords, lastFloorClearSec, endSnapshot } = updateRunRecords(
    prev,
    afterPlayerState,
  );
  const playerBatchId = prev.eventBatchId + 1;

  // Case A: Player move immediately cleared the floor (draft) or ended the run (gameover)
  if (afterPlayerState.phase === 'draft' || afterPlayerState.phase === 'gameover') {
    const targetPhase = afterPlayerState.phase;
    const shouldDelay = hasDetonation;
    const visibleGame: GameState = shouldDelay
      ? { ...afterPlayerState, phase: 'animating' }
      : afterPlayerState;

    set({
      game: visibleGame,
      turnActor: 'player',
      selectedPieceId: null,
      selectedReserveIndex: null,
      legalMoves: [],
      validDeployCoords: [],
      blastPreview: null,
      activeEvents: playerEvents,
      eventBatchId: playerBatchId,
      lastFloorClearSec,
      endSnapshot,
      records: nextRecords,
    });

    if (shouldDelay) {
      const beatMs = Math.min(2200, maxChainDelayMs + 560);
      pendingOverlayTimer = window.setTimeout(() => {
        pendingOverlayTimer = null;
        const current = get();
        if (current.eventBatchId !== playerBatchId) return;
        if (targetPhase === 'draft') audio.playDraftPick();
        else audio.playDefeat();
        set({ game: { ...current.game, phase: targetPhase } });
      }, beatMs);
    } else if (targetPhase === 'draft') {
      audio.playDraftPick();
    } else {
      audio.playDefeat();
    }
    return;
  }

  // Case B: Floor continues -> show player's move/detonations first, then execute 1 enemy response
  set({
    game: { ...afterPlayerState, phase: 'animating' },
    turnActor: 'enemy',
    selectedPieceId: null,
    selectedReserveIndex: null,
    legalMoves: [],
    validDeployCoords: [],
    blastPreview: null,
    activeEvents: playerEvents,
    eventBatchId: playerBatchId,
    lastFloorClearSec,
    endSnapshot,
    records: nextRecords,
  });

  const enemyDelayMs = hasDetonation ? Math.min(2000, maxChainDelayMs + 360) : 210;

  pendingEnemyTimer = window.setTimeout(() => {
    pendingEnemyTimer = null;
    const curStore = get();
    if (curStore.eventBatchId !== playerBatchId) return;

    // Run authoritative 1-enemy response from afterPlayerState
    const enemyRes = executeEnemyPhase(afterPlayerState);
    const enemyEvents = enemyRes.events;
    const finalState = enemyRes.nextState;

    const enemyEv = enemyEvents[0];
    if (enemyEv) {
      audio.playMove(enemyEv.pieceType === 'knight');
    }

    const enemyDet = getEventsDetonationStats(enemyEvents);
    const postEnemyRec = updateRunRecords(curStore, finalState);
    const enemyBatchId = curStore.eventBatchId + 1;

    if (finalState.phase === 'draft' || finalState.phase === 'gameover') {
      const targetPhase = finalState.phase;
      const modalDelayMs = enemyDet.hasDetonation
        ? Math.min(2200, enemyDet.maxChainDelayMs + 540)
        : 260;

      set({
        game: { ...finalState, phase: 'animating' },
        turnActor: 'enemy',
        activeEvents: enemyEvents,
        eventBatchId: enemyBatchId,
        lastFloorClearSec: postEnemyRec.lastFloorClearSec,
        endSnapshot: postEnemyRec.endSnapshot,
        records: postEnemyRec.nextRecords,
      });

      pendingOverlayTimer = window.setTimeout(() => {
        pendingOverlayTimer = null;
        const latest = get();
        if (latest.eventBatchId !== enemyBatchId) return;
        if (targetPhase === 'draft') audio.playDraftPick();
        else audio.playDefeat();
        set({
          game: { ...latest.game, phase: targetPhase },
          turnActor: 'player',
        });
      }, modalDelayMs);
      return;
    }

    // Normal continuation back to player control after enemy move/blast finishes
    const resumeDelayMs = enemyDet.hasDetonation
      ? Math.min(1800, enemyDet.maxChainDelayMs + 300)
      : 150;

    set({
      game: { ...finalState, phase: 'animating' },
      turnActor: 'enemy',
      activeEvents: enemyEvents,
      eventBatchId: enemyBatchId,
      lastFloorClearSec: postEnemyRec.lastFloorClearSec,
      endSnapshot: postEnemyRec.endSnapshot,
      records: postEnemyRec.nextRecords,
    });

    pendingOverlayTimer = window.setTimeout(() => {
      pendingOverlayTimer = null;
      const latest = get();
      if (latest.eventBatchId !== enemyBatchId) return;
      set({
        game: { ...latest.game, phase: 'playing' },
        turnActor: 'player',
      });
    }, resumeDelayMs);
  }, enemyDelayMs);
}
