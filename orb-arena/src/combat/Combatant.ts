import Phaser from 'phaser';
import { ARENA, UNARMED, WEAPONS } from '../config/balance';
import type { FighterSelection, WeaponType } from '../types';
import type { FighterHudState } from '../events';
import { OrbitWeapon } from '../weapons/OrbitWeapon';

export const COLLISION = {
  fighter: 0x0001,
  wall: 0x0002,
  projectile: 0x0004,
  turret: 0x0008,
} as const;

export interface CombatantOptions {
  team?: 'A' | 'B';
  radius?: number;
  isClone?: boolean;
  canClone?: boolean;
  cloneOwnerId?: string;
  generation?: number;
  visualSelection?: FighterSelection;
  visualWeaponType?: WeaponType;
  canDuplicate?: boolean;
  duplicateOwnerId?: string;
}

export class Combatant {
  readonly team?: 'A' | 'B';
  readonly id: string;
  readonly orb: Phaser.Physics.Matter.Image;
  readonly weapon: OrbitWeapon;
  readonly selection: FighterSelection;
  readonly maxHealth: number;
  radius: number;
  readonly isClone: boolean;
  readonly canClone: boolean;
  readonly cloneOwnerId?: string;
  readonly generation: number;
  readonly visualSelection: FighterSelection;
  readonly visualWeaponType: WeaponType;
  readonly canDuplicate: boolean;
  readonly duplicateOwnerId?: string;
  health: number;
  poisonStacks = 0;
  alive = true;
  stunned = false;
  private invulnerable = false;
  private readonly ring: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private ringRadius = -1;

  constructor(
    private readonly scene: Phaser.Scene,
    selection: FighterSelection,
    index: number,
    x: number,
    y: number,
    maxHealth: number,
    initialAngle: number,
    options: CombatantOptions = {},
  ) {
    this.id = `fighter-${index}`;
    this.team = options.team ?? selection.team;
    this.selection = selection;
    this.maxHealth = Math.max(1, maxHealth);
    this.health = this.maxHealth;
    this.radius = options.radius ?? ARENA.orbRadius;
    this.isClone = options.isClone ?? false;
    this.canClone = options.canClone ?? (selection.weapon === 'grimoire' && !this.isClone);
    this.cloneOwnerId = options.cloneOwnerId;
    this.generation = options.generation ?? 0;
    this.visualSelection = options.visualSelection ?? selection;
    this.visualWeaponType = options.visualWeaponType ?? selection.weapon;
    this.canDuplicate = options.canDuplicate ?? (selection.weapon === 'duplicator' && !this.isClone);
    this.duplicateOwnerId = options.duplicateOwnerId;
    this.orb = scene.matter.add.image(x, y, 'orb', undefined, {
      shape: { type: 'circle', radius: this.radius },
      restitution: 1,
      friction: 0,
      frictionAir: 0,
    });
    this.orb.setTint(this.visualSelection.color).setBounce(1).setFriction(0, 0, 0).setFixedRotation();
    this.orb.setScale(this.radius / ARENA.orbRadius);
    this.orb.setCollisionCategory(COLLISION.fighter)
      .setCollidesWith([COLLISION.fighter, COLLISION.wall, COLLISION.turret]);
    const body = this.orb.body as MatterJS.BodyType;
    body.label = this.id;
    this.ring = scene.add.graphics().setDepth(3);
    this.label = scene.add.text(x, y, this.visualSelection.name.slice(0, 2), {
      fontFamily: 'ui-monospace, monospace', fontSize: '12px', fontStyle: 'bold', color: '#10131b',
    }).setOrigin(0.5).setDepth(4);
    this.weapon = new OrbitWeapon(scene, this, initialAngle);
  }

  get x(): number { return this.orb.x; }
  get y(): number { return this.orb.y; }
  get displayName(): string { return this.visualSelection.name; }
  get visualColor(): number { return this.visualSelection.color; }
  get visualColorCss(): string { return this.visualSelection.colorCss; }

  update(deltaSeconds: number, spinDirection: number, globalSpeed: number, render = true): void {
    if (!this.alive) return;
    if (this.stunned) {
      this.orb.setVelocity(0, 0);
      if (render) this.render();
      return;
    }
    this.weapon.update(deltaSeconds, spinDirection, false);
    if (this.selection.weapon === 'unarmed') {
      this.orb.applyForce(new Phaser.Math.Vector2(0, UNARMED.gravityForce));
    }
    this.keepMoving(globalSpeed);
    if (render) this.render();
  }

  render(): void {
    if (!this.alive) return;
    this.weapon.render();
    if (this.ringRadius !== this.radius) {
      this.ring.clear()
        .lineStyle(2, 0xffffff, 0.25).strokeCircle(0, 0, Math.max(4, this.radius - 4))
        .lineStyle(2, this.visualColor, 0.55).strokeCircle(0, 0, this.radius + 4);
      this.ringRadius = this.radius;
    }
    this.ring.setPosition(this.x, this.y);
    this.label.setPosition(this.x, this.y);
  }

  damage(amount: number): number {
    if (!this.alive || this.invulnerable) return 0;
    const applied = Math.min(this.health, amount);
    this.health = Math.max(0, this.health - amount);
    this.orb.setTint(0xffffff);
    this.scene.time.delayedCall(65, () => {
      if (this.alive) this.orb.setTint(this.visualColor);
    });
    return applied;
  }

  setInvulnerable(enabled: boolean): void { this.invulnerable = enabled; }

  setStunned(enabled: boolean): void {
    if (!this.alive || this.stunned === enabled) return;
    this.stunned = enabled;
    const alpha = enabled ? 0.62 : 1;
    this.orb.setAlpha(alpha);
    this.ring.setAlpha(alpha);
    this.label.setAlpha(alpha);
    if (enabled) this.orb.setVelocity(0, 0);
  }

  heal(amount: number, allowOverheal = false): number {
    if (!this.alive) return 0;
    const previous = this.health;
    this.health = allowOverheal ? this.health + amount : Math.min(this.maxHealth, this.health + amount);
    return this.health - previous;
  }

  addPoison(amount: number): number {
    if (!this.alive) return this.poisonStacks;
    this.poisonStacks += amount;
    return this.poisonStacks;
  }

  growRadius(amount: number): number {
    if (!this.alive || amount <= 0) return this.radius;
    const previousRadius = this.radius;
    this.radius += amount;
    const scaleFactor = this.radius / previousRadius;
    this.orb.setScale(this.orb.scaleX * scaleFactor, this.orb.scaleY * scaleFactor);
    return this.radius;
  }

  increaseSpeed(amount: number): number {
    if (!this.alive || amount <= 0) return 0;
    const body = this.orb.body as MatterJS.BodyType;
    const current = Math.hypot(body.velocity.x, body.velocity.y);
    const next = current + amount;
    const angle = current > 0.05 ? Math.atan2(body.velocity.y, body.velocity.x) : this.weapon.angle;
    this.orb.setVelocity(Math.cos(angle) * next, Math.sin(angle) * next);
    return next;
  }

  eliminate(): void {
    if (!this.alive) return;
    this.alive = false;
    this.weapon.destroy();
    this.ring.destroy();
    this.label.destroy();
    this.orb.destroy();
  }

  hudState(): FighterHudState {
    const definition = WEAPONS[this.selection.weapon];
    return {
      id: this.id,
      team: this.team,
      name: this.displayName,
      weaponName: this.duplicateOwnerId ? `Copia · ${definition.name}` : this.isClone ? `Clon · ${definition.name}` : definition.name,
      ability: definition.ability,
      colorCss: this.visualColorCss,
      health: this.health,
      maxHealth: this.maxHealth,
      alive: this.alive,
      stat: `${this.weapon.progressionText}${this.poisonStacks > 0 ? ` · VENENO ${this.poisonStacks}` : ''}`,
    };
  }

  private keepMoving(globalSpeed: number): void {
    const body = this.orb.body as MatterJS.BodyType;
    const speed = Math.hypot(body.velocity.x, body.velocity.y);
    if (this.selection.weapon === 'fast') {
      const maintainedSpeed = this.weapon.maxSpeed * globalSpeed;
      const angle = speed > 0.08 ? Math.atan2(body.velocity.y, body.velocity.x) : this.weapon.angle;
      if (Math.abs(speed - maintainedSpeed) > 0.01) {
        this.orb.setVelocity(Math.cos(angle) * maintainedSpeed, Math.sin(angle) * maintainedSpeed);
      }
      return;
    }
    if (this.selection.weapon === 'unarmed') {
      const maximum = this.weapon.maxSpeed * globalSpeed;
      if (speed > maximum) {
        const angle = Math.atan2(body.velocity.y, body.velocity.x);
        this.orb.setVelocity(Math.cos(angle) * maximum, Math.sin(angle) * maximum);
      }
      return;
    }
    const desiredMinimum = ARENA.minSpeed * globalSpeed;
    const maximum = (this.isClone ? this.weapon.maxSpeed : ARENA.maxSpeed) * globalSpeed;
    const angle = speed > 0.08 ? Math.atan2(body.velocity.y, body.velocity.x) : this.weapon.angle;
    if (speed < desiredMinimum) {
      this.orb.setVelocity(Math.cos(angle) * desiredMinimum, Math.sin(angle) * desiredMinimum);
    } else if (speed > maximum) {
      this.orb.setVelocity(Math.cos(angle) * maximum, Math.sin(angle) * maximum);
    }
  }
}
