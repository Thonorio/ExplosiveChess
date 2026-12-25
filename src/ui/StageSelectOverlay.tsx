import { Flame, X } from 'lucide-react';
import { STAGE_CATALOG } from '../engine/floorGen';
import type { StageDef } from '../engine/types';
import { useGameStore } from '../store/useGameStore';

function tierAccent(tier: StageDef['tier']): string {
  switch (tier) {
    case 'Final Boss':
      return 'text-[#FF9844] border-[#D86A28] bg-[#2D170E]';
    case 'Boss':
      return 'text-[#FF857A] border-[#B8463E] bg-[#291316]';
    case 'Mini-Boss':
      return 'text-[#F2C978] border-[#9E7838] bg-[#241D12]';
    case 'Elite':
      return 'text-[#D6C8A6] border-[#6E6044] bg-[#1E1C18]';
    default:
      return 'text-[#A2B0C6] border-[#465368] bg-[#161D28]';
  }
}

export function StageSelectOverlay() {
  const currentFloor = useGameStore((s) => s.game.floor);
  const bestFloor = useGameStore((s) => s.records.bestFloor);
  const startStage = useGameStore((s) => s.startStage);
  const setStageSelectOpen = useGameStore((s) => s.setStageSelectOpen);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="stage-select-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090D15]/86 p-4 md:p-6"
    >
      <div
        className="w-full max-w-5xl max-h-[88vh] flex flex-col border-2 border-[#A68342] bg-[#141A24]"
        style={{
          boxShadow:
            '0 24px 54px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(240, 210, 145, 0.2)',
        }}
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-4 px-5 md:px-6 py-4 border-b border-[#3A4557] bg-[#10151E]">
          <div>
            <p className="font-mono text-[10px] tracking-[0.2em] text-[#C8A258] uppercase">
              CAMPAIGN ARENAS · ALL 15 CURATED STAGES + ENDLESS ABYSS
            </p>
            <h2
              id="stage-select-heading"
              className="mt-1 font-display text-xl md:text-2xl font-bold tracking-[0.14em] text-[#F2EFE8]"
            >
              SELECT STAGE
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline font-mono text-xs text-[#9AA6BA] tabular-nums">
              BEST FLOOR {String(bestFloor).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => setStageSelectOpen(false)}
              aria-label="Close Stage Select"
              className="w-9 h-9 flex items-center justify-center border border-[#58657A] bg-[#18202D] text-[#D8DEE9] hover:border-[#E6C882] hover:text-[#FFE8A8] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 15 Curated Stages Grid */}
        <div className="overflow-y-auto p-4 md:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {STAGE_CATALOG.map((stage) => {
            const isCurrent = stage.floor === currentFloor;
            return (
              <button
                key={stage.floor}
                type="button"
                data-stage-floor={stage.floor}
                onClick={(e) => {
                  e.currentTarget.blur();
                  startStage(stage.floor);
                }}
                className={`group text-left flex flex-col justify-between p-3.5 border transition-all cursor-pointer ${
                  isCurrent
                    ? 'border-[#E6C278] bg-[#1E2532]'
                    : 'border-[#384457] bg-[#161C27] hover:border-[#C8A258] hover:bg-[#1C2432]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold tracking-[0.16em] text-[#E6C882] tabular-nums">
                      FLOOR {String(stage.floor).padStart(2, '0')}
                    </span>
                    <span
                      className={`px-2 py-0.5 border text-[10px] font-mono font-semibold tracking-[0.12em] uppercase ${tierAccent(
                        stage.tier,
                      )}`}
                    >
                      {stage.tier}
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-base font-bold tracking-[0.06em] text-[#F2EFE8] group-hover:text-[#FFF1C7]">
                    {stage.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#A3AEBE] leading-snug">
                    {stage.subtitle}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#2B3444] flex items-center justify-between gap-2 text-[11px] font-mono text-[#C2B79E]">
                  <span className="truncate">{stage.enemySummary}</span>
                  <span className="inline-flex items-center gap-1 shrink-0 text-[#FFAE42]">
                    <Flame className="w-3 h-3" />
                    {stage.coreCount}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer: Endless Abyss Launch + Esc Hint */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 md:px-6 py-3.5 border-t border-[#3A4557] bg-[#10151E]">
          <p className="font-mono text-xs text-[#94A0B4]">
            Launching any stage equips an era-balanced strike squad &amp; reserve.
          </p>
          <button
            type="button"
            data-stage-floor="16"
            onClick={(e) => {
              e.currentTarget.blur();
              startStage(16);
            }}
            className="px-4 py-2 font-mono text-xs font-bold tracking-[0.14em] uppercase border border-[#C87D2A] bg-[#261910] text-[#FFD790] hover:bg-[#342114] hover:border-[#FFBE42] transition-colors cursor-pointer whitespace-nowrap"
          >
            Launch Endless Abyss (Floor 16+)
          </button>
        </div>
      </div>
    </div>
  );
}
