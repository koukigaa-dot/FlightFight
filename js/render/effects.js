import * as THREE from 'three';

/**
 * Lightweight pooled particle & explosion manager for trails, explosions, flares, and tracers.
 */
export class EffectsManager {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.sharedSphere = new THREE.SphereGeometry(1, 6, 6);
  }

  spawnExplosion(position, scale = 1.0, color = 0xff7b29) {
    // Core flash
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xfff0aa,
      transparent: true,
      opacity: 0.95,
    });
    const flash = new THREE.Mesh(this.sharedSphere, flashMat);
    flash.position.copy(position);
    flash.scale.setScalar(6 * scale);
    this.scene.add(flash);

    this.particles.push({
      mesh: flash,
      vel: new THREE.Vector3(),
      age: 0,
      life: 0.45,
      grow: 26 * scale,
      fade: true,
    });

    // Fire & smoke puffs
    const count = Math.min(18, Math.floor(8 + 6 * scale));
    for (let i = 0; i < count; i++) {
      const isSmoke = i % 3 === 0;
      const mat = new THREE.MeshBasicMaterial({
        color: isSmoke ? 0x2c3035 : color,
        transparent: true,
        opacity: isSmoke ? 0.7 : 0.9,
      });
      const m = new THREE.Mesh(this.sharedSphere, mat);
      m.position.copy(position);
      m.scale.setScalar((isSmoke ? 3.5 : 2.2) * scale);
      this.scene.add(m);

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 65 * scale,
        (Math.random() - 0.3) * 55 * scale,
        (Math.random() - 0.5) * 65 * scale
      );
      this.particles.push({
        mesh: m,
        vel,
        age: 0,
        life: (isSmoke ? 1.4 : 0.75) + Math.random() * 0.4,
        grow: (isSmoke ? 14 : 9) * scale,
        fade: true,
      });
    }
  }

  spawnTrailPuff(position, size = 1.2, color = 0xdbe7ee, life = 0.9) {
    if (this.particles.length > 360) return;
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.5,
    });
    const m = new THREE.Mesh(this.sharedSphere, mat);
    m.position.copy(position);
    m.scale.setScalar(size);
    this.scene.add(m);

    this.particles.push({
      mesh: m,
      vel: new THREE.Vector3((Math.random() - 0.5) * 3, 1.5, (Math.random() - 0.5) * 3),
      age: 0,
      life,
      grow: 4.5,
      fade: true,
    });
  }

  spawnFlareBurst(origin, velocity) {
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfff4b0,
        transparent: true,
        opacity: 1.0,
      });
      const m = new THREE.Mesh(this.sharedSphere, mat);
      m.position.copy(origin);
      m.scale.setScalar(1.6);
      this.scene.add(m);

      const spread = new THREE.Vector3(
        (Math.random() - 0.5) * 55,
        -18 - Math.random() * 25,
        (Math.random() - 0.5) * 55
      );
      this.particles.push({
        mesh: m,
        vel: velocity.clone().multiplyScalar(0.35).add(spread),
        age: 0,
        life: 1.8 + Math.random() * 0.5,
        grow: 1.5,
        fade: true,
        gravity: 22,
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }

      if (p.gravity) {
        p.vel.y -= p.gravity * dt;
      }
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.addScalar(p.grow * dt);
      if (p.fade) {
        const t = 1 - p.age / p.life;
        p.mesh.material.opacity = Math.max(0, t * 0.85);
      }
    }
  }

  clear() {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      p.mesh.material.dispose();
    }
    this.particles = [];
  }
}
