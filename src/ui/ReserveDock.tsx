import { AlertTriangle } from 'lucide-react';
import { MODIFIER_CATALOG } from '../engine/modifiers';
import { useGameStore } from '../store/useGameStore';
import { PieceIcon } from './PieceIcon';

export function ReserveDock() {
  const reserve = useGameStore((s) => s.game.reserve);
  const activeModifiers = useGameStore((s) => s.game.activeModifiers);
  const kingShieldUsed = useGameStore((s) => s.game.kingBlastShieldUsed);
  const blastMode = useGameStore((s) => s.game.blastMode);
  const selectedPieceId = useGameStore((s) => s.selectedPieceId);
  const selectedReserveIndex = useGameStore((s) => s.selectedReserveIndex);
  const hoveredCoord = useGameStore((s) => s.hoveredCoord);
  const blastPreview = useGameStore((s) => s.blastPreview);
  const pieces = useGameStore((s) => s.game.pieces);
  const phase = useGameStore((s) => s.game.phase);
  const turnActor = useGameStore((s) => s.turnActor);
  const score = useGameStore((s) => s.game.score);
  const selectReserve = useGameStore((s) => s.selectReserve);

  const enemiesLeft = pieces.filter((p) => p.team === 'enemy').length;
  const selectedPiece = selectedPieceId
    ? pieces.find((p) => p.id === selectedPieceId)
    : undefined;
  const isKingInitiatedSafe =
    Boolean(blastPreview && !blastPreview.kingInDanger) &&
    selectedPiece?.team === 'player' &&
    selectedPiece.type === 'king';
  const hoveredTargetEnemy =
    blastPreview && hoveredCoord && selectedPiece?.team === 'player'
      ? pieces.find(
          (p) =>
            p.team === 'enemy' &&
            p.pos.x === hoveredCoord.x &&
            p.pos.y === hoveredCoord.y,
        )
      : undefined;
  const isDirectShieldBreak = Boolean(
    hoveredTargetEnemy && (hoveredTargetEnemy.hp > 1 || hoveredTargetEnemy.shielded),
  );
  const isIronKnightSafe =
    Boolean(blastPreview) &&
    selectedPiece?.team === 'player' &&
    selectedPiece.type === 'knight' &&
    activeModifiers.includes('blast_proof_knights');
  const isModeAttackerSafe =
    Boolean(blastPreview) &&
    !isKingInitiatedSafe &&
    !isIronKnightSafe &&
    blastMode === 'blast_proof_attacker' &&
    selectedPiece?.team === 'player';

  // Deduplicate active modifiers with stack counts
  const modCounts = new Map<string, number>();
  for (const id of activeModifiers) {
    modCounts.set(id, (modCounts.get(id) ?? 0) + 1);
  }
  const modList = Array.from(modCounts.entries());

  // Compute live hover blast telemetry when hovering a capture
  let previewEnemyKills = 0;
  let previewFriendlyKills = 0;
  let previewArmoredHits = 0;
  if (blastPreview) {
    const doomedSet = new Set(blastPreview.doomedPieceIds);
    const damagedSet = new Set(blastPreview.damagedPieceIds);
    for (const p of pieces) {
      if (doomedSet.has(p.id)) {
        if (p.team === 'enemy') previewEnemyKills += 1;
        else previewFriendlyKills += 1;
      } else if (damagedSet.has(p.id) && p.team === 'enemy') {
        previewArmoredHits += 1;
      }
    }
  }

  return (
    <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-20 flex items-end justify-between px-4 md:px-6 pb-3">
      {/* Bottom-Left: Blast Warning / Live Tactical Detonation Readout */}
      <div className="pointer-events-auto hidden md:flex items-center">
        {blastPreview ? (
          <div
            className={`flex items-center gap-2 px-3.5 py-2 rounded-[5px] border text-[11px] font-mono tracking-[0.1em] uppercase tabular-nums ${
              blastPreview.kingInDanger
                ? 'border-[#E0433A] bg-[#281114]/95 text-[#FFB4AE]'
                : 'border-[#D4872C] bg-[#1F1711]/95 text-[#FFD790]'
            }`}
            style={{ boxShadow: '0 6px 20px rgba(0, 0, 0, 0.55)' }}
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#FFB648]" />
            <span>
              {blastPreview.kingInDanger ? 'KING IN BLAST · ' : ''}
              {blastPreview.steps.length > 1
                ? `CHAIN ×${blastPreview.steps.length}`
                : '3×3 BLAST'}
              {' · '}
              {previewEnemyKills} {previewEnemyKills === 1 ? 'FOE' : 'FOES'}
              {previewArmoredHits > 0
                ? ` · ${previewArmoredHits} ARMOR -1 HP`
                : ''}
              {previewFriendlyKills > 0 ? ` · ${previewFriendlyKills} ALLY LOSS` : ''}
              {isDirectShieldBreak ? ' · SHIELD BREAK' : ''}
              {isKingInitiatedSafe ? ' · KING SAFE' : ''}
              {isIronKnightSafe ? ' · IRON SHIELD' : ''}
              {isModeAttackerSafe ? ' · ATTACKER SAFE' : ''}
            </span>
          </div>
        ) : selectedReserveIndex !== null ? (
          <div
            className="flex items-center gap-2 px-3.5 py-2 rounded-[5px] border border-[#49B98A]/85 bg-[#11201B]/95 text-[11px] font-mono tracking-[0.1em] text-[#A6F5D3] uppercase"
            style={{ boxShadow: '0 6px 20px rgba(0, 0, 0, 0.55)' }}
          >
            <span>DEPLOY {reserve[selectedReserveIndex]} ADJACENT TO KING</span>
          </div>
        ) : (
          <div
            className="flex items-center gap-2 px-3.5 py-2 rounded-[5px] border border-[#3E4C61]/80 bg-[#171F2C]/92 text-[11px] font-mono tracking-[0.1em] text-[#C0C8D6] uppercase"
            style={{ boxShadow: '0 6px 20px rgba(0, 0, 0, 0.45)' }}
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#E6A942]" />
            <span>EVERY CAPTURE DETONATES 3×3 AREA</span>
          </div>
        )}
      </div>

      {/* Bottom-Center: Tall Vertical Portrait Reserve Dock */}
      <div className="pointer-events-auto mx-auto flex flex-col items-center">
        {/* Quiet drafted modifier strip above reserve tab only when upgrades are active */}
        {modList.length > 0 && (
          <div className="mb-1.5 px-3 py-1 rounded-[4px] border border-[#7E6538]/75 bg-[#151C27]/92 text-[10px] font-mono tracking-[0.12em] text-[#D8C49A] uppercase whitespace-nowrap">
            {modList.map(([id, count], idx) => {
              const def = MODIFIER_CATALOG[id as keyof typeof MODIFIER_CATALOG];
              const isAegisUsed = id === 'blast_proof_king' && kingShieldUsed;
              return (
                <span key={id}>
                  {idx > 0 && <span className="mx-1.5 text-[#6D5A38]">·</span>}
                  <span className={isAegisUsed ? 'line-through opacity-50' : ''}>
                    {def.name}
                    {count > 1 ? ` ×${count}` : ''}
                  </span>
                </span>
              );
            })}
          </div>
        )}

        {/* Raised RESERVE PIECES header tab */}
        <div
          className="px-5 py-1 border border-b-0 border-[#6A7B94]/85 bg-gradient-to-b from-[#232D3E] to-[#17202D] text-[10px] font-mono font-semibold tracking-[0.18em] text-[#E6ECF5] uppercase"
          style={{
            clipPath: 'polygon(8px 0%, calc(100% - 8px) 0%, 100% 100%, 0% 100%)',
          }}
        >
          RESERVE PIECES
        </div>

        {/* Main Basalt Dock Housing 3 Tall Vertical Piece Cards */}
        <div
          className="flex items-stretch gap-2 px-2.5 py-2 rounded-[6px] border border-[#65758E]/85 bg-gradient-to-b from-[#1B2433]/96 to-[#121823]/98"
          style={{
            boxShadow:
              '0 14px 36px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(180, 198, 224, 0.2)',
          }}
        >
          {[0, 1, 2].map((slotIdx) => {
            const pieceType = reserve[slotIdx];
            const isSelected = selectedReserveIndex === slotIdx;

            if (!pieceType) {
              return (
                <div
                  key={slotIdx}
                  className="relative flex flex-col items-center justify-between w-[72px] sm:w-[80px] h-[94px] sm:h-[104px] p-2 rounded-[4px] border border-[#2C3646]/85 bg-[#121822]/85 text-[#525E73]"
                >
                  <span className="self-start text-[10px] font-mono font-semibold leading-none">
                    {slotIdx + 1}
                  </span>
                  <span className="text-[10px] font-mono tracking-[0.14em] uppercase">
                    EMPTY
                  </span>
                  <span className="h-3" />
                </div>
              );
            }

            return (
              <button
                key={slotIdx}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  selectReserve(slotIdx);
                }}
                aria-label={`Deploy ${pieceType} from reserve slot ${slotIdx + 1}`}
                className={`group relative flex flex-col items-center justify-between w-[72px] sm:w-[80px] h-[94px] sm:h-[104px] p-2 rounded-[4px] border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#DDE5F2] bg-[#242F42] text-[#F5F8FC]'
                    : 'border-[#3E4C61]/85 bg-[#192230] text-[#E6E9F0] hover:border-[#9AAEC9] hover:bg-[#202B3D]'
                }`}
                style={
                  isSelected
                    ? {
                        boxShadow:
                          '0 0 16px rgba(205, 220, 245, 0.24), inset 0 0 12px rgba(210, 224, 245, 0.1)',
                      }
                    : undefined
                }
              >
                <span
                  className={`self-start text-[10px] font-mono font-semibold leading-none ${
                    isSelected ? 'text-[#F0F4FA]' : 'text-[#8B99AF] group-hover:text-[#D2DCEB]'
                  }`}
                >
                  {slotIdx + 1}
                </span>

                <PieceIcon
                  type={pieceType}
                  className="w-10 h-10 sm:w-11 sm:h-11 -my-1 drop-shadow-[0_3px_5px_rgba(0,0,0,0.65)]"
                />

                <div className="flex flex-col items-center leading-tight">
                  <span className="text-[10px] font-mono font-bold tracking-[0.11em] uppercase">
                    {pieceType}
                  </span>
                  <span
                    className={`text-[9px] font-mono tracking-[0.06em] uppercase ${
                      isSelected ? 'text-[#C8D6EB]' : 'text-[#7E8CA3]'
                    }`}
                  >
                    {isSelected ? '(ARMED)' : '(READY)'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom-Right: Turn & Arena Status Plaque */}
      <div className="pointer-events-auto hidden md:flex items-center">
        <div
          className="flex items-center gap-2.5 px-3.5 py-2 rounded-[5px] border border-[#3E4C61]/80 bg-[#171F2C]/92 text-[11px] font-mono tracking-[0.12em] text-[#DCE3EE] uppercase tabular-nums"
          style={{ boxShadow: '0 6px 20px rgba(0, 0, 0, 0.45)' }}
        >
          {/* Static architectural target reticle glyph */}
          <svg
            viewBox="0 0 16 16"
            className={`w-3.5 h-3.5 shrink-0 ${
              turnActor === 'enemy' ? 'text-[#F06458]' : 'text-[#D6DFED]'
            }`}
            fill="none"
            aria-hidden="true"
          >
            <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.4" />
            <circle cx="8" cy="8" r="2.2" fill="currentColor" />
          </svg>
          <span className={turnActor === 'enemy' ? 'text-[#FF9E96]' : ''}>
            {turnActor === 'enemy'
              ? 'ENEMY TURN'
              : phase === 'animating'
                ? 'DETONATING'
                : 'PLAYER TURN'}
          </span>
          <span className="text-[#4B586E]" aria-hidden="true">
            ·
          </span>
          <span className="text-[#F0786C] font-semibold">
            {enemiesLeft} {enemiesLeft === 1 ? 'FOE' : 'FOES'}
          </span>
          {score > 0 && (
            <>
              <span className="text-[#4B586E]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#E6C882] font-semibold">{score}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
