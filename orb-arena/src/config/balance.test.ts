import { describe, expect, it } from 'vitest';
import { arenaSizeForFighterCount, AXE, BOMB, BOOMERANG, CROSSBOW, CROSSOVER, CROSSOVER_FIGHTERS, DRILL, fireballExplosionRadius, MACE, SEASON_ONE_FIGHTERS, SEASON_THREE_FIGHTERS, SEASON_TWO_FIGHTERS, shieldWidthForSize, UNARMED, WEAPONS } from './balance';

describe('arenaSizeForFighterCount', () => {
  it('concentra la arena cuando participan menos orbes', () => {
    expect(arenaSizeForFighterCount(2)).toBe(600);
    expect(arenaSizeForFighterCount(3)).toBe(710);
    expect(arenaSizeForFighterCount(4)).toBe(820);
    expect(arenaSizeForFighterCount(5)).toBe(920);
    expect(arenaSizeForFighterCount(6)).toBe(1020);
    expect(arenaSizeForFighterCount(7)).toBe(1120);
    expect(arenaSizeForFighterCount(8)).toBe(1220);
    expect(arenaSizeForFighterCount(9)).toBe(1320);
    expect(arenaSizeForFighterCount(10)).toBe(1420);
  });

  it('incluye Hacha, Boomerang, Maza y Ballesta en la temporada tres', () => {
    expect(SEASON_THREE_FIGHTERS).toHaveLength(4);
    expect(SEASON_THREE_FIGHTERS.every((fighter) => fighter.season === 3)).toBe(true);
    expect(WEAPONS.axe.initialCriticalChance).toBe(AXE.initialCriticalChance);
    expect(WEAPONS.axe.initialCriticalMultiplier).toBe(AXE.initialCriticalMultiplier);
    expect(BOOMERANG.damageGrowth).toBe(2);
    expect(WEAPONS.boomerang.damage).toBe(1);
    expect(WEAPONS.mace.initialMaceSize).toBe(MACE.headRadius);
    expect(MACE.growthPerHit).toBe(0.5);
    expect(WEAPONS.crossbow.damage).toBe(1);
    expect(CROSSBOW.damageGrowth).toBe(2);
  });

  it('inicia varita y escudo en nivel uno', () => {
    expect(WEAPONS.wand.damage).toBe(1);
    expect(WEAPONS.wand.initialExplosionSize).toBe(1);
    expect(WEAPONS.shield.initialShieldSize).toBe(1);
  });

  it('hace crecer físicamente la explosión y el ancho del escudo', () => {
    expect(fireballExplosionRadius(1)).toBe(70);
    expect(fireballExplosionRadius(2)).toBeGreaterThan(fireballExplosionRadius(1));
    expect(shieldWidthForSize(2)).toBeGreaterThan(shieldWidthForSize(1));
  });

  it('inicia el desarmado con velocidad máxima mejorada y la guadaña con daño uno', () => {
    expect(WEAPONS.unarmed.initialMaxSpeed).toBe(4.2);
    expect(WEAPONS.scythe.damage).toBe(1);
  });

  it('agrupa los ocho combatientes actuales en la temporada uno', () => {
    expect(SEASON_ONE_FIGHTERS).toHaveLength(8);
    expect(SEASON_ONE_FIGHTERS.every((fighter) => fighter.season === 1)).toBe(true);
    expect(UNARMED.gravityForce).toBe(0.00045);
  });

  it('inicia la temporada dos con llave inglesa y katana', () => {
    expect(SEASON_TWO_FIGHTERS).toHaveLength(8);
    expect(SEASON_TWO_FIGHTERS.every((fighter) => fighter.season === 2)).toBe(true);
    expect(WEAPONS.katana.initialCutCount).toBe(1);
    expect(WEAPONS.hammer.angularSpeed).toBe(1);
    expect(WEAPONS.hammer.initialMaxAngularSpeed).toBe(3);
  });

  it('abre Crossover con Aplastador y Órbita', () => {
    expect(CROSSOVER_FIGHTERS).toHaveLength(9);
    expect(CROSSOVER_FIGHTERS.every((fighter) => fighter.season === 'Crossover')).toBe(true);
    expect(WEAPONS.crusher.damage).toBe(1);
    expect(WEAPONS.orbit.initialSatelliteCount).toBe(0);
    expect(WEAPONS.giant.initialSizeLevel).toBe(0);
    expect(WEAPONS.giant.damage).toBe(1);
    expect(WEAPONS.laser.initialLaserCooldownMs).toBe(900);
    expect(WEAPONS.laser.range).toBe(0);
    expect(WEAPONS.lyna.initialLynaOrbCount).toBe(0);
    expect(WEAPONS.duplicator.damage).toBe(0);
    expect(WEAPONS.exploder.initialBombCount).toBe(1);
    expect(BOMB.dropIntervalMs).toBe(5_000);
    expect(BOMB.gravityForce).toBeGreaterThan(0);
    expect(WEAPONS.fast.initialMaxSpeed).toBe(8.8);
    expect(WEAPONS.fast.damage).toBe(1);
    expect(CROSSOVER.fastSpeedGrowth).toBeGreaterThan(0);
    expect(WEAPONS.drill.damage).toBe(0);
    expect(DRILL.stunDurationMs).toBeGreaterThan(0);
  });
});

describe('balance inicial de armas', () => {
  it('inicia daga y arco con un punto de daño y el arco con tres flechas', () => {
    expect(WEAPONS.dagger.damage).toBe(1);
    expect(WEAPONS.bow.damage).toBe(1);
    expect(WEAPONS.bow.initialBurstSize).toBe(3);
  });
});
