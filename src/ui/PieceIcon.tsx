import type { ModifierId, PieceType } from '../engine/types';

export function PieceIcon({
  type,
  className = 'w-10 h-10',
}: {
  type: PieceType;
  className?: string;
}) {
  switch (type) {
    case 'pawn':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="ivory-p" x1="12" y1="8" x2="36" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F8F3E8" />
              <stop offset="60%" stopColor="#DCD2BE" />
              <stop offset="100%" stopColor="#A99C82" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="14" r="6" fill="url(#ivory-p)" stroke="#141922" strokeWidth="1.4" />
          <rect x="18" y="19.5" width="12" height="3" rx="1" fill="#C8A258" stroke="#141922" strokeWidth="1" />
          <path
            d="M19 22.5H29L33 36H15L19 22.5Z"
            fill="url(#ivory-p)"
            stroke="#141922"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <rect x="11.5" y="36" width="25" height="4.5" rx="1" fill="#C8A258" stroke="#141922" strokeWidth="1.2" />
          <rect x="9.5" y="40.5" width="29" height="3" rx="0.8" fill="#8C6E3A" />
        </svg>
      );
    case 'knight':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="ivory-n" x1="10" y1="6" x2="38" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FAF5EA" />
              <stop offset="55%" stopColor="#DFD5C1" />
              <stop offset="100%" stopColor="#A79A80" />
            </linearGradient>
          </defs>
          <path
            d="M14.5 36L17.5 23.5L13.5 20L15.5 14L21.5 8L25 6.5L26 11L34.5 16.5L32 22.5L25.5 21L23 24.5L31.5 36H14.5Z"
            fill="url(#ivory-n)"
            stroke="#141922"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M18.5 14.5L23.5 11.5M27 15.5L29 16.8" stroke="#8C6E3A" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="24.5" cy="14" r="1.2" fill="#141922" />
          <rect x="11" y="36" width="26" height="4.5" rx="1" fill="#C8A258" stroke="#141922" strokeWidth="1.2" />
          <rect x="9" y="40.5" width="30" height="3" rx="0.8" fill="#8C6E3A" />
        </svg>
      );
    case 'rook':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="ivory-r" x1="12" y1="8" x2="36" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FAF5EA" />
              <stop offset="58%" stopColor="#DED4C0" />
              <stop offset="100%" stopColor="#A79A80" />
            </linearGradient>
          </defs>
          <path
            d="M12.5 9H17.5V14H21.5V9H26.5V14H30.5V9H35.5V18.5L31.5 21.5V36H16.5V21.5L12.5 18.5V9Z"
            fill="url(#ivory-r)"
            stroke="#141922"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <rect x="15.5" y="19.5" width="17" height="2.8" fill="#C8A258" stroke="#141922" strokeWidth="0.9" />
          <rect x="11" y="36" width="26" height="4.5" rx="1" fill="#C8A258" stroke="#141922" strokeWidth="1.2" />
          <rect x="9" y="40.5" width="30" height="3" rx="0.8" fill="#8C6E3A" />
        </svg>
      );
    case 'bishop':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="ivory-b" x1="12" y1="6" x2="36" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FAF5EA" />
              <stop offset="58%" stopColor="#DED4C0" />
              <stop offset="100%" stopColor="#A79A80" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="7.5" r="2.8" fill="#E6C882" stroke="#141922" strokeWidth="1.1" />
          <path
            d="M24 10.5C18 14.5 15.5 20 17.5 25.5L15.5 36H32.5L30.5 25.5C32.5 20 30 14.5 24 10.5Z"
            fill="url(#ivory-b)"
            stroke="#141922"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M21 17.5L27 23.5" stroke="#141922" strokeWidth="2" strokeLinecap="round" />
          <rect x="16.5" y="25" width="15" height="2.6" fill="#C8A258" stroke="#141922" strokeWidth="0.9" />
          <rect x="11" y="36" width="26" height="4.5" rx="1" fill="#C8A258" stroke="#141922" strokeWidth="1.2" />
          <rect x="9" y="40.5" width="30" height="3" rx="0.8" fill="#8C6E3A" />
        </svg>
      );
    case 'queen':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path
            d="M9 15L16 25L24 11L32 25L39 15L34 36H14L9 15Z"
            fill="#EAE4D7"
            stroke="#141922"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="9" cy="13.5" r="2.3" fill="#E6C882" stroke="#141922" strokeWidth="1" />
          <circle cx="24" cy="9.5" r="2.6" fill="#E6C882" stroke="#141922" strokeWidth="1" />
          <circle cx="39" cy="13.5" r="2.3" fill="#E6C882" stroke="#141922" strokeWidth="1" />
          <rect x="11" y="36" width="26" height="4.5" rx="1" fill="#C8A258" stroke="#141922" strokeWidth="1.2" />
          <rect x="9" y="40.5" width="30" height="3" rx="0.8" fill="#8C6E3A" />
        </svg>
      );
    case 'king':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M24 5V15M19.5 9.5H28.5" stroke="#E6C882" strokeWidth="3.2" strokeLinecap="square" />
          <path
            d="M14 17H34L31 36H17L14 17Z"
            fill="#EAE4D7"
            stroke="#141922"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <rect x="15" y="16" width="18" height="3" fill="#C8A258" stroke="#141922" strokeWidth="1" />
          <rect x="11" y="36" width="26" height="4.5" rx="1" fill="#C8A258" stroke="#141922" strokeWidth="1.2" />
          <rect x="9" y="40.5" width="30" height="3" rx="0.8" fill="#8C6E3A" />
        </svg>
      );
  }
}

export function ModifierIcon({
  id,
  className = 'w-28 h-28',
}: {
  id: ModifierId;
  className?: string;
}) {
  const uid = `mg_${id}`;

  switch (id) {
    case 'overcharge':
      return (
        <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${uid}_emboss`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#090603" floodOpacity="0.88" />
            </filter>
            <linearGradient id={`${uid}_gold`} x1="16" y1="10" x2="104" y2="110" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF5CC" />
              <stop offset="32%" stopColor="#E4BA66" />
              <stop offset="68%" stopColor="#A67C32" />
              <stop offset="100%" stopColor="#5C4014" />
            </linearGradient>
            <radialGradient id={`${uid}_glow`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFBE0" />
              <stop offset="32%" stopColor="#FFA830" />
              <stop offset="68%" stopColor="#FF5408" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#FF3800" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="60" r="40" fill={`url(#${uid}_glow)`} opacity="0.85" />
          <g filter={`url(#${uid}_emboss)`}>
            {/* Outer Forged 5x5 Cross Frame */}
            <path
              d="M44 12H76V44H108V76H76V108H44V76H12V44H44V12Z"
              fill="#19130F"
              fillOpacity="0.8"
              stroke={`url(#${uid}_gold)`}
              strokeWidth="3.2"
              strokeLinejoin="miter"
            />
            {/* Inner recessed brass rail */}
            <path
              d="M49 18H71V49H102V71H71V102H49V71H18V49H49V18Z"
              fill="none"
              stroke="#FFE7A6"
              strokeOpacity="0.35"
              strokeWidth="1"
            />
            {/* 4 Cardinal Forged Strike Arrows */}
            <path d="M60 15L69 29H63.5V48H56.5V29H51L60 15Z" fill={`url(#${uid}_gold)`} stroke="#231608" strokeWidth="1.2" />
            <path d="M60 105L51 91H56.5V72H63.5V91H69L60 105Z" fill={`url(#${uid}_gold)`} stroke="#231608" strokeWidth="1.2" />
            <path d="M15 60L29 51V56.5H48V63.5H29V69L15 60Z" fill={`url(#${uid}_gold)`} stroke="#231608" strokeWidth="1.2" />
            <path d="M105 60L91 69V63.5H72V56.5H91V51L105 60Z" fill={`url(#${uid}_gold)`} stroke="#231608" strokeWidth="1.2" />
            {/* 4 Diagonal Expansion Arrows */}
            <path d="M20 20L37 25L33 29L45 41L41 45L29 33L25 37L20 20Z" fill={`url(#${uid}_gold)`} stroke="#231608" strokeWidth="1.1" />
            <path d="M100 20L95 37L91 33L79 45L75 41L87 29L83 25L100 20Z" fill={`url(#${uid}_gold)`} stroke="#231608" strokeWidth="1.1" />
            <path d="M20 100L25 83L29 87L41 75L45 79L33 91L37 95L20 100Z" fill={`url(#${uid}_gold)`} stroke="#231608" strokeWidth="1.1" />
            <path d="M100 100L83 95L87 91L75 79L79 75L91 87L95 83L100 100Z" fill={`url(#${uid}_gold)`} stroke="#231608" strokeWidth="1.1" />
            {/* Incandescent Molten Cross Core */}
            <path d="M60 40V80M40 60H80" stroke="#FFF4C4" strokeWidth="4.2" strokeLinecap="round" />
            <rect x="51" y="51" width="18" height="18" transform="rotate(45 60 60)" fill="#FFF9DE" stroke="#FF7812" strokeWidth="2.8" />
          </g>
        </svg>
      );

    case 'shrapnel':
      return (
        <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${uid}_emboss`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#090603" floodOpacity="0.88" />
            </filter>
            <linearGradient id={`${uid}_gold`} x1="16" y1="10" x2="104" y2="110" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF6D2" />
              <stop offset="38%" stopColor="#E4BA66" />
              <stop offset="72%" stopColor="#A67A30" />
              <stop offset="100%" stopColor="#5C3F14" />
            </linearGradient>
            <radialGradient id={`${uid}_glow`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFBE0" />
              <stop offset="34%" stopColor="#FFA228" />
              <stop offset="70%" stopColor="#FF4804" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#FF3000" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="60" r="38" fill={`url(#${uid}_glow)`} opacity="0.88" />
          <g filter={`url(#${uid}_emboss)`}>
            {/* 8 Sculpted Shrapnel Spear-Rays Radiating Outward */}
            <polygon points="60,8 67,33 60,44 53,33" fill={`url(#${uid}_gold)`} stroke="#1B130B" strokeWidth="1.4" />
            <polygon points="60,112 53,87 60,76 67,87" fill={`url(#${uid}_gold)`} stroke="#1B130B" strokeWidth="1.4" />
            <polygon points="8,60 33,53 44,60 33,67" fill={`url(#${uid}_gold)`} stroke="#1B130B" strokeWidth="1.4" />
            <polygon points="112,60 87,67 76,60 87,53" fill={`url(#${uid}_gold)`} stroke="#1B130B" strokeWidth="1.4" />
            <polygon points="19,19 42,34 47,47 34,42" fill={`url(#${uid}_gold)`} stroke="#1B130B" strokeWidth="1.4" />
            <polygon points="101,19 86,42 73,47 78,34" fill={`url(#${uid}_gold)`} stroke="#1B130B" strokeWidth="1.4" />
            <polygon points="19,101 34,78 47,73 42,86" fill={`url(#${uid}_gold)`} stroke="#1B130B" strokeWidth="1.4" />
            <polygon points="101,101 78,86 73,73 86,78" fill={`url(#${uid}_gold)`} stroke="#1B130B" strokeWidth="1.4" />
            {/* Secondary Razor Shard Fragments */}
            <polygon points="39,17 49,38 41,36" fill="#FCE098" stroke="#1B130B" strokeWidth="1" />
            <polygon points="83,19 75,39 70,33" fill="#FCE098" stroke="#1B130B" strokeWidth="1" />
            <polygon points="17,81 37,71 39,78" fill="#FCE098" stroke="#1B130B" strokeWidth="1" />
            <polygon points="102,82 82,73 87,68" fill="#FCE098" stroke="#1B130B" strokeWidth="1" />
            {/* Incandescent Starburst Core */}
            <polygon
              points="60,41 66,54 79,60 66,66 60,79 54,66 41,60 54,54"
              fill="#FFF9DA"
              stroke="#FF7C14"
              strokeWidth="2"
            />
          </g>
        </svg>
      );

    case 'add_knight':
      return (
        <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${uid}_emboss`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3.5" stdDeviation="2.8" floodColor="#080502" floodOpacity="0.9" />
            </filter>
            <linearGradient id={`${uid}_gold`} x1="24" y1="14" x2="92" y2="106" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF5CE" />
              <stop offset="36%" stopColor="#E4BA66" />
              <stop offset="72%" stopColor="#A57B32" />
              <stop offset="100%" stopColor="#5D4015" />
            </linearGradient>
          </defs>
          <g filter={`url(#${uid}_emboss)`}>
            {/* Sweeping Golden Momentum Arcs */}
            <path
              d="M16 90C34 72 62 63 97 62"
              stroke={`url(#${uid}_gold)`}
              strokeWidth="4.6"
              strokeLinecap="round"
            />
            <polygon points="106,62 90,54 93,62 90,70" fill="#FFEBA8" stroke="#1B1208" strokeWidth="1" />
            <path
              d="M21 98C38 83 58 76 82 75"
              stroke="#B58A3C"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {/* Sculpted Faceted Golden Chess Knight */}
            <path
              d="M35 86L42 58L34 49L40 34L55 20L64 16L68 27L85 40L80 54L65 50L59 58L77 86H35Z"
              fill={`url(#${uid}_gold)`}
              stroke="#1A120A"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Highlight plane along forehead & arched mane */}
            <path d="M55 20L64 16L67 27L52 38L44 35L55 20Z" fill="#FFF2C4" fillOpacity="0.45" />
            <path d="M46 36L59 27M66 37L74 41" stroke="#624215" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="62" cy="34" r="2.3" fill="#1A120A" />
            {/* Pedestal Plinth */}
            <rect x="30" y="86" width="54" height="9" rx="1.5" fill={`url(#${uid}_gold)`} stroke="#1A120A" strokeWidth="2" />
            <rect x="26" y="95" width="62" height="7.5" rx="1.5" fill="#8C662C" stroke="#1A120A" strokeWidth="1.8" />
            {/* Bold Forged +1 Emblem */}
            <text
              x="83"
              y="42"
              fill="#FFF0BC"
              fontFamily="Cinzel, Georgia, serif"
              fontWeight="800"
              fontSize="25"
              stroke="#1A120A"
              strokeWidth="1"
            >
              +1
            </text>
          </g>
        </svg>
      );

    case 'add_rook':
      return (
        <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${uid}_emboss`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3.5" stdDeviation="2.8" floodColor="#080502" floodOpacity="0.9" />
            </filter>
            <linearGradient id={`${uid}_gold`} x1="24" y1="14" x2="92" y2="106" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF5CE" />
              <stop offset="38%" stopColor="#E4BA66" />
              <stop offset="72%" stopColor="#A57B32" />
              <stop offset="100%" stopColor="#5D4015" />
            </linearGradient>
          </defs>
          <path d="M16 62H104M56 16V102" stroke="#E4BA66" strokeOpacity="0.32" strokeWidth="2.2" strokeDasharray="4 4" />
          <g filter={`url(#${uid}_emboss)`}>
            <path
              d="M32 24H43V35H51V24H61V35H69V24H80V44L72 50V86H40V50L32 44V24Z"
              fill={`url(#${uid}_gold)`}
              stroke="#1A120A"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <rect x="38" y="47" width="36" height="6" fill="#FFF0BC" stroke="#1A120A" strokeWidth="1.6" />
            <rect x="30" y="86" width="52" height="9" rx="1.5" fill={`url(#${uid}_gold)`} stroke="#1A120A" strokeWidth="2" />
            <rect x="26" y="95" width="60" height="7" rx="1.5" fill="#8C662C" stroke="#1A120A" strokeWidth="1.8" />
            <text
              x="82"
              y="44"
              fill="#FFF0BC"
              fontFamily="Cinzel, Georgia, serif"
              fontWeight="800"
              fontSize="25"
              stroke="#1A120A"
              strokeWidth="1"
            >
              +1
            </text>
          </g>
        </svg>
      );

    case 'add_bishop':
      return (
        <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${uid}_emboss`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3.5" stdDeviation="2.8" floodColor="#080502" floodOpacity="0.9" />
            </filter>
            <linearGradient id={`${uid}_gold`} x1="24" y1="14" x2="92" y2="106" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF5CE" />
              <stop offset="38%" stopColor="#E4BA66" />
              <stop offset="72%" stopColor="#A57B32" />
              <stop offset="100%" stopColor="#5D4015" />
            </linearGradient>
          </defs>
          <path d="M20 20L96 96M96 20L20 96" stroke="#FFAE42" strokeOpacity="0.36" strokeWidth="2.4" />
          <g filter={`url(#${uid}_emboss)`}>
            <circle cx="56" cy="20" r="6" fill="#FFF0BC" stroke="#1A120A" strokeWidth="2" />
            <path
              d="M56 26C41 36 35 49 40 62L36 86H76L72 62C77 49 71 36 56 26Z"
              fill={`url(#${uid}_gold)`}
              stroke="#1A120A"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M49 42L63 56" stroke="#1A120A" strokeWidth="3.6" strokeLinecap="round" />
            <rect x="38" y="61" width="36" height="5.5" fill="#FFF0BC" stroke="#1A120A" strokeWidth="1.5" />
            <rect x="30" y="86" width="52" height="9" rx="1.5" fill={`url(#${uid}_gold)`} stroke="#1A120A" strokeWidth="2" />
            <rect x="26" y="95" width="60" height="7" rx="1.5" fill="#8C662C" stroke="#1A120A" strokeWidth="1.8" />
            <text
              x="82"
              y="44"
              fill="#FFF0BC"
              fontFamily="Cinzel, Georgia, serif"
              fontWeight="800"
              fontSize="25"
              stroke="#1A120A"
              strokeWidth="1"
            >
              +1
            </text>
          </g>
        </svg>
      );

    case 'blast_proof_king':
      return (
        <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${uid}_emboss`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3.5" stdDeviation="2.8" floodColor="#06080E" floodOpacity="0.9" />
            </filter>
            <linearGradient id={`${uid}_gold`} x1="22" y1="12" x2="98" y2="108" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF5CE" />
              <stop offset="40%" stopColor="#E4BA66" />
              <stop offset="75%" stopColor="#9E742C" />
              <stop offset="100%" stopColor="#5A3E14" />
            </linearGradient>
            <radialGradient id={`${uid}_aegis`} cx="50%" cy="46%" r="52%">
              <stop offset="0%" stopColor="#96EAFF" stopOpacity="0.45" />
              <stop offset="65%" stopColor="#2692C4" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0E1C28" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="58" r="42" fill={`url(#${uid}_aegis)`} />
          <g filter={`url(#${uid}_emboss)`}>
            <path
              d="M60 12L97 27V58C97 83 81 99 60 109C39 99 23 83 23 58V27L60 12Z"
              fill="#132230"
              stroke={`url(#${uid}_gold)`}
              strokeWidth="4.4"
            />
            <path
              d="M60 21L89 32V58C89 77 76 91 60 99C44 91 31 77 31 58V32L60 21Z"
              fill="#56D4FF"
              fillOpacity="0.16"
              stroke="#86E4FF"
              strokeWidth="2"
            />
            <path d="M60 31V52M50 40H70" stroke="#FFF2C4" strokeWidth="4.5" strokeLinecap="square" />
            <path d="M42 56H78L71 81H49L42 56Z" fill={`url(#${uid}_gold)`} stroke="#141922" strokeWidth="2.2" />
            <rect x="46" y="81" width="28" height="5.5" fill="#86E4FF" />
          </g>
        </svg>
      );

    case 'blast_proof_knights':
      return (
        <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${uid}_emboss`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3.5" stdDeviation="2.8" floodColor="#080502" floodOpacity="0.92" />
            </filter>
            <linearGradient id={`${uid}_gold`} x1="22" y1="12" x2="98" y2="108" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF5CE" />
              <stop offset="38%" stopColor="#E4BA66" />
              <stop offset="72%" stopColor="#A57B32" />
              <stop offset="100%" stopColor="#5D4015" />
            </linearGradient>
            <radialGradient id={`${uid}_ember`} cx="50%" cy="54%" r="48%">
              <stop offset="0%" stopColor="#FFA838" stopOpacity="0.45" />
              <stop offset="70%" stopColor="#C84608" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="60" r="44" fill={`url(#${uid}_ember)`} />
          <g filter={`url(#${uid}_emboss)`}>
            <path
              d="M60 12L97 27V58C97 83 81 99 60 109C39 99 23 83 23 58V27L60 12Z"
              fill="#1E1813"
              stroke={`url(#${uid}_gold)`}
              strokeWidth="4.4"
            />
            <path
              d="M60 20L89 32V58C89 77 76 91 60 99C44 91 31 77 31 58V32L60 20Z"
              fill="none"
              stroke="#FFE7A6"
              strokeOpacity="0.4"
              strokeWidth="1.4"
            />
            <path
              d="M42 82L48 59L42 53L46 41L58 30L66 27L68 36L82 46L77 56L65 53L60 60L75 82H42Z"
              fill={`url(#${uid}_gold)`}
              stroke="#1A120A"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M58 30L66 27L67 36L53 45L47 41L58 30Z" fill="#FFF2C4" fillOpacity="0.4" />
            <rect x="39" y="82" width="42" height="6.5" rx="1" fill="#FFF0BC" stroke="#1A120A" strokeWidth="1.6" />
          </g>
        </svg>
      );

    case 'extra_cores':
      return (
        <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${uid}_emboss`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#090502" floodOpacity="0.9" />
            </filter>
            <linearGradient id={`${uid}_gold`} x1="18" y1="14" x2="102" y2="106" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF5CE" />
              <stop offset="45%" stopColor="#E0B45C" />
              <stop offset="100%" stopColor="#7C5620" />
            </linearGradient>
            <radialGradient id={`${uid}_lava`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFBE0" />
              <stop offset="48%" stopColor="#FF921E" />
              <stop offset="100%" stopColor="#C83000" />
            </radialGradient>
          </defs>
          <path d="M60 36L35 78M60 36L85 78M35 78H85" stroke="#FFB84A" strokeWidth="3.6" strokeDasharray="5 3" />
          <g filter={`url(#${uid}_emboss)`}>
            <polygon points="60,15 79,25 79,47 60,57 41,47 41,25" fill="#1E1510" stroke={`url(#${uid}_gold)`} strokeWidth="3.2" />
            <polygon points="60,23 71,36 60,49 49,36" fill={`url(#${uid}_lava)`} />
            <polygon points="35,57 54,67 54,89 35,99 16,89 16,67" fill="#1E1510" stroke={`url(#${uid}_gold)`} strokeWidth="3.2" />
            <polygon points="35,65 46,78 35,91 24,78" fill={`url(#${uid}_lava)`} />
            <polygon points="85,57 104,67 104,89 85,99 66,89 66,67" fill="#1E1510" stroke={`url(#${uid}_gold)`} strokeWidth="3.2" />
            <polygon points="85,65 96,78 85,91 74,78" fill={`url(#${uid}_lava)`} />
          </g>
        </svg>
      );

    case 'recycler':
      return (
        <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${uid}_emboss`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#080502" floodOpacity="0.9" />
            </filter>
            <linearGradient id={`${uid}_gold`} x1="20" y1="16" x2="100" y2="104" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF5CE" />
              <stop offset="42%" stopColor="#E2B65E" />
              <stop offset="100%" stopColor="#7C5620" />
            </linearGradient>
          </defs>
          <g filter={`url(#${uid}_emboss)`}>
            <path d="M25 52A36 36 0 0 1 88 35" stroke={`url(#${uid}_gold)`} strokeWidth="6.5" strokeLinecap="round" />
            <polygon points="95,46 95,24 76,34" fill="#FFF0BC" stroke="#1A120A" strokeWidth="1.2" />
            <path d="M95 68A36 36 0 0 1 32 85" stroke={`url(#${uid}_gold)`} strokeWidth="6.5" strokeLinecap="round" />
            <polygon points="25,74 25,96 44,86" fill="#FFF0BC" stroke="#1A120A" strokeWidth="1.2" />
            <circle cx="60" cy="48" r="8.5" fill="#FFF4C8" stroke="#FF8418" strokeWidth="2.2" />
            <path d="M51 58H69L73 77H47L51 58Z" fill={`url(#${uid}_gold)`} stroke="#1A120A" strokeWidth="2" />
            <rect x="43" y="77" width="34" height="6.5" rx="1" fill="#64E8B0" stroke="#1A120A" strokeWidth="1.4" />
          </g>
        </svg>
      );

    case 'kamikaze_pawn':
      return (
        <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${uid}_emboss`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3.5" stdDeviation="2.8" floodColor="#080502" floodOpacity="0.92" />
            </filter>
            <linearGradient id={`${uid}_gold`} x1="28" y1="12" x2="92" y2="108" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF5CE" />
              <stop offset="38%" stopColor="#E4BA66" />
              <stop offset="72%" stopColor="#A57B32" />
              <stop offset="100%" stopColor="#5D4015" />
            </linearGradient>
            <radialGradient id={`${uid}_surge`} cx="50%" cy="38%" r="48%">
              <stop offset="0%" stopColor="#FFB038" stopOpacity="0.58" />
              <stop offset="65%" stopColor="#FF5208" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="48" r="42" fill={`url(#${uid}_surge)`} />
          <g filter={`url(#${uid}_emboss)`}>
            {/* Twin Forged Surging Blast Chevrons */}
            <polygon points="60,11 90,38 75,38 60,24 45,38 30,38" fill="#FF9828" stroke="#1A120A" strokeWidth="1.8" />
            <polygon points="60,29 86,54 72,54 60,42 48,54 34,54" fill={`url(#${uid}_gold)`} stroke="#1A120A" strokeWidth="1.8" />
            {/* Sculpted Forged Spearhead Pawn */}
            <circle cx="60" cy="64" r="10" fill="#FFF4C8" stroke="#1A120A" strokeWidth="2.2" />
            <rect x="49" y="73" width="22" height="4.5" rx="1" fill="#FFE6A4" stroke="#1A120A" strokeWidth="1.4" />
            <path d="M49 77H71L77 94H43L49 77Z" fill={`url(#${uid}_gold)`} stroke="#1A120A" strokeWidth="2.2" />
            <rect x="37" y="94" width="46" height="8" rx="1.5" fill={`url(#${uid}_gold)`} stroke="#1A120A" strokeWidth="2" />
          </g>
        </svg>
      );
  }
}
