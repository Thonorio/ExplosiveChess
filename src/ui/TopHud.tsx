import { RotateCcw, Settings, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';

export function TopHud() {
  const floor = useGameStore((s) => s.game.floor);
  const stageName = useGameStore((s) => s.game.stageName);
  const phase = useGameStore((s) => s.game.phase);
  const rulesOpen = useGameStore((s) => s.rulesOpen);
  const floorStartTimeMs = useGameStore((s) => s.floorStartTimeMs);
  const muted = useGameStore((s) => s.muted);
  const restart = useGameStore((s) => s.restart);
  const togglePause = useGameStore((s) => s.togglePause);
  const toggleMute = useGameStore((s) => s.toggleMute);

  const timerRef = useRef<HTMLSpanElement | null>(null);

  // Update sub-second floor timer directly on DOM ref (zero React re-renders)
  useEffect(() => {
    if (phase !== 'playing' || rulesOpen) return;
    const updateTimer = () => {
      if (!timerRef.current) return;
      const elapsed = Math.max(0, (Date.now() - floorStartTimeMs) / 1000);
      timerRef.current.textContent = `${elapsed.toFixed(1)}s`;
    };
    updateTimer();
    const id = window.setInterval(updateTimer, 100);
    return () => window.clearInterval(id);
  }, [phase, rulesOpen, floorStartTimeMs]);

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 flex items-start justify-between px-4 md:px-6">
      {/* Top-Left: Clean Architectural Wordmark + Stage Subtitle */}
      <div className="pointer-events-auto pt-3.5 md:pt-4 select-none">
        <div
          className="font-sans text-lg md:text-[22px] font-bold tracking-[0.07em] leading-none text-[#EDF1F7] whitespace-nowrap"
          style={{ textShadow: '0 2px 10px rgba(0, 0, 0, 0.78)' }}
        >
          VOLATILE CHESS
        </div>
        <div className="mt-1 font-mono text-[10px] md:text-[11px] tracking-[0.14em] text-[#7E8CA3] uppercase whitespace-nowrap">
          BLITZ MODE // {stageName}
        </div>
      </div>

      {/* Top-Center: Sleek Gunmetal-Slate Trapezoidal Crest */}
      <div className="pointer-events-auto relative shrink-0">
        <div
          className="relative flex items-center gap-5 md:gap-7 px-10 md:px-12 pt-3 pb-3.5"
          style={{
            background:
              'linear-gradient(180deg, rgba(28, 36, 49, 0.94) 0%, rgba(18, 24, 34, 0.96) 100%)',
            clipPath:
              'polygon(0% 0%, 100% 0%, calc(100% - 22px) 100%, 22px 100%)',
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.65)',
          }}
        >
          {/* Crisp single cool-slate metallic trapezoid border */}
          <svg
            viewBox="0 0 420 62"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <polyline
              points="1,0 22,60.5 398,60.5 419,0"
              fill="none"
              stroke="#687B94"
              strokeOpacity="0.72"
              strokeWidth="1.6"
            />
          </svg>

          {/* FLOOR XX */}
          <div className="relative z-10 font-sans text-lg md:text-[22px] font-semibold tracking-[0.07em] text-[#F0F3F8] tabular-nums whitespace-nowrap">
            FLOOR {String(floor).padStart(2, '0')}
          </div>

          <div className="relative z-10 h-6 w-px bg-[#384457]" aria-hidden="true" />

          {/* TIME XX.Xs */}
          <div className="relative z-10 flex flex-col leading-tight font-mono tabular-nums whitespace-nowrap">
            <span className="text-[9px] tracking-[0.16em] text-[#8694AA]">TIME</span>
            <span
              ref={timerRef}
              className="text-sm md:text-[15px] font-bold text-[#F0F3F8] min-w-[4.2ch]"
            >
              0.0s
            </span>
          </div>

          <div className="relative z-10 hidden sm:block h-6 w-px bg-[#384457]" aria-hidden="true" />

          {/* [R] RESTART */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              restart();
            }}
            aria-label="Restart Run (R)"
            className="relative z-10 hidden sm:inline-flex items-center gap-2 text-xs font-mono font-medium tracking-[0.1em] text-[#D2DAE6] hover:text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-[3px] border border-[#5B6B82] bg-[#1E2736] text-[11px] font-semibold text-[#E8EEF6]">
              R
            </span>
            <span>RESTART</span>
          </button>
        </div>
      </div>

      {/* Top-Right: Trio of Sleek Slate Square Icon Buttons */}
      <div className="pointer-events-auto flex items-center gap-1.5 pt-3.5 md:pt-4">
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            restart();
          }}
          aria-label="Restart Run"
          title="Restart [R]"
          className="w-9 h-9 rounded-[4px] flex items-center justify-center border border-[#445268]/80 bg-[#1B2331]/90 text-[#CFD7E4] hover:text-[#FFFFFF] hover:border-[#8094B2] transition-colors cursor-pointer"
          style={{ boxShadow: '0 4px 12px rgba(0, 0, 0, 0.42)' }}
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            togglePause();
          }}
          aria-label="Settings and Stage Menu"
          title="Settings & Stages [P]"
          className="w-9 h-9 rounded-[4px] flex items-center justify-center border border-[#445268]/80 bg-[#1B2331]/90 text-[#CFD7E4] hover:text-[#FFFFFF] hover:border-[#8094B2] transition-colors cursor-pointer"
          style={{ boxShadow: '0 4px 12px rgba(0, 0, 0, 0.42)' }}
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            toggleMute();
          }}
          aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
          title={muted ? 'Unmute [M]' : 'Mute [M]'}
          className="w-9 h-9 rounded-[4px] flex items-center justify-center border border-[#445268]/80 bg-[#1B2331]/90 text-[#CFD7E4] hover:text-[#FFFFFF] hover:border-[#8094B2] transition-colors cursor-pointer"
          style={{ boxShadow: '0 4px 12px rgba(0, 0, 0, 0.42)' }}
        >
          {muted ? (
            <VolumeX className="w-4 h-4 text-[#E85B55]" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
        </button>
      </div>
    </header>
  );
}
