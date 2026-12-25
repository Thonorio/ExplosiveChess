import { MODIFIER_CATALOG } from '../engine/modifiers';
import { useGameStore } from '../store/useGameStore';
import { ModifierIcon } from './PieceIcon';

const DRAFT_CARD_BG = '/src/assets/images/draft_card_basalt_bg_1798194396318.jpg';

function CornerClasp({ pos }: { pos: 'tl' | 'tr' | 'bl' | 'br' }) {
  const posClass =
    pos === 'tl'
      ? '-top-[2px] -left-[2px]'
      : pos === 'tr'
        ? '-top-[2px] -right-[2px] -scale-x-100'
        : pos === 'bl'
          ? '-bottom-[2px] -left-[2px] -scale-y-100'
          : '-bottom-[2px] -right-[2px] -scale-x-100 -scale-y-100';

  const gradId = `clasp_${pos}`;

  return (
    <svg
      viewBox="0 0 44 44"
      className={`pointer-events-none absolute w-10 h-10 z-20 ${posClass}`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5DC9C" />
          <stop offset="35%" stopColor="#C89F52" />
          <stop offset="72%" stopColor="#8E692C" />
          <stop offset="100%" stopColor="#563D16" />
        </linearGradient>
      </defs>
      {/* Heavy beveled forged-brass corner plate */}
      <path
        d="M1 1H42L31 12H12V31L1 42V1Z"
        fill={`url(#${gradId})`}
        stroke="#2E1F0B"
        strokeWidth="1.6"
        strokeLinejoin="miter"
      />
      {/* Specular bevel catch-light along outer edge */}
      <path
        d="M3 3H37.5L29.5 11H11V29.5L3 37.5V3Z"
        stroke="#FFF0C4"
        strokeOpacity="0.65"
        strokeWidth="1"
      />
      {/* Shadow inner flange */}
      <path
        d="M12 12H31M12 12V31"
        stroke="#3B2910"
        strokeWidth="1.4"
      />
      {/* Raised hammered metallic corner rivet */}
      <circle cx="11.5" cy="11.5" r="4.2" fill="#422E12" />
      <circle cx="11.5" cy="11.5" r="3.4" fill={`url(#${gradId})`} stroke="#2B1D0A" strokeWidth="0.9" />
      <circle cx="10.4" cy="10.4" r="1.2" fill="#FFF4D2" />
    </svg>
  );
}

export function DraftOverlay() {
  const floor = useGameStore((s) => s.game.floor);
  const draftOptions = useGameStore((s) => s.game.draftOptions);
  const lastFloorClearSec = useGameStore((s) => s.lastFloorClearSec);
  const pickDraft = useGameStore((s) => s.pickDraft);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="draft-heading"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#080C14]/82 p-4 md:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-[1080px] flex flex-col items-center my-auto">
        {/* Heavy Sculpted Pointed Basalt & Brass Header Banner (Mockup 2) */}
        <div className="flex flex-col items-center mb-6 md:mb-7">
          {/* Raised brushed-brass crown lug along top center */}
          <div
            className="w-36 md:w-44 h-2 -mb-[1px]"
            style={{
              background: 'linear-gradient(180deg, #F6DD9C 0%, #B88E42 65%, #6A4D1E 100%)',
              clipPath: 'polygon(10px 0%, calc(100% - 10px) 0%, 100% 100%, 0% 100%)',
            }}
            aria-hidden="true"
          />

          <div
            className="relative p-[3px]"
            style={{
              background:
                'linear-gradient(180deg, #F0D28A 0%, #B48B40 48%, #6B4D1E 100%)',
              clipPath:
                'polygon(28px 0%, calc(100% - 28px) 0%, 100% 50%, calc(100% - 28px) 100%, 28px 100%, 0% 50%)',
              boxShadow: '0 14px 36px rgba(0, 0, 0, 0.85)',
            }}
          >
            <div
              className="relative px-10 md:px-14 py-3"
              style={{
                background:
                  'linear-gradient(180deg, #272E39 0%, #171D26 54%, #12161E 100%)',
                clipPath:
                  'polygon(26px 0%, calc(100% - 26px) 0%, 100% 50%, calc(100% - 26px) 100%, 26px 100%, 0% 50%)',
              }}
            >
              <svg
                viewBox="0 0 680 60"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full"
                aria-hidden="true"
              >
                <polygon
                  points="29,5 651,5 672,30 651,55 29,55 8,30"
                  fill="none"
                  stroke="#9C7A3C"
                  strokeOpacity="0.65"
                  strokeWidth="1.2"
                />
                {/* Bolted brass side rivets */}
                <circle cx="24" cy="30" r="3.6" fill="#D4AE5E" stroke="#3B2910" strokeWidth="1" />
                <circle cx="23.2" cy="29.2" r="1.2" fill="#FFF3CC" />
                <circle cx="656" cy="30" r="3.6" fill="#D4AE5E" stroke="#3B2910" strokeWidth="1" />
                <circle cx="655.2" cy="29.2" r="1.2" fill="#FFF3CC" />
              </svg>

              <h2
                id="draft-heading"
                className="relative z-10 font-display text-lg sm:text-2xl md:text-[26px] font-bold tracking-[0.13em] text-[#F5DC9C] text-center whitespace-nowrap"
                style={{ textShadow: '0 2px 6px rgba(0, 0, 0, 0.92)' }}
              >
                FLOOR {String(floor).padStart(2, '0')} CLEARED · SELECT UPGRADE [1-3]
              </h2>
            </div>
          </div>

          {/* Recessed Streak & Clear Time Sub-Ribbon */}
          <div
            className="px-8 py-1 border-x border-b border-[#9E7C3E] bg-gradient-to-b from-[#171C25] to-[#11151D] text-[11px] font-mono tracking-[0.18em] text-[#DFC99B] uppercase tabular-nums shadow-[0_8px_18px_rgba(0,0,0,0.6)]"
            style={{
              clipPath: 'polygon(0% 0%, 100% 0%, calc(100% - 12px) 100%, 12px 100%)',
            }}
          >
            FAST DRAFT · STREAK: {floor} {floor === 1 ? 'FLOOR' : 'FLOORS'}
            {lastFloorClearSec !== null ? ` · ${lastFloorClearSec.toFixed(1)}s` : ''}
          </div>
        </div>

        {/* 3 Forged Basalt & Brushed-Brass Upgrade Cards (Mockup 2) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
          {draftOptions.map((modId, idx) => {
            const def = MODIFIER_CATALOG[modId];
            return (
              <button
                key={modId}
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  pickDraft(modId);
                }}
                className="group relative p-[5px] text-center transition-all duration-150 hover:-translate-y-1.5 cursor-pointer"
                style={{
                  background:
                    'linear-gradient(155deg, #F0D28B 0%, #B78E43 30%, #6D4F1F 62%, #C9A154 88%, #856227 100%)',
                  boxShadow:
                    '0 22px 46px rgba(0, 0, 0, 0.84), 0 0 0 1px rgba(40, 28, 10, 0.95)',
                }}
              >
                {/* Bolted 3D Brass Corner Clasps */}
                <CornerClasp pos="tl" />
                <CornerClasp pos="tr" />
                <CornerClasp pos="bl" />
                <CornerClasp pos="br" />

                {/* Recessed Dark Basalt Stone Slab with Photorealistic Glowing Magma Cracks */}
                <div
                  className="relative flex flex-col items-center justify-between w-full h-full min-h-[400px] md:min-h-[444px] px-4 pt-4 pb-3.5 overflow-hidden bg-[#181C24] border border-[#2C2010] group-hover:border-[#FFE49E]/70 transition-colors"
                  style={{
                    boxShadow:
                      'inset 0 0 0 2px #141820, inset 0 0 0 3.5px rgba(188, 148, 74, 0.52), inset 0 0 32px rgba(0, 0, 0, 0.72)',
                  }}
                >
                  {/* Bespoke Generated Volcanic Basalt & Magma Fissure Slab Texture */}
                  <img
                    src={DRAFT_CARD_BG}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity duration-200"
                    aria-hidden="true"
                  />

                  {/* Subtle center-darkening vignette so emblem & text maintain crisp >7:1 contrast while edges blaze */}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(ellipse 68% 66% at 50% 48%, rgba(18, 22, 30, 0.78) 0%, rgba(16, 20, 28, 0.56) 56%, rgba(12, 15, 20, 0.25) 100%)',
                    }}
                    aria-hidden="true"
                  />

                  {/* Inner thin gold architectural hairline inset */}
                  <div
                    className="pointer-events-none absolute inset-[8px] border border-[#C8A258]/40 group-hover:border-[#FFE298]/70 transition-colors"
                    aria-hidden="true"
                  />

                  {/* Card Header Plaque: [1] OVERCHARGE */}
                  <div className="relative z-10 w-full px-3 py-2 -mt-1 bg-gradient-to-b from-[#11151E]/92 via-[#151A24]/82 to-transparent border-b border-[#B68E46]/75">
                    <div
                      className="flex items-center justify-center gap-2 font-display text-lg md:text-[21px] font-bold tracking-[0.09em] text-[#F5DC9C] group-hover:text-[#FFF3CE]"
                      style={{ textShadow: '0 2px 6px rgba(0, 0, 0, 0.95)' }}
                    >
                      <span className="text-[#F0C266]">[{idx + 1}]</span>
                      <span>{def.name.toUpperCase()}</span>
                    </div>
                  </div>

                  {/* Large Forged 3D Metallic Gold Medallion */}
                  <div className="relative z-10 my-3 flex items-center justify-center transition-transform duration-150 group-hover:scale-105">
                    <ModifierIcon
                      id={modId}
                      className="w-28 h-28 md:w-32 md:h-32 drop-shadow-[0_10px_22px_rgba(0,0,0,0.85)]"
                    />
                  </div>

                  {/* Beveled Category Banner Divider */}
                  <div className="relative z-10 w-full flex items-center justify-center my-1">
                    <div className="flex-1 h-[1.5px] bg-gradient-to-r from-transparent via-[#B68E46]/85 to-[#D8B264]" />
                    <span
                      className="px-4 py-1 border border-[#C8A258] bg-gradient-to-b from-[#232934] to-[#151A22] text-[10px] font-mono font-bold tracking-[0.16em] text-[#F0DAA6] uppercase whitespace-nowrap shadow-[0_3px_10px_rgba(0,0,0,0.7)]"
                      style={{
                        clipPath:
                          'polygon(8px 0%, calc(100% - 8px) 0%, 100% 50%, calc(100% - 8px) 100%, 8px 100%, 0% 50%)',
                      }}
                    >
                      {def.categoryBanner}
                    </span>
                    <div className="flex-1 h-[1.5px] bg-gradient-to-l from-transparent via-[#B68E46]/85 to-[#D8B264]" />
                  </div>

                  {/* 3 Structured Uppercase Effect Lines + Italic Gold Motto */}
                  <div
                    className="relative z-10 w-full px-2 mt-2.5 space-y-1.5"
                    style={{ textShadow: '0 1px 4px rgba(0, 0, 0, 0.95)' }}
                  >
                    {def.bullets.map((line) => (
                      <p
                        key={line}
                        className="text-[11px] md:text-xs font-mono font-semibold tracking-[0.06em] text-[#F0ECE2] leading-snug"
                      >
                        {line}
                      </p>
                    ))}
                    <p className="pt-1.5 font-serif italic text-xs text-[#E4C582]">
                      “{def.motto}”
                    </p>
                  </div>

                  {/* Bottom Recessed Pointed Metallic Footer Tag */}
                  <div className="relative z-10 mt-4 pt-1">
                    <span
                      className="inline-block px-5 py-1 border border-[#B28C46] bg-gradient-to-b from-[#222834] to-[#141821] text-[10px] font-mono font-bold tracking-[0.16em] text-[#E8D2A0] group-hover:from-[#362B19] group-hover:to-[#221A0E] group-hover:text-[#FFF2CA] uppercase transition-colors shadow-[0_4px_10px_rgba(0,0,0,0.65)]"
                      style={{
                        clipPath:
                          'polygon(8px 0%, calc(100% - 8px) 0%, 100% 50%, calc(100% - 8px) 100%, 8px 100%, 0% 50%)',
                      }}
                    >
                      {def.footerTag}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom Quiet Prompt */}
        <p
          className="mt-6 text-xs font-mono tracking-[0.16em] text-[#D8D0C2] text-center uppercase"
          style={{ textShadow: '0 1px 4px rgba(0, 0, 0, 0.9)' }}
        >
          PRESS [1], [2], OR [3] TO CHOOSE AND ADVANCE IMMEDIATELY
        </p>
      </div>
    </div>
  );
}
