import Phaser from 'phaser';
import { COLLISION, type Combatant } from '../combat/Combatant';
import { BOMB, BOTTLE, CROSSBOW, DRILL, FIREBALL, PROJECTILES } from '../config/balance';
import { drillHitIntervalAfterHit } from '../combat/combatLogic';

export type ProjectileKind = 'arrow' | 'fireball' | 'bolt' | 'shuriken' | 'bottle' | 'bomb' | 'crossbow' | 'drill';

export class Projectile {
  readonly id: string;
  readonly sprite: Phaser.Physics.Matter.Image;
  readonly bornAt: number;
  bounces: number;
  alive = true;
  lastDeflectedAt = -Infinity;
  private travelledDistance = 0;
  private lastX: number;
  private lastY: number;
  private readonly drillNextHitAt = new Map<string, number>();
  private drillHitIntervalMs: number = DRILL.initialHitIntervalMs;

  constructor(
    scene: Phaser.Scene,
    readonly owner: Combatant,
    readonly damage: number,
    x: number,
    y: number,
    angle: number,
    sequence: number,
    readonly kind: ProjectileKind = 'arrow',
    readonly explosionSize = 0,
    readonly maxBounces = 0,
  ) {
    this.id = `${kind}-${sequence}`;
    this.bornAt = scene.time.now;
    this.sprite = scene.matter.add.image(x, y, kind, undefined, {
      shape: kind === 'fireball' || kind === 'bomb' || kind === 'drill'
        ? { type: 'circle', radius: kind === 'bomb' ? BOMB.radius : kind === 'drill' ? DRILL.radius : FIREBALL.radius }
        : kind === 'bottle'
          ? { type: 'circle', radius: 8 }
          : { type: 'rectangle', width: kind === 'shuriken' ? 18 : 30, height: kind === 'shuriken' ? 18 : 7 },
      isSensor: true,
      frictionAir: 0,
    });
    this.sprite.setCollisionCategory(COLLISION.projectile).setCollidesWith(0).setRotation(angle);
    this.bounces = 0;
    this.lastX = x;
    this.lastY = y;
    const speed = kind === 'fireball' ? FIREBALL.speed
      : kind === 'bomb' ? BOMB.launchSpeed
        : kind === 'drill' ? DRILL.fallSpeed
        : kind === 'crossbow' ? CROSSBOW.projectileSpeed : PROJECTILES.speed;
    this.sprite.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    if (kind === 'drill') this.sprite.setAngularVelocity(DRILL.rotationSpeed);
  }

  get x(): number { return this.sprite.x; }
  get y(): number { return this.sprite.y; }
  get hitRadius(): number { return this.kind === 'fireball' ? FIREBALL.radius : this.kind === 'bomb' ? BOMB.radius : this.kind === 'drill' ? DRILL.radius : this.kind === 'bottle' ? 8 : PROJECTILES.radius; }

  update(now: number): void {
    if (!this.alive) return;
    if (this.kind === 'bottle') {
      this.travelledDistance += Phaser.Math.Distance.Between(this.lastX, this.lastY, this.x, this.y);
      this.lastX = this.x;
      this.lastY = this.y;
    }
    if (this.kind === 'bomb') this.sprite.applyForce(new Phaser.Math.Vector2(0, BOMB.gravityForce));
    const body = this.sprite.body as MatterJS.BodyType;
    if (this.kind !== 'fireball' && this.kind !== 'drill') this.sprite.setRotation(Math.atan2(body.velocity.y, body.velocity.x));
    const lifetime = this.kind === 'bomb' ? BOMB.lifetimeMs : this.kind === 'drill' ? DRILL.lifetimeMs : PROJECTILES.lifetimeMs;
    if (now - this.bornAt > lifetime) this.destroy();
  }

  shouldBreakBottle(): boolean { return this.kind === 'bottle' && this.travelledDistance >= BOTTLE.breakDistance; }

  canHitDrillTarget(targetId: string, now: number): boolean {
    if (this.kind !== 'drill' || now < (this.drillNextHitAt.get(targetId) ?? 0)) return false;
    this.drillNextHitAt.set(targetId, now + this.drillHitIntervalMs);
    return true;
  }

  registerDrillHit(): void {
    if (this.kind === 'drill') this.drillHitIntervalMs = drillHitIntervalAfterHit(this.drillHitIntervalMs);
  }

  deflect(normalAngle: number, now: number): void {
    const body = this.sprite.body as MatterJS.BodyType;
    const baseSpeed = this.kind === 'fireball' ? FIREBALL.speed : this.kind === 'drill' ? DRILL.fallSpeed : PROJECTILES.speed;
    const speed = Math.min(baseSpeed * 1.2, Math.hypot(body.velocity.x, body.velocity.y) * 1.08);
    const velocityAngle = Math.atan2(body.velocity.y, body.velocity.x);
    const reflected = 2 * normalAngle - velocityAngle + Math.PI;
    this.sprite.setVelocity(Math.cos(reflected) * speed, Math.sin(reflected) * speed);
    this.lastDeflectedAt = now;
  }

  canBounce(): boolean { return this.bounces < this.maxBounces; }
  bounce(): void { this.bounces += 1; }

  destroy(): void {
    if (!this.alive) return;
    this.alive = false;
    this.sprite.destroy();
  }
}
