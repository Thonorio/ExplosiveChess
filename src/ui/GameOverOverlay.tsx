import { useGameStore } from '../store/useGameStore';

export function GameOverOverlay() {
  const endSnapshot = useGameStore((s) => s.endSnapshot);
  const game = useGameStore((s) => s.game);
  const records = useGameStore((s) => s.records);
  const restart = useGameStore((s) => s.restart);
  const retryCurrentFloor = useGameStore((s) => s.retryCurrentFloor);
  const returnToTitle = useGameStore((s) => s.returnToTitle);

  const floorReached = endSnapshot?.floor ?? game.floor;
  const finalScore = endSnapshot?.score ?? game.score;
  const maxChain = endSnapshot?.maxChain ?? game.maxChainThisRun;
  const enemiesKilled = endSnapshot?.enemiesKilled ?? game.enemiesKilledTotal;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-heading"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B0F17]/82 p-4"
    >
      <div
        className="w-full max-w-md border border-[#9E4239] bg-[#141922] p-6 text-center"
        style={{
          boxShadow:
            '0 20px 48px rgba(0,0,0,0.75), inset 0 1px 0 rgba(240, 100, 88, 0.25)',
        }}
      >
        <p className="font-mono text-xs tracking-[0.22em] text-[#E8665A]">
          KING SHATTERED
        </p>
        <h2
          id="gameover-heading"
          className="mt-1 font-display text-3xl font-bold tracking-[0.16em] text-[#EAE4D7]"
        >
          RUN ENDED
        </h2>

        {/* 3 Clean Tabular Stat Tiles */}
        <div className="mt-5 grid grid-cols-3 gap-2.5 border-y border-[#2A313E] py-4 font-mono tabular-nums">
          <div>
            <div className="text-[10px] tracking-widest text-[#9C8B6E]">FLOOR</div>
            <div className="mt-1 text-xl font-bold text-[#EAE4D7]">
              {String(floorReached).padStart(2, '0')}
            </div>
            <div className="text-[10px] text-[#7F7A70]">
              BEST {String(records.bestFloor).padStart(2, '0')}
            </div>
          </div>

          <div>
            <div className="text-[10px] tracking-widest text-[#9C8B6E]">SCORE</div>
            <div className="mt-1 text-xl font-bold text-[#E6C882]">
              {finalScore}
            </div>
            <div className="text-[10px] text-[#7F7A70]">
              {enemiesKilled} FOES
            </div>
          </div>

          <div>
            <div className="text-[10px] tracking-widest text-[#9C8B6E]">MAX CHAIN</div>
            <div className="mt-1 text-xl font-bold text-[#FF942E]">
              ×{Math.max(1, maxChain)}
            </div>
            <div className="text-[10px] text-[#7F7A70]">
              BEST {records.bestScore}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          {floorReached > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                retryCurrentFloor();
              }}
              className="w-full py-3 font-display text-sm font-bold tracking-[0.18em] uppercase bg-[#C8A258] text-[#11161F] hover:bg-[#DFBC76] active:scale-[0.99] transition-all cursor-pointer"
            >
              Retry Floor {String(floorReached).padStart(2, '0')}
            </button>
          )}
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              restart();
            }}
            className={`w-full py-2.5 font-display text-sm font-bold tracking-[0.18em] uppercase transition-all cursor-pointer ${
              floorReached > 1
                ? 'border border-[#8C703E] bg-[#1A202B] text-[#EAE4D7] hover:border-[#E6C882] hover:text-[#FFF0C6]'
                : 'py-3 bg-[#C8A258] text-[#11161F] hover:bg-[#DFBC76] active:scale-[0.99]'
            }`}
          >
            {floorReached > 1 ? 'Restart Floor 01 [R / Space]' : 'Try Again [R / Space]'}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              returnToTitle();
            }}
            className="w-full py-2 text-xs font-mono text-[#9E978B] hover:text-[#EAE4D7] transition-colors cursor-pointer"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
}
