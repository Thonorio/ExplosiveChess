import type { ModifierDef, ModifierId } from './types';

export const MODIFIER_CATALOG: Record<ModifierId, ModifierDef> = {
  add_knight: {
    id: 'add_knight',
    name: '+1 Knight',
    category: 'Squad',
    categoryBanner: 'SQUAD REINFORCEMENT',
    description: 'Adds a Knight to your Reserve dock, ready to deploy adjacent to your King.',
    bullets: [
      'ADDS 1 KNIGHT TO RESERVE',
      'DEPLOY ANY TURN ADJACENT TO KING',
      'MOBILITY: JUMP OVER PIECES',
    ],
    motto: 'High Mobility Strike',
    footerTag: 'SQUAD · DEPLOYABLE',
    stackable: true,
  },
  add_rook: {
    id: 'add_rook',
    name: '+1 Rook',
    category: 'Squad',
    categoryBanner: 'SQUAD REINFORCEMENT',
    description: 'Adds a Rook to your Reserve dock for long-range breach lines.',
    bullets: [
      'ADDS 1 ROOK TO RESERVE',
      'FULL-RANK & FILE BREACH LINES',
      'IDEAL FOR DEEP CORE IGNITION',
    ],
    motto: 'Iron Siege Breaker',
    footerTag: 'SQUAD · DEPLOYABLE',
    stackable: true,
  },
  add_bishop: {
    id: 'add_bishop',
    name: '+1 Bishop',
    category: 'Squad',
    categoryBanner: 'SQUAD REINFORCEMENT',
    description: 'Adds a Bishop to your Reserve dock for diagonal chain strikes.',
    bullets: [
      'ADDS 1 BISHOP TO RESERVE',
      'LONG-RANGE DIAGONAL REACH',
      'SNIPES CORNER VOLATILE CORES',
    ],
    motto: 'Angled Detonation',
    footerTag: 'SQUAD · DEPLOYABLE',
    stackable: true,
  },
  overcharge: {
    id: 'overcharge',
    name: 'Overcharge',
    category: 'Blast',
    categoryBanner: 'BLAST MODIFIER',
    description: 'Expands player capture blasts from 3x3 to a 5x5 Cross (+1 tile N/S/E/W).',
    bullets: [
      'EXPANDS BLAST TO 5×5 CROSS (+)',
      'REACHES EXTRA N/S/E/W CORES',
      'DEVASTATING AREA COVERAGE',
    ],
    motto: 'Maximum Yield',
    footerTag: 'PASSIVE · MODIFIER',
    stackable: false,
  },
  shrapnel: {
    id: 'shrapnel',
    name: 'Shrapnel',
    category: 'On-Kill',
    categoryBanner: 'ON-KILL TRIGGER',
    description: 'Every enemy killed in a blast damages 1 tile behind it (+Y), triggering Cores.',
    bullets: [
      'DEBRIS FIRES 1-TILE SHOCKWAVES (+Y)',
      'TRIGGERS SECONDARY CHAIN REACTIONS',
      'CRACKS ARMORED REAR GUARDS',
    ],
    motto: 'Fragments of Destruction',
    footerTag: 'RARE · COMBAT TRIGGER',
    stackable: false,
  },
  blast_proof_king: {
    id: 'blast_proof_king',
    name: 'Aegis King',
    category: 'Defense',
    categoryBanner: 'ROYAL DEFENSE',
    description: 'Shields your King from 1 enemy blast splash (and its entire chain) per floor.',
    bullets: [
      'SURVIVES 1 ENEMY SPLASH CHAIN / FLOOR',
      'BLOCKS MULTI-CORE ENEMY CHAINS',
      'RECHARGES EVERY NEW FLOOR',
    ],
    motto: 'Unbroken Sovereign',
    footerTag: 'DEFENSE · AEGIS',
    stackable: false,
  },
  blast_proof_knights: {
    id: 'blast_proof_knights',
    name: 'Iron Knights',
    category: 'Defense',
    categoryBanner: 'SQUAD DEFENSE',
    description: 'Your Knights survive their own capture detonations intact.',
    bullets: [
      'KNIGHTS SURVIVE OWN DETONATIONS',
      'REUSABLE CHAIN-REACTION STRIKERS',
      'NO KAMIKAZE LOSS ON KNIGHT KILLS',
    ],
    motto: 'Tempered Vanguard',
    footerTag: 'DEFENSE · PASSIVE',
    stackable: false,
  },
  extra_cores: {
    id: 'extra_cores',
    name: 'Volatile Grid',
    category: 'Board',
    categoryBanner: 'ARENA HAZARD',
    description: 'Spawns +2 additional Volatile Cores on every future floor.',
    bullets: [
      '+2 VOLATILE CORES PER FLOOR',
      'STACKABLE FOR MASSIVE CHAINS',
      'TURNS BOARDS INTO POWDER KEGS',
    ],
    motto: 'Critical Mass',
    footerTag: 'BOARD · STACKABLE',
    stackable: true,
  },
  recycler: {
    id: 'recycler',
    name: 'Recycler',
    category: 'Economy',
    categoryBanner: 'SQUAD ECONOMY',
    description: 'Killing 3+ enemies in a single chain refunds a Pawn or Knight to Reserve.',
    bullets: [
      '3 KILLS IN ONE CHAIN → +1 PAWN',
      '4+ KILLS IN ONE CHAIN → +1 KNIGHT',
      'SUSTAINS RELENTLESS BLITZ RUNS',
    ],
    motto: 'Forged From Ash',
    footerTag: 'ECONOMY · TRIGGER',
    stackable: false,
  },
  kamikaze_pawn: {
    id: 'kamikaze_pawn',
    name: 'Breach Pawn',
    category: 'Tactical',
    categoryBanner: 'TACTICAL SURGE',
    description: 'Your Pawns can surge 2 tiles forward on any turn if unobstructed.',
    bullets: [
      'PAWNS MOVE 2 TILES FORWARD ANYTIME',
      'RAPID FRONT-LINE BREACHING',
      'SETS UP DIAGONAL CORE CAPTURES',
    ],
    motto: 'Relentless Advance',
    footerTag: 'TACTICAL · PASSIVE',
    stackable: false,
  },
};

export const ALL_MODIFIER_IDS: ModifierId[] = Object.keys(MODIFIER_CATALOG) as ModifierId[];

export function hasModifier(activeModifiers: ModifierId[], id: ModifierId): boolean {
  return activeModifiers.includes(id);
}

export function countModifier(activeModifiers: ModifierId[], id: ModifierId): number {
  let count = 0;
  for (const mod of activeModifiers) {
    if (mod === id) count += 1;
  }
  return count;
}

export function rollDraftOptions(
  activeModifiers: ModifierId[],
  rng: () => number,
  count = 3,
): ModifierId[] {
  const pool = ALL_MODIFIER_IDS.filter((id) => {
    const def = MODIFIER_CATALOG[id];
    if (def.stackable) return true;
    return !activeModifiers.includes(id);
  });

  const workingPool = [...pool];
  const chosen: ModifierId[] = [];

  const nonSquad = workingPool.filter((id) => MODIFIER_CATALOG[id].category !== 'Squad');
  if (nonSquad.length > 0 && count >= 2) {
    const idx = Math.floor(rng() * nonSquad.length);
    const pick = nonSquad[idx];
    chosen.push(pick);
    const removeAt = workingPool.indexOf(pick);
    if (removeAt >= 0) workingPool.splice(removeAt, 1);
  }

  while (chosen.length < count && workingPool.length > 0) {
    const idx = Math.floor(rng() * workingPool.length);
    chosen.push(workingPool[idx]);
    workingPool.splice(idx, 1);
  }

  return chosen;
}
