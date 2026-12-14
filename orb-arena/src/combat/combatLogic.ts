import type { WeaponType } from '../types';
import { AXE, BOOMERANG, CROSSBOW, CROSSOVER, DRILL, MACE } from '../config/balance';

export interface WeaponProgress {
  damage: number;
  range: number;
  angularSpeed: number;
  burstSize: number;
  explosionSize: number;
  shieldSize: number;
  maxSpeed: number;
  cutCount: number;
  shurikenBounces?: number;
  healthGain?: number;
  chargeDamage?: number;
  maxAngularSpeed?: number;
  satelliteCount?: number;
  sizeLevel?: number;
  laserCooldownMs?: number;
  lynaOrbCount?: number;
  bombCount?: number;
  criticalChance?: number;
  criticalMultiplier?: number;
  maceSize?: number;
}

export function burstShotDelays(count: number, spacingMs: number): number[] {
  return Array.from({ length: Math.max(0, count) }, (_, index) => index * spacingMs);
}

export function copyWeaponProgress(source: WeaponProgress): WeaponProgress {
  return { ...source };
}

export function advanceHammerSpin(current: number, maximum: number, acceleration: number, deltaSeconds: number): number {
  return Math.min(maximum, current + acceleration * Math.max(0, deltaSeconds));
}

export function advanceMaceMotion(
  distance: number,
  radialVelocity: number,
  angle: number,
  restingDistance: number,
  deltaSeconds: number,
): { distance: number; radialVelocity: number } {
  const delta = Math.max(0, deltaSeconds);
  const gravityAlongRope = Math.sin(angle) * MACE.gravity;
  const springAcceleration = (restingDistance - distance) * MACE.spring;
  let nextVelocity = radialVelocity + (gravityAlongRope + springAcceleration) * delta;
  let nextDistance = distance + nextVelocity * delta;
  if (nextDistance < MACE.minRange) {
    nextDistance = MACE.minRange;
    nextVelocity = Math.abs(nextVelocity) * 0.72;
  } else if (nextDistance > MACE.maxRange) {
    nextDistance = MACE.maxRange;
    nextVelocity = -Math.abs(nextVelocity) * 0.72;
  }
  return { distance: nextDistance, radialVelocity: nextVelocity };
}

export function growSlimeDps(current: number, hasEnemy: boolean, growth = 0.2): number {
  return hasEnemy ? current + growth : current;
}

export function drillHitIntervalAfterHit(current: number): number {
  return Math.max(DRILL.minimumHitIntervalMs, current - DRILL.hitIntervalReductionMs);
}

export function axeStrikeDamage(baseDamage: number, criticalChance: number, criticalMultiplier: number, roll: number): { damage: number; critical: boolean } {
  const critical = roll < Math.min(1, Math.max(0, criticalChance));
  return { damage: critical ? baseDamage * criticalMultiplier : baseDamage, critical };
}

export function progressAfterObstacleBounce(type: WeaponType, current: WeaponProgress): WeaponProgress {
  if (type === 'crusher') return { ...current, damage: current.damage + 1 };
  if (type === 'orbit') return { ...current, satelliteCount: (current.satelliteCount ?? 0) + 1 };
  if (type === 'giant') return { ...current, sizeLevel: (current.sizeLevel ?? 0) + 1 };
  if (type === 'lyna') return { ...current, lynaOrbCount: (current.lynaOrbCount ?? 0) + 1 };
  if (type === 'exploder') return { ...current, bombCount: (current.bombCount ?? 1) + 1 };
  if (type === 'fast') return { ...current, maxSpeed: current.maxSpeed + CROSSOVER.fastSpeedGrowth };
  return current;
}

export function progressAfterHit(type: WeaponType, current: WeaponProgress): WeaponProgress {
  switch (type) {
    case 'sword': return { ...current, damage: current.damage + 1 };
    case 'dagger': return { ...current, angularSpeed: current.angularSpeed + 1.5 };
    case 'spear': return { ...current, damage: current.damage + 0.5, range: current.range + 3 };
    case 'bow': return { ...current, burstSize: current.burstSize + 1 };
    case 'wand': return { ...current, damage: current.damage + 1, explosionSize: current.explosionSize + 1 };
    case 'shield': return { ...current, shieldSize: current.shieldSize + 1 };
    case 'scythe': return current;
    case 'unarmed': return { ...current, maxSpeed: current.maxSpeed + 0.5 };
    case 'wrench': return current;
    case 'katana': return { ...current, cutCount: current.cutCount + 1 };
    case 'shuriken': return { ...current, shurikenBounces: (current.shurikenBounces ?? 0) + 0.2 };
    case 'scepter': return { ...current, damage: current.damage + (current.healthGain ?? 1), healthGain: (current.healthGain ?? 1) + 0.5 };
    case 'grimoire': return current;
    case 'joust': return { ...current, chargeDamage: (current.chargeDamage ?? 1) + 2 };
    case 'bottle': return current;
    case 'hammer': return { ...current, angularSpeed: 1, maxAngularSpeed: (current.maxAngularSpeed ?? 3) + 1 };
    case 'crusher':
    case 'orbit':
    case 'giant': return current;
    case 'laser': return {
      ...current,
      laserCooldownMs: Math.max(
        CROSSOVER.laserMinimumCooldownMs,
        (current.laserCooldownMs ?? 900) - CROSSOVER.laserCooldownReductionMs,
      ),
    };
    case 'lyna':
    case 'duplicator':
    case 'exploder':
    case 'fast':
    case 'drill': return current;
    case 'axe': return {
      ...current,
      criticalChance: Math.min(1, (current.criticalChance ?? AXE.initialCriticalChance) + AXE.growthPerHit),
      criticalMultiplier: (current.criticalMultiplier ?? AXE.initialCriticalMultiplier) + AXE.growthPerHit,
    };
    case 'boomerang': return { ...current, damage: current.damage + BOOMERANG.damageGrowth };
    case 'mace': return {
      ...current,
      damage: current.damage + MACE.growthPerHit,
      maceSize: (current.maceSize ?? MACE.headRadius) + MACE.growthPerHit,
    };
    case 'crossbow': return { ...current, damage: current.damage + CROSSBOW.damageGrowth };
  }
}

export function progressionLabel(type: WeaponType, progress: WeaponProgress): string {
  switch (type) {
    case 'sword': return `DAÑO ${format(progress.damage)}`;
    case 'dagger': return `GIRO ${format(progress.angularSpeed)}×`;
    case 'spear': return `DAÑO ${format(progress.damage)} · RANGO ${format(progress.range)}`;
    case 'bow': return `RÁFAGA ×${progress.burstSize}`;
    case 'wand': return `DAÑO ${format(progress.damage)} · EXPLOSIÓN ${progress.explosionSize}`;
    case 'shield': return `ESCUDO ${progress.shieldSize}`;
    case 'scythe': return 'VENENO +1';
    case 'unarmed': return `VEL. MÁX ${format(progress.maxSpeed)}`;
    case 'wrench': return 'TORRETA ACTIVA';
    case 'katana': return `CORTES ×${progress.cutCount}`;
    case 'joust': return `EMBESTIDA ${format(progress.chargeDamage ?? 1)}`;
    case 'shuriken': return `REBOTES ${format(progress.shurikenBounces ?? 0)}`;
    case 'scepter': return `DAÑO ${format(progress.damage)} · VIDA +${format(progress.healthGain ?? 1)}`;
    case 'grimoire': return 'CLONES ACTIVOS';
    case 'bottle': return 'BABA DPS CRECIENTE';
    case 'hammer': return `GIRO ${format(progress.angularSpeed)}/${format(progress.maxAngularSpeed ?? 3)}`;
    case 'crusher': return `DAÑO ${format(progress.damage)}`;
    case 'orbit': return `ÓRBITAS ×${progress.satelliteCount ?? 0}`;
    case 'giant': return `TAMAÑO +${progress.sizeLevel ?? 0}`;
    case 'laser': return `RECARGA ${progress.laserCooldownMs ?? 900} MS`;
    case 'lyna': return `ORBITAS ×${progress.lynaOrbCount ?? 0}`;
    case 'duplicator': return 'COPIAS AUTOMÁTICAS';
    case 'exploder': return `BOMBAS ×${progress.bombCount ?? 1}`;
    case 'fast': return `VEL. MÁX ${format(progress.maxSpeed)}`;
    case 'drill': return 'TALADROS DESCENDENTES';
    case 'axe': return `CRÍTICO ${formatPercent(progress.criticalChance ?? AXE.initialCriticalChance)} · DAÑO ×${format(progress.criticalMultiplier ?? AXE.initialCriticalMultiplier)}`;
    case 'boomerang': return `DAÑO ${format(progress.damage)}`;
    case 'mace': return `DAÑO ${format(progress.damage)} · TAMAÑO ${format(progress.maceSize ?? MACE.headRadius)}`;
    case 'crossbow': return `PRÓXIMO VIROTE ${format(progress.damage)}`;
  }
}

function format(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export class ContactCooldowns {
  private readonly contacts = new Map<string, number>();

  canTrigger(attackerId: string, targetId: string, now: number, cooldownMs: number): boolean {
    const key = `${attackerId}>${targetId}`;
    const previous = this.contacts.get(key) ?? -Infinity;
    if (now - previous < cooldownMs) return false;
    this.contacts.set(key, now);
    return true;
  }

  clearFor(fighterId: string): void {
    for (const key of this.contacts.keys()) {
      const separator = key.indexOf('>');
      const attackerId = key.slice(0, separator);
      const targetId = key.slice(separator + 1);
      if (targetId === fighterId || attackerId === fighterId
        || attackerId.endsWith(`-${fighterId}`) || attackerId.startsWith(`${fighterId}-`)) {
        this.contacts.delete(key);
      }
    }
  }

  clear(): void {
    this.contacts.clear();
  }
}
