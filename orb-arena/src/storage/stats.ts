import type { WeaponType } from '../types';

const STORAGE_KEY = 'orb-arena-stats-v1';

export interface ArenaStats {
  battles: number;
  victories: number;
  weaponWins: Record<WeaponType, number>;
}

const EMPTY_STATS: ArenaStats = {
  battles: 0,
  victories: 0,
  weaponWins: {
    sword: 0, dagger: 0, spear: 0, bow: 0, wand: 0,
    shield: 0, scythe: 0, unarmed: 0, wrench: 0, katana: 0, joust: 0, shuriken: 0, grimoire: 0, scepter: 0, bottle: 0, hammer: 0, crusher: 0, orbit: 0, giant: 0, laser: 0, lyna: 0, duplicator: 0, exploder: 0, fast: 0, drill: 0, axe: 0, boomerang: 0, mace: 0, crossbow: 0,
  },
};

export function loadStats(): ArenaStats {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<ArenaStats> | null;
    if (!parsed) return structuredClone(EMPTY_STATS);
    return {
      battles: Number(parsed.battles) || 0,
      victories: Number(parsed.victories) || 0,
      weaponWins: { ...EMPTY_STATS.weaponWins, ...parsed.weaponWins },
    };
  } catch {
    return structuredClone(EMPTY_STATS);
  }
}

export function recordBattle(winnerWeapon: WeaponType | null): ArenaStats {
  const stats = loadStats();
  stats.battles += 1;
  if (winnerWeapon) {
    stats.victories += 1;
    stats.weaponWins[winnerWeapon] += 1;
  }
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(stats)); } catch { /* Private mode. */ }
  return stats;
}
