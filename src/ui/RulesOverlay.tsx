import { Crown, Flame, Layers, ShieldAlert, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

const RULES = [
  {
    num: '01',
    title: 'Classic Moves, 3×3 Capture Blasts',
    body: 'Pieces move and capture like classic chess. Every capture detonates a 3×3 molten blast, destroying pieces caught inside.',
    Icon: Flame,
    accent: 'text-[#FF9E44]',
  },
  {
    num: '02',
    title: 'Chain Volatile Cores',
    body: 'Blasts hitting glowing bronze Cores trigger secondary detonations for board-clearing combos. Hover any capture to preview the chain.',
    Icon: ShieldAlert,
    accent: 'text-[#F0C670]',
  },
  {
    num: '03',
    title: 'Royal Decree & Shields',
    body: 'Your King is safe from all player-initiated blasts. Shields and armor only block adjacent explosions—any direct capture shatters them instantly.',
    Icon: Crown,
    accent: 'text-[#FFE29E]',
  },
  {
    num: '04',
    title: 'Reserve Dock & Floor Drafts',
    body: 'Press 1–3 to deploy reserve pieces adjacent to your King. Clear every enemy on the board to draft 1 of 3 tactical upgrades.',
    Icon: Layers,
    accent: 'text-[#9BC4E2]',
  },
] as const;

export function RulesOverlay() {
  const rulesFirstTime = useGameStore((s) => s.rulesFirstTime);
  const dismissRules = useGameStore((s) => s.dismissRules);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090D15]/84 p-4"
    >
      <div
        className="w-full max-w-[540px] border border-[#A68342] bg-[#131924] p-6 sm:p-7"
        style={{ boxShadow: '0 24px 64px rgba(0, 0, 0, 0.84)' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#273142] pb-4">
          <div>
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#D4B87A] uppercase">
              {rulesFirstTime ? 'First Match Briefing' : 'Field Manual'}
            </p>
            <h2
              id="rules-heading"
              className="mt-1 font-display text-xl sm:text-2xl font-bold tracking-[0.12em] text-[#F2EDE2]"
            >
              HOW TO PLAY
            </h2>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              dismissRules();
            }}
            aria-label="Close How to Play"
            className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#3B485D] bg-[#192130] text-[#B6C0D0] hover:border-[#C8A258] hover:text-[#FFF1C7] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 4 Concise Numbered Rules */}
        <ol className="mt-4 divide-y divide-[#232C3C]">
          {RULES.map(({ num, title, body, Icon, accent }) => (
            <li key={num} className="flex items-start gap-3.5 py-3.5 first:pt-1 last:pb-1">
              <div className="mt-0.5 flex shrink-0 items-center gap-2">
                <span className="font-mono text-xs font-semibold tabular-nums text-[#8390A6]">
                  {num}
                </span>
                <Icon className={`h-4 w-4 ${accent}`} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold tracking-wide text-[#EFECE3]">
                  {title}
                </h3>
                <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-[#AEB7C6]">
                  {body}
                </p>
              </div>
            </li>
          ))}
        </ol>

        {/* Single Dominant CTA */}
        <div className="mt-5 border-t border-[#273142] pt-5">
          <button
            type="button"
            data-dismiss-rules="true"
            onClick={(e) => {
              e.currentTarget.blur();
              dismissRules();
            }}
            className="w-full border border-[#F0D38E] bg-[#C8A258] px-6 py-3 font-display text-sm font-bold tracking-[0.18em] uppercase text-[#10151E] hover:bg-[#DFBC76] active:scale-[0.99] transition-all cursor-pointer"
            style={{ boxShadow: '0 8px 24px rgba(200, 162, 88, 0.25)' }}
          >
            {rulesFirstTime ? 'Got It — Begin Match' : 'Close Briefing'}
          </button>
          <p className="mt-2.5 text-center font-mono text-[11px] tracking-wider text-[#7F8CA3]">
            Press Enter, Space, or Esc to continue
          </p>
        </div>
      </div>
    </div>
  );
}
