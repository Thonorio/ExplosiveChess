import { useEffect } from 'react';
import { SceneCanvas } from './scene/SceneCanvas';
import { useGameStore } from './store/useGameStore';
import { DraftOverlay } from './ui/DraftOverlay';
import { GameOverOverlay } from './ui/GameOverOverlay';
import { PauseOverlay } from './ui/PauseOverlay';
import { ReserveDock } from './ui/ReserveDock';
import { RulesOverlay } from './ui/RulesOverlay';
import { StageSelectOverlay } from './ui/StageSelectOverlay';
import { TitleOverlay } from './ui/TitleOverlay';
import { TopHud } from './ui/TopHud';

export default function App() {
  const phase = useGameStore((s) => s.game.phase);
  const floor = useGameStore((s) => s.game.floor);
  const stageName = useGameStore((s) => s.game.stageName);
  const score = useGameStore((s) => s.game.score);
  const stageSelectOpen = useGameStore((s) => s.stageSelectOpen);
  const rulesOpen = useGameStore((s) => s.rulesOpen);
  const enemiesCount = useGameStore(
    (s) => s.game.pieces.filter((p) => p.team === 'enemy').length,
  );

  // Mirror state machine to document.body.dataset for instant testability & accessibility
  useEffect(() => {
    document.body.dataset.state = phase;
    document.body.dataset.floor = String(floor);
    document.body.dataset.stage = stageName;
    document.body.dataset.score = String(score);
    document.body.dataset.enemies = String(enemiesCount);
    document.body.dataset.rules = rulesOpen ? 'open' : 'closed';
  }, [phase, floor, stageName, score, enemiesCount, rulesOpen]);

  // Global keyboard shortcuts (1-3 reserve/draft, R/Space instant restart, Enter/Space start, Esc close/deselect/pause, P pause, M mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const store = useGameStore.getState();

      if (store.rulesOpen) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          store.dismissRules();
        }
        return;
      }

      if (store.stageSelectOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          store.setStageSelectOpen(false);
        }
        return;
      }

      const currentPhase = store.game.phase;

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        store.toggleMute();
        return;
      }

      if (currentPhase === 'title') {
        if (e.key === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          store.startGame();
        }
        return;
      }

      if (currentPhase === 'gameover') {
        if (e.key === 'r' || e.key === 'R' || e.code === 'Space' || e.key === 'Enter') {
          e.preventDefault();
          store.restart();
        }
        return;
      }

      if (currentPhase === 'draft') {
        if (e.key === '1' || e.key === '2' || e.key === '3') {
          const idx = Number(e.key) - 1;
          const opt = store.game.draftOptions[idx];
          if (opt) {
            e.preventDefault();
            store.pickDraft(opt);
          }
        } else if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          store.restart();
        }
        return;
      }

      if (currentPhase === 'paused') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          store.togglePause();
        } else if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          store.restart();
        }
        return;
      }

      // Playing phase controls
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        e.preventDefault();
        store.selectReserve(Number(e.key) - 1);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        store.restart();
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        store.togglePause();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (store.selectedPieceId || store.selectedReserveIndex !== null) {
          store.clearSelection();
        } else {
          store.togglePause();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#11161F]">
      {/* Persistent 3D WebGL Basalt & Brass Monolith Canvas */}
      <SceneCanvas />

      {/* Title Screen Overlay */}
      {phase === 'title' && <TitleOverlay />}

      {/* Active Gameplay HUD */}
      {phase !== 'title' && (
        <>
          <TopHud />
          <ReserveDock />
        </>
      )}

      {/* Modal Overlays */}
      {phase === 'draft' && <DraftOverlay />}
      {phase === 'paused' && <PauseOverlay />}
      {phase === 'gameover' && <GameOverOverlay />}
      {stageSelectOpen && <StageSelectOverlay />}
      {rulesOpen && <RulesOverlay />}
    </main>
  );
}
