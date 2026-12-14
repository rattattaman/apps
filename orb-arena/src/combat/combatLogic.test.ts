import { describe, expect, it } from 'vitest';
import { advanceHammerSpin, advanceMaceMotion, axeStrikeDamage, burstShotDelays, ContactCooldowns, copyWeaponProgress, drillHitIntervalAfterHit, growSlimeDps, progressAfterHit, progressAfterObstacleBounce, type WeaponProgress } from './combatLogic';

const base: WeaponProgress = {
  damage: 8, range: 60, angularSpeed: 2, burstSize: 1, explosionSize: 1, shieldSize: 1, maxSpeed: 3, cutCount: 1,
};

describe('progresión de armas', () => {
  it('incrementa solo la estadística distintiva de cada arma', () => {
    expect(progressAfterHit('sword', base)).toMatchObject({ damage: 9, angularSpeed: 2 });
    expect(progressAfterHit('dagger', base)).toMatchObject({ damage: 8, angularSpeed: 3.5 });
    expect(progressAfterHit('spear', base)).toMatchObject({ damage: 8.5, range: 63 });
    expect(progressAfterHit('bow', base)).toMatchObject({ burstSize: 2 });
    expect(progressAfterHit('wand', base)).toMatchObject({ damage: 9, explosionSize: 2 });
    expect(progressAfterHit('shield', base)).toMatchObject({ shieldSize: 2 });
    expect(progressAfterHit('scythe', base)).toEqual(base);
    expect(progressAfterHit('unarmed', base)).toMatchObject({ maxSpeed: 3.5 });
    expect(progressAfterHit('wrench', base)).toEqual(base);
    expect(progressAfterHit('katana', base)).toMatchObject({ cutCount: 2 });
    expect(progressAfterHit('joust', { ...base, damage: 1, chargeDamage: 1 })).toMatchObject({ damage: 1, chargeDamage: 3 });
    expect(progressAfterHit('hammer', { ...base, angularSpeed: 2.6, maxAngularSpeed: 3 })).toMatchObject({ angularSpeed: 1, maxAngularSpeed: 4 });
    expect(progressAfterHit('axe', { ...base, criticalChance: 0.1, criticalMultiplier: 2 })).toMatchObject({ criticalChance: 0.13, criticalMultiplier: 2.03 });
    expect(progressAfterHit('boomerang', base)).toMatchObject({ damage: 10 });
    expect(progressAfterHit('mace', { ...base, damage: 1, maceSize: 13 })).toMatchObject({ damage: 1.5, maceSize: 13.5 });
    expect(progressAfterHit('crossbow', { ...base, damage: 1 })).toMatchObject({ damage: 3 });
  });

  it('limita la probabilidad crítica del hacha al 100% sin detener el crecimiento de daño', () => {
    const result = progressAfterHit('axe', { ...base, criticalChance: 0.99, criticalMultiplier: 2.6 });
    expect(result.criticalChance).toBe(1);
    expect(result.criticalMultiplier).toBeCloseTo(2.63);
  });

  it('copia toda la progresión jugable sin compartir estado mutable', () => {
    const source = { ...base, damage: 12, range: 90, angularSpeed: 5, maxSpeed: 7, burstSize: 12, explosionSize: 8, cutCount: 6, shurikenBounces: 4.2, healthGain: 3.5 };
    const copied = copyWeaponProgress(source);
    expect(copied).toEqual(source);
    expect(copied).not.toBe(source);
  });
});

describe('recarga por atacante y objetivo', () => {
  it('bloquea daño repetido y permite otros objetivos', () => {
    const cooldowns = new ContactCooldowns();
    expect(cooldowns.canTrigger('sol', 'nexo', 1000, 400)).toBe(true);
    expect(cooldowns.canTrigger('sol', 'nexo', 1200, 400)).toBe(false);
    expect(cooldowns.canTrigger('sol', 'vanta', 1200, 400)).toBe(true);
    expect(cooldowns.canTrigger('sol', 'nexo', 1400, 400)).toBe(true);
  });

  it('limpia los contactos propios sin borrar identificadores con el mismo prefijo', () => {
    const cooldowns = new ContactCooldowns();
    const ownContacts = [
      ['fighter-1', 'fighter-2'],
      ['fighter-2', 'fighter-1'],
      ['shield-fighter-1', 'fighter-2'],
      ['parry-fighter-1', 'fighter-2'],
      ['impact-fighter-1', 'fighter-2'],
      ['crusher-fighter-1', 'fighter-2'],
      ['giant-fighter-1', 'fighter-2'],
      ['fighter-1-orbit-3', 'fighter-2'],
      ['fighter-1-lyna-4', 'fighter-2'],
    ] as const;
    const unrelatedContacts = [
      ['fighter-10', 'fighter-2'],
      ['fighter-2', 'fighter-10'],
      ['shield-fighter-10', 'fighter-2'],
      ['parry-fighter-10', 'fighter-2'],
      ['fighter-10-orbit-3', 'fighter-2'],
      ['fighter-11-lyna-4', 'fighter-2'],
    ] as const;
    for (const [attacker, target] of [...ownContacts, ...unrelatedContacts]) {
      expect(cooldowns.canTrigger(attacker, target, 1000, 400)).toBe(true);
    }
    cooldowns.clearFor('fighter-1');
    for (const [attacker, target] of ownContacts) {
      expect(cooldowns.canTrigger(attacker, target, 1100, 400)).toBe(true);
    }
    for (const [attacker, target] of unrelatedContacts) {
      expect(cooldowns.canTrigger(attacker, target, 1100, 400)).toBe(false);
    }
  });

  it('reinicia todas las recargas antes de una nueva partida', () => {
    const cooldowns = new ContactCooldowns();
    cooldowns.canTrigger('fighter-0', 'fighter-1', 1000, 400);
    cooldowns.canTrigger('fighter-1-orbit-0', 'fighter-2', 1000, 400);
    cooldowns.clear();
    expect(cooldowns.canTrigger('fighter-0', 'fighter-1', 1001, 400)).toBe(true);
    expect(cooldowns.canTrigger('fighter-1-orbit-0', 'fighter-2', 1001, 400)).toBe(true);
  });
});

describe('ráfaga escalonada del arco', () => {
  it('programa cada flecha en un instante distinto', () => {
    expect(burstShotDelays(4, 80)).toEqual([0, 80, 160, 240]);
  });
});

describe('mecánicas de Frasco y Martillo', () => {
  it('acelera el martillo hasta su máximo sin sobrepasarlo', () => {
    expect(advanceHammerSpin(1, 3, 1, 0.5)).toBe(1.5);
    expect(advanceHammerSpin(2.8, 3, 1, 1)).toBe(3);
  });

  it('solo aumenta el DPS de la baba cuando hay un enemigo dentro', () => {
    expect(growSlimeDps(1, false)).toBe(1);
    expect(growSlimeDps(1, true)).toBe(1.2);
  });
});

describe('mecánica física de Maza', () => {
  it('la gravedad estira la cuerda al bajar y el muelle la encoge al subir', () => {
    const downward = advanceMaceMotion(68, 0, Math.PI / 2, 68, 0.1);
    const upward = advanceMaceMotion(68, 0, -Math.PI / 2, 68, 0.1);
    expect(downward.distance).toBeGreaterThan(68);
    expect(upward.distance).toBeLessThan(68);
  });
});

describe('mecánicas de Crossover', () => {
  it('hace progresar una sola vez la habilidad correspondiente por rebote', () => {
    expect(progressAfterObstacleBounce('crusher', base)).toMatchObject({ damage: 9 });
    expect(progressAfterObstacleBounce('orbit', { ...base, satelliteCount: 2 })).toMatchObject({ satelliteCount: 3 });
    expect(progressAfterObstacleBounce('giant', { ...base, sizeLevel: 2 })).toMatchObject({ sizeLevel: 3 });
    expect(progressAfterObstacleBounce('lyna', { ...base, lynaOrbCount: 2 })).toMatchObject({ lynaOrbCount: 3 });
    expect(progressAfterObstacleBounce('exploder', { ...base, bombCount: 3 })).toMatchObject({ bombCount: 4 });
    expect(progressAfterObstacleBounce('fast', { ...base, maxSpeed: 8.8 }).maxSpeed).toBeCloseTo(9.45);
    expect(progressAfterObstacleBounce('sword', base)).toBe(base);
  });

  it('reduce la recarga del láser sin bajar del mínimo seguro', () => {
    expect(progressAfterHit('laser', { ...base, laserCooldownMs: 900 })).toMatchObject({ laserCooldownMs: 850 });
    expect(progressAfterHit('laser', { ...base, laserCooldownMs: 160 })).toMatchObject({ laserCooldownMs: 150 });
  });

  it('acelera los impactos del taladro sin bajar de su intervalo mínimo', () => {
    expect(drillHitIntervalAfterHit(280)).toBe(240);
    expect(drillHitIntervalAfterHit(110)).toBe(90);
    expect(drillHitIntervalAfterHit(90)).toBe(90);
  });
});

describe('crítico de Hacha', () => {
  it('aplica el multiplicador únicamente cuando la tirada entra en la probabilidad', () => {
    const critical = axeStrikeDamage(3, 0.25, 2.3, 0.24);
    expect(critical.damage).toBeCloseTo(6.9);
    expect(critical.critical).toBe(true);
    expect(axeStrikeDamage(3, 0.25, 2.3, 0.25)).toEqual({ damage: 3, critical: false });
  });
});
