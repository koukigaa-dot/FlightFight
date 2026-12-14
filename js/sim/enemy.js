import * as THREE from 'three';
import { buildEnemyMesh } from '../render/models.js';

const _dir = new THREE.Vector3();

/**
 * Base Enemy Entity (Phase 1 test enemies: fighter, transport, destroyer, sam).
 * Phase 2 expands this into all 11 enemy categories + carrier/frigate launches + CIWS.
 */
export class EnemyUnit {
  constructor(spec, diffMult) {
    this.id = `${spec.kind}_${Math.random().toString(36).slice(2, 7)}`;
    this.kind = spec.kind;
    this.name = spec.name || spec.kind.toUpperCase();
    this.isTgt = !!spec.tgt;
    this.scoreValue = spec.score || 500;

    const isAir = spec.kind === 'fighter' || spec.kind === 'transport';
    this.domain = isAir ? 'AIR' : 'GROUND';

    const baseStats = {
      fighter: { hp: 85, speed: 125, hitRadius: 16, fireInterval: 7.5, range: 2000, dmg: 16 },
      transport: { hp: 140, speed: 95, hitRadius: 24, fireInterval: 999, range: 0, dmg: 0 },
      destroyer: { hp: 160, speed: 12, hitRadius: 38, fireInterval: 8.5, range: 2300, dmg: 18 },
      sam: { hp: 70, speed: 0, hitRadius: 18, fireInterval: 6.5, range: 2100, dmg: 15 },
    }[spec.kind] || { hp: 80, speed: 100, hitRadius: 16, fireInterval: 8, range: 1800, dmg: 14 };

    this.maxHp = Math.round(baseStats.hp * diffMult.enemyDefense);
    this.hp = this.maxHp;
    this.speed = baseStats.speed;
    this.hitRadius = baseStats.hitRadius;
    this.fireInterval = baseStats.fireInterval;
    this.fireRange = baseStats.range;
    this.damage = baseStats.dmg * diffMult.enemyDamage;

    this.position = new THREE.Vector3(...spec.pos);
    this.anchor = this.position.clone();
    this.velocity = new THREE.Vector3();
    this.orbitAngle = Math.random() * Math.PI * 2;
    this.orbitRadius = spec.kind === 'fighter' ? 620 + Math.random() * 350 : 1200;
    this.fireTimer = 3.0 + Math.random() * 4.5;
    this.alive = true;

    this.mesh = buildEnemyMesh(spec.kind);
    this.mesh.position.copy(this.position);
  }

  update(dt, player, projectiles) {
    if (!this.alive) return;

    if (this.kind === 'fighter' || this.kind === 'transport') {
      const angVel = this.speed / this.orbitRadius;
      this.orbitAngle += angVel * dt;
      const nx = this.anchor.x + Math.cos(this.orbitAngle) * this.orbitRadius;
      const nz = this.anchor.z + Math.sin(this.orbitAngle) * this.orbitRadius;
      const ny = this.anchor.y + Math.sin(this.orbitAngle * 2) * (this.kind === 'fighter' ? 75 : 15);

      const nextPos = new THREE.Vector3(nx, ny, nz);
      this.velocity.subVectors(nextPos, this.position).divideScalar(Math.max(dt, 0.001));
      this.position.copy(nextPos);
      this.mesh.position.copy(this.position);

      if (this.velocity.lengthSq() > 1) {
        const lookTarget = this.position.clone().add(this.velocity);
        this.mesh.lookAt(lookTarget);
        // Three.js lookAt aligns +Z toward target, but aircraft forward is -Z -> flip 180 around Y
        this.mesh.rotateY(Math.PI);
      }
    } else if (this.kind === 'destroyer') {
      // Gentle patrol forward
      this.position.z += this.speed * dt * 0.4;
      this.mesh.position.copy(this.position);
    }

    // Combat AI: fire homing missile at player when in range
    if (this.fireRange > 0 && player.alive) {
      this.fireTimer -= dt;
      const dist = this.position.distanceTo(player.position);
      if (this.fireTimer <= 0 && dist < this.fireRange) {
        this.fireTimer = this.fireInterval + Math.random() * 2.5;
        _dir.subVectors(player.position, this.position).normalize();
        projectiles.spawnMissile({
          owner: 'enemy',
          position: this.position.clone().add(new THREE.Vector3(0, 14, 0)),
          direction: _dir,
          target: player,
          speed: 340,
          turnRate: 1.45,
          damage: this.damage,
          range: 2800,
          kind: 'ENEMY_MSL',
        });
      }
    }
  }

  takeDamage(amount) {
    if (!this.alive) return;
    this.hp = Math.max(0, this.hp - amount);
    if (this.hp <= 0) {
      this.alive = false;
      this.mesh.visible = false;
    }
  }
}
