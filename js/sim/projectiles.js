import * as THREE from 'three';
import { buildMissileMesh } from '../render/models.js';

const _toTarget = new THREE.Vector3();
const _desiredDir = new THREE.Vector3();
const _currentDir = new THREE.Vector3();

export class ProjectileManager {
  constructor(scene, effects, sound) {
    this.scene = scene;
    this.effects = effects;
    this.sound = sound;

    this.missiles = [];
    this.bullets = [];
    this.bulletGeom = new THREE.BoxGeometry(0.32, 0.32, 8.5);
  }

  spawnMissile({
    owner,
    position,
    direction,
    target,
    speed,
    turnRate,
    damage,
    range,
    kind = 'MSL',
  }) {
    const isPlayer = owner === 'player';
    const mesh = buildMissileMesh(isPlayer ? 0xe8fff5 : 0xff5a5a);
    mesh.position.copy(position);
    this.scene.add(mesh);

    const dir = direction.clone().normalize();
    this.missiles.push({
      owner,
      kind,
      mesh,
      position: position.clone(),
      velocity: dir.multiplyScalar(speed),
      speed,
      turnRate,
      damage,
      target,
      traveled: 0,
      maxRange: range,
      age: 0,
      trailTimer: 0,
      decoyed: false,
    });
  }

  spawnBullet({ owner, position, direction, speed = 1100, damage = 12, color = 0xffe47a }) {
    const mat = new THREE.MeshBasicMaterial({ color });
    const mesh = new THREE.Mesh(this.bulletGeom, mat);
    mesh.position.copy(position);
    const dir = direction.clone().normalize();
    mesh.lookAt(position.clone().add(dir));
    this.scene.add(mesh);

    this.bullets.push({
      owner,
      mesh,
      position: position.clone(),
      velocity: dir.multiplyScalar(speed),
      damage,
      age: 0,
      maxAge: 1.5,
    });
  }

  disruptEnemyMissilesNear(pos, radius = 900) {
    for (const m of this.missiles) {
      if (m.owner !== 'player' && m.position.distanceTo(pos) <= radius) {
        m.decoyed = true;
        m.target = null;
      }
    }
  }

  hasIncomingEnemyMissile(playerPos) {
    for (const m of this.missiles) {
      if (m.owner !== 'player' && !m.decoyed && m.position.distanceTo(playerPos) < 2200) {
        return true;
      }
    }
    return false;
  }

  update(dt, player, enemies, onHitCallback) {
    // 1. Update missiles
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i];
      m.age += dt;
      const stepDist = m.speed * dt;
      m.traveled += stepDist;

      // Homing steering
      if (m.target && m.target.alive && !m.decoyed) {
        _toTarget.subVectors(m.target.position, m.position);
        const dist = _toTarget.length();
        if (dist > 0.001) {
          _desiredDir.copy(_toTarget).divideScalar(dist);
          _currentDir.copy(m.velocity).normalize();
          const maxAngle = m.turnRate * dt;
          const dot = THREE.MathUtils.clamp(_currentDir.dot(_desiredDir), -1, 1);
          const angle = Math.acos(dot);

          if (angle > 0.0001) {
            const t = Math.min(1, maxAngle / angle);
            _currentDir.lerp(_desiredDir, t).normalize();
          }
          // Lose lock if missile passes behind target at close range
          if (dot < -0.15 && dist < 180) {
            m.target = null;
          }
          m.velocity.copy(_currentDir).multiplyScalar(m.speed);
        }
      }

      m.position.addScaledVector(m.velocity, dt);
      m.mesh.position.copy(m.position);
      m.mesh.lookAt(m.position.clone().add(m.velocity));

      // Smoke contrail
      m.trailTimer += dt;
      if (m.trailTimer >= 0.035) {
        m.trailTimer = 0;
        this.effects.spawnTrailPuff(
          m.position,
          m.owner === 'player' ? 1.1 : 1.3,
          m.owner === 'player' ? 0xdbe9f0 : 0xffb3a1,
          0.7
        );
      }

      // Collision checks
      let hit = false;
      if (m.owner === 'player') {
        for (const e of enemies) {
          if (!e.alive) continue;
          if (m.position.distanceTo(e.position) <= e.hitRadius + 10) {
            e.takeDamage(m.damage);
            this.effects.spawnExplosion(m.position, e.alive ? 0.7 : 1.5);
            this.sound.playExplosion(e.alive ? 0.7 : 1.3);
            if (onHitCallback) onHitCallback(e, m.damage, !e.alive);
            hit = true;
            break;
          }
        }
      } else if (player.alive) {
        if (m.position.distanceTo(player.position) <= 18) {
          player.takeDamage(m.damage);
          this.effects.spawnExplosion(m.position, 1.1, 0xff4433);
          this.sound.playExplosion(1.1);
          hit = true;
        }
      }

      // Expire on hit, range, or ocean impact
      if (hit || m.traveled >= m.maxRange || m.position.y <= 1) {
        if (!hit && m.position.y <= 1) {
          this.effects.spawnExplosion(m.position, 0.7, 0x99d0e8);
        }
        this.scene.remove(m.mesh);
        this.missiles.splice(i, 1);
      }
    }

    // 2. Update gun bullets
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.age += dt;
      b.position.addScaledVector(b.velocity, dt);
      b.mesh.position.copy(b.position);

      let hit = false;
      if (b.owner === 'player') {
        for (const e of enemies) {
          if (!e.alive) continue;
          if (b.position.distanceTo(e.position) <= e.hitRadius + 7) {
            e.takeDamage(b.damage);
            if (!e.alive) {
              this.effects.spawnExplosion(e.position, 1.4);
              this.sound.playExplosion(1.2);
            } else {
              this.sound.playHitConfirm();
            }
            if (onHitCallback) onHitCallback(e, b.damage, !e.alive);
            hit = true;
            break;
          }
        }
      }

      if (hit || b.age >= b.maxAge || b.position.y <= 0) {
        this.scene.remove(b.mesh);
        b.mesh.material.dispose();
        this.bullets.splice(i, 1);
      }
    }
  }

  clear() {
    for (const m of this.missiles) this.scene.remove(m.mesh);
    for (const b of this.bullets) {
      this.scene.remove(b.mesh);
      b.mesh.material.dispose();
    }
    this.missiles = [];
    this.bullets = [];
  }
}
