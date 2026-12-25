import { useGameStore } from '../store/useGameStore';

export function PauseOverlay() {
  const blastMode = useGameStore((s) => s.game.blastMode);
  const muted = useGameStore((s) => s.muted);
  const togglePause = useGameStore((s) => s.togglePause);
  const setBlastMode = useGameStore((s) => s.setBlastMode);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const restart = useGameStore((s) => s.restart);
  const returnToTitle = useGameStore((s) => s.returnToTitle);
  const setStageSelectOpen = useGameStore((s) => s.setStageSelectOpen);
  const openRules = useGameStore((s) => s.openRules);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-heading"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B0F17]/82 p-4"
    >
      <div
        className="w-full max-w-md border border-[#8C703E] bg-[#141922] p-6"
        style={{ boxShadow: '0 18px 44px rgba(0,0,0,0.72)' }}
      >
        <div className="flex items-center justify-between border-b border-[#2B3340] pb-3">
          <h2
            id="pause-heading"
            className="font-display text-xl font-bold tracking-[0.16em] text-[#E6C882]"
          >
            PAUSED
          </h2>
          <span className="text-xs font-mono text-[#8E887D]">[P] / [ESC]</span>
        </div>

        {/* Blast Rule Mode Switcher */}
        <div className="mt-5">
          <p className="text-xs font-mono tracking-wider text-[#A89C86] mb-2">
            DETONATION RULE MODE
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setBlastMode('kamikaze')}
              className={`px-3 py-2 text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                blastMode === 'kamikaze'
                  ? 'border-[#E6C882] bg-[#282115] text-[#FFF1C7]'
                  : 'border-[#333B4A] bg-[#10141B] text-[#9A9488] hover:text-[#EAE4D7]'
              }`}
            >
              Kamikaze (Default)
            </button>
            <button
              type="button"
              onClick={() => setBlastMode('blast_proof_attacker')}
              className={`px-3 py-2 text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                blastMode === 'blast_proof_attacker'
                  ? 'border-[#E6C882] bg-[#282115] text-[#FFF1C7]'
                  : 'border-[#333B4A] bg-[#10141B] text-[#9A9488] hover:text-[#EAE4D7]'
              }`}
            >
              Blast-Proof Attacker
            </button>
          </div>
          <p className="mt-2 text-xs text-[#959086]">
            {blastMode === 'kamikaze'
              ? 'Capturing pieces detonate with the 3×3 blast. High-stakes sacrifices.'
              : 'Your capturing pieces survive their own blast intact (enemies still detonate).'}
          </p>
        </div>

        {/* Audio Toggle */}
        <div className="mt-4 flex items-center justify-between border-t border-[#2B3340] pt-4">
          <span className="text-xs font-mono tracking-wider text-[#A89C86]">
            SYNTHESIZED AUDIO
          </span>
          <button
            type="button"
            onClick={toggleMute}
            className="px-3 py-1.5 text-xs font-mono font-semibold border border-[#8C703E]/80 bg-[#1B212C] text-[#EAE4D7] hover:border-[#E6C882] cursor-pointer"
          >
            {muted ? 'Muted' : 'Enabled'}
          </button>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePause();
            }}
            className="w-full py-2.5 font-display text-sm font-bold tracking-[0.16em] uppercase bg-[#C8A258] text-[#11161F] hover:bg-[#DFBC76] transition-colors cursor-pointer"
          >
            Resume
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                setStageSelectOpen(true);
              }}
              className="py-2 text-xs font-mono font-semibold tracking-[0.08em] uppercase border border-[#8C703E] bg-[#1B2230] text-[#F2D99C] hover:border-[#E6C882] hover:text-[#FFF0C6] transition-colors cursor-pointer"
            >
              Stages (1–15)
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                openRules();
              }}
              className="py-2 text-xs font-mono font-semibold tracking-[0.08em] uppercase border border-[#8C703E] bg-[#1B2230] text-[#F2D99C] hover:border-[#E6C882] hover:text-[#FFF0C6] transition-colors cursor-pointer"
            >
              How to Play
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                restart();
              }}
              className="py-2 text-xs font-mono font-semibold border border-[#8C703E]/80 bg-[#1A202B] text-[#EAE4D7] hover:border-[#E6C882] cursor-pointer"
            >
              Restart [R]
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                returnToTitle();
              }}
              className="py-2 text-xs font-mono font-semibold border border-[#3B4352] bg-[#141922] text-[#B6B0A4] hover:text-[#EAE4D7] hover:border-[#8C703E] cursor-pointer"
            >
              Title Screen
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
