import { BookOpen, ChevronRight, Flame, Layers, Shield, Swords, Volume2, VolumeX } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function TitleOverlay() {
  const startGame = useGameStore((s) => s.startGame);
  const setStageSelectOpen = useGameStore((s) => s.setStageSelectOpen);
  const openRules = useGameStore((s) => s.openRules);
  const launchMode = useGameStore((s) => s.launchMode);
  const setLaunchMode = useGameStore((s) => s.setLaunchMode);
  const blastMode = useGameStore((s) => s.game.blastMode);
  const setBlastMode = useGameStore((s) => s.setBlastMode);
  const muted = useGameStore((s) => s.muted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const records = useGameStore((s) => s.records);

  const hasRecords =
    records.bestFloor > 1 || records.fastestClearSec !== null || records.bestScore > 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex">
      {/* Left Architectural Basalt & Brass Command Panel (No backdrop-blur over WebGL) */}
      <aside
        aria-label="Volatile Chess Front Page"
        className="pointer-events-auto relative flex h-full w-full max-w-[448px] flex-col justify-between overflow-y-auto border-r border-[#8C703E]/55 bg-gradient-to-b from-[#0D121B]/97 via-[#101622]/96 to-[#0B0F17]/98 px-6 py-6 sm:px-8 sm:py-7"
        style={{
          boxShadow: '20px 0 60px rgba(4, 7, 12, 0.84)',
        }}
      >
        <div>
          {/* Brand Crest & Display Title */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {/* Bespoke Basalt & Brass Diamond Crest */}
              <svg
                viewBox="0 0 56 56"
                className="h-12 w-12 shrink-0"
                fill="none"
                aria-hidden="true"
              >
                <polygon
                  points="28,3 53,28 28,53 3,28"
                  fill="#171D28"
                  stroke="#C8A258"
                  strokeWidth="2"
                />
                <polygon
                  points="28,11 45,28 28,45 11,28"
                  fill="#FF6A00"
                  fillOpacity="0.22"
                  stroke="#F59E36"
                  strokeWidth="1.2"
                />
                <path
                  d="M28 16V24M25 19H31"
                  stroke="#FFCA62"
                  strokeWidth="2.1"
                  strokeLinecap="square"
                />
                <path
                  d="M20 26H36L33.5 38H22.5L20 26Z"
                  fill="#EAE4D7"
                  stroke="#0F141E"
                  strokeWidth="1.1"
                />
                <rect x="19" y="38" width="18" height="3.2" fill="#C8A258" />
              </svg>

              <div className="min-w-0">
                <h1
                  className="font-display text-xl sm:text-[22px] font-bold leading-none tracking-[0.1em] text-[#F1ECE0] whitespace-nowrap"
                  style={{ textShadow: '0 2px 10px rgba(0,0,0,0.7)' }}
                >
                  VOLATILE CHESS
                </h1>
                <p className="mt-1.5 text-xs font-mono tracking-[0.1em] text-[#A89A7E] whitespace-nowrap">
                  3D Explosive Chess Roguelike
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  openRules();
                }}
                aria-label="How to Play"
                title="How to Play"
                className="flex h-10 w-10 items-center justify-center border border-[#3E4C61] bg-[#161E2B] text-[#C8D0DD] hover:border-[#C8A258] hover:text-[#FFE7A8] transition-colors cursor-pointer"
              >
                <BookOpen className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  toggleMute();
                }}
                aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
                title={muted ? 'Unmute Audio [M]' : 'Mute Audio [M]'}
                className="flex h-10 w-10 items-center justify-center border border-[#3E4C61] bg-[#161E2B] text-[#C8D0DD] hover:border-[#C8A258] hover:text-[#FFE7A8] transition-colors cursor-pointer"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#B9B4A8]">
            Lead a compact strike squad across an 8×8 basalt monolith. Every capture triggers a 3×3 detonation—chain Volatile Cores to shatter the enemy vanguard.
          </p>

          {/* Section 1: Play Mode Choices */}
          <div className="mt-6 border-t border-[#263042] pt-5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-xs font-mono font-semibold tracking-[0.14em] text-[#D4B87A] uppercase">
                Choose Mode
              </h2>
              <span className="text-[11px] font-mono text-[#7F8CA3] tabular-nums">
                15 Curated Stages · Endless
              </span>
            </div>

            <div className="mt-3 flex flex-col gap-2">
              <button
                type="button"
                aria-pressed={launchMode === 'campaign'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setLaunchMode('campaign');
                }}
                className={`group flex w-full items-center justify-between gap-3 border px-3.5 py-3 text-left transition-colors cursor-pointer ${
                  launchMode === 'campaign'
                    ? 'border-[#DFBA6E] bg-[#221D15] text-[#FFF3D1]'
                    : 'border-[#2E384A] bg-[#141A25] text-[#D8D3C8] hover:border-[#7E673D] hover:bg-[#19202D]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Swords
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      launchMode === 'campaign' ? 'text-[#F0C670]' : 'text-[#8C99AE]'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold tracking-wide">
                      Blitz Campaign
                    </div>
                    <p className="mt-0.5 text-xs text-[#9EA8B8]">
                      Climb Floors 1–15 with 3-card upgrade drafts after every clear.
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 font-mono text-[11px] tabular-nums ${
                    launchMode === 'campaign' ? 'text-[#F0C670]' : 'text-[#738096]'
                  }`}
                >
                  F01
                </span>
              </button>

              <button
                type="button"
                aria-pressed={launchMode === 'endless'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setLaunchMode('endless');
                }}
                className={`group flex w-full items-center justify-between gap-3 border px-3.5 py-3 text-left transition-colors cursor-pointer ${
                  launchMode === 'endless'
                    ? 'border-[#DFBA6E] bg-[#241A13] text-[#FFF3D1]'
                    : 'border-[#2E384A] bg-[#141A25] text-[#D8D3C8] hover:border-[#7E673D] hover:bg-[#19202D]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Flame
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      launchMode === 'endless' ? 'text-[#FF9E44]' : 'text-[#8C99AE]'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold tracking-wide">
                      Endless Abyss
                    </div>
                    <p className="mt-0.5 text-xs text-[#9EA8B8]">
                      Jump directly to Floor 16+ with dense cores and Armored Queens.
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 font-mono text-[11px] tabular-nums ${
                    launchMode === 'endless' ? 'text-[#FF9E44]' : 'text-[#738096]'
                  }`}
                >
                  F16+
                </span>
              </button>

              <button
                type="button"
                data-open-stages="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setStageSelectOpen(true);
                }}
                className="group flex w-full items-center justify-between gap-3 border border-[#354156] bg-[#141B27] px-3.5 py-2.5 text-left text-[#DCE2EC] hover:border-[#C8A258] hover:bg-[#1A2231] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Layers className="h-4 w-4 shrink-0 text-[#C8A258]" />
                  <span className="text-sm font-medium tracking-wide whitespace-nowrap">
                    Select Specific Stage (1–15)
                  </span>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#8F9DB3] group-hover:text-[#F0C670]" />
              </button>
            </div>
          </div>

          {/* Section 2: Detonation Rule Mode Selector */}
          <div className="mt-5 border-t border-[#263042] pt-5">
            <div className="flex items-center gap-2">
              <Shield className="h-3.5 w-3.5 text-[#C8A258]" aria-hidden="true" />
              <h2 className="text-xs font-mono font-semibold tracking-[0.14em] text-[#D4B87A] uppercase">
                Detonation Rules
              </h2>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={blastMode === 'kamikaze'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setBlastMode('kamikaze');
                }}
                className={`px-3 py-2 text-xs font-mono font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  blastMode === 'kamikaze'
                    ? 'border-[#DFBA6E] bg-[#241E14] text-[#FFF3D1]'
                    : 'border-[#2E384A] bg-[#131924] text-[#9AA4B5] hover:border-[#6A5A3A] hover:text-[#E6E2D8]'
                }`}
              >
                Kamikaze Classic
              </button>
              <button
                type="button"
                aria-pressed={blastMode === 'blast_proof_attacker'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setBlastMode('blast_proof_attacker');
                }}
                className={`px-3 py-2 text-xs font-mono font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  blastMode === 'blast_proof_attacker'
                    ? 'border-[#DFBA6E] bg-[#241E14] text-[#FFF3D1]'
                    : 'border-[#2E384A] bg-[#131924] text-[#9AA4B5] hover:border-[#6A5A3A] hover:text-[#E6E2D8]'
                }`}
              >
                Blast-Proof Squad
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#95A0B2]">
              {blastMode === 'kamikaze'
                ? 'Your attacking pieces sacrifice themselves on capture for tactical chain wipes. Your King is always safe from your own blasts.'
                : 'Your capturing pieces survive their own explosions intact while enemies still detonate.'}
            </p>
          </div>

          {/* Section 3: Concise Core Rules Strip (No nested cards, hairline dividers) */}
          <div className="mt-5 border-t border-[#263042] pt-4 text-xs text-[#A9B2C2] space-y-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-mono text-[#D6C296]">Royal Decree</span>
              <span className="text-right">King safe on all player-initiated blasts</span>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-mono text-[#D6C296]">Shields &amp; Armor</span>
              <span className="text-right">Block splash · shattered by direct capture</span>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-mono text-[#D6C296]">Reserve Dock</span>
              <span className="text-right">Press 1–3 to deploy adjacent to King</span>
            </div>
          </div>
        </div>

        {/* Bottom Primary CTA + Unboxed Records Metadata */}
        <div className="mt-6 border-t border-[#263042] pt-5">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              startGame();
            }}
            className="flex w-full items-center justify-center gap-2 border border-[#F0D38E] bg-[#C8A258] px-6 py-3.5 font-display text-sm sm:text-base font-bold tracking-[0.18em] uppercase text-[#10151E] hover:bg-[#DFBC76] active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
            style={{
              boxShadow: '0 8px 28px rgba(200, 162, 88, 0.28)',
            }}
          >
            <span>
              {launchMode === 'endless' ? 'Enter Endless Abyss' : 'Start Blitz Run'}
            </span>
            <ChevronRight className="h-4 w-4 shrink-0" />
          </button>

          {hasRecords && (
            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono text-[#9E9480] tabular-nums">
              <span>Best Floor {String(records.bestFloor).padStart(2, '0')}</span>
              {records.fastestClearSec !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Fastest {records.fastestClearSec.toFixed(1)}s</span>
                </>
              )}
              {records.bestScore > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Best Score {records.bestScore}</span>
                </>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Right Open Showcase Region: Quiet Bottom-Right Control Hint Over Live 3D Monolith */}
      <div className="hidden lg:flex flex-1 flex-col justify-end items-end p-6">
        <p
          className="text-xs font-mono tracking-wider text-[#B6B0A4]"
          style={{ textShadow: '0 1px 8px rgba(0,0,0,0.95)' }}
        >
          Enter or Space to Start · Click Piece &amp; Capture · Hover to Preview Chains · R Instant Restart
        </p>
      </div>
    </div>
  );
}
