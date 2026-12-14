import * as THREE from 'three';
import { BASE_MSL, getSpwById } from '../config/weapons.js';
import { buildAircraftMesh } from '../render/models.js';

const _forward = new THREE.Vector3();
const _up = new THREE.Vector3();
const _right = new THREE.Vector3();
const _qStep = new THREE.Quaternion();
const _qTarget = new THREE.Quaternion();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

export class PlayerAircraft {
  constructor(aircraftCfg, loadout, customization) {
    this.config = aircraftCfg;
    this.tune = customization;

    // Effective flight parameters incorporating customization sliders
    this.maxSpeed = aircraftCfg.maxSpeed * customization.speed;
    this.cruiseSpeed = aircraftCfg.cruiseSpeed * customization.speed;
    this.stallSpeed = aircraftCfg.stallSpeed;
    this.minSpeed = Math.max(30, aircraftCfg.stallSpeed * 0.65);
    this.accel = aircraftCfg.accel * customization.speed;

    this.pitchRate = aircraftCfg.pitchRate * customization.mobility;
    this.rollRate = aircraftCfg.rollRate * customization.mobility;
    this.yawRate = aircraftCfg.yawRate * customization.mobility;

    this.maxHp = Math.round(aircraftCfg.hp * customization.durability);
    this.hp = this.maxHp;
    this.alive = true;

    // Transform
    this.position = new THREE.Vector3(0, 650, 900);
    this.quaternion = new THREE.Quaternion();
    this.velocity = new THREE.Vector3(0, 0, -this.cruiseSpeed);
    this.speed = this.cruiseSpeed;

    // Status flags
    this.afterburner = false;
    this.airbrake = false;
    this.stalling = false;
    this.autopilotActive = false;
    this.pullUpWarning = false;

    // Weapons: 0 = MSL, 1 = SPW1, 2 = SPW2
    this.weaponIndex = 0;
    this.spwConfigs = [getSpwById(loadout.spw1), getSpwById(loadout.spw2)];

    const perf = aircraftCfg.perfRating;
    this.mslStats = {
      damage: BASE_MSL.damage * perf * customization.weaponPower,
      speed: BASE_MSL.speed * (0.88 + perf * 0.14),
      range: BASE_MSL.range * (0.85 + perf * 0.2) * customization.missileHoming,
      turnRate: BASE_MSL.turnRate * perf * customization.missileHoming,
      reloadTime: Math.max(0.6, BASE_MSL.reloadTime / (perf * customization.missileReload)),
    };

    this.mslAmmo = aircraftCfg.mslAmmo;
    this.mslMaxAmmo = aircraftCfg.mslAmmo;
    this.mslSlots = [0, 0]; // seconds remaining until ready
    this.mslRescueTimer = 0; // 10s rescue reload when ammo hits 0

    this.spwStates = this.spwConfigs.map((w) => ({
      config: w,
      ammo: w.ammo,
      maxAmmo: w.ammo,
      slots: new Array(Math.max(1, w.slots)).fill(0),
      reloadTime: Math.max(0.05, BASE_MSL.reloadTime * (w.relReload || 1.0) / customization.missileReload),
      cooldown: 0,
    }));

    this.gunAmmo = aircraftCfg.gunAmmo;
    this.gunMaxAmmo = aircraftCfg.gunAmmo;
    this.gunCooldown = 0;

    this.flares = aircraftCfg.flares;
    this.maxFlares = aircraftCfg.flares;
    this.flareCooldown = 0;
    this.flareActiveTimer = 0;

    // 3D Mesh
    this.mesh = buildAircraftMesh(aircraftCfg);
    this.mesh.position.copy(this.position);
  }

  getActiveWeaponState() {
    if (this.weaponIndex === 0) {
      return {
        isMsl: true,
        id: 'MSL',
        name: 'MSL',
        ammo: this.mslAmmo,
        maxAmmo: this.mslMaxAmmo,
        slots: this.mslSlots,
        reloadTime: this.mslStats.reloadTime,
        range: this.mslStats.range,
        domain: 'ALL',
        lockCount: 1,
      };
    }
    const st = this.spwStates[this.weaponIndex - 1];
    return {
      isMsl: false,
      id: st.config.id,
      name: st.config.id,
      config: st.config,
      ammo: st.ammo,
      maxAmmo: st.maxAmmo,
      slots: st.slots,
      reloadTime: st.reloadTime,
      range: this.mslStats.range * (st.config.relRange || 1.0),
      domain: st.config.domain,
      lockCount: st.config.lockCount || 1,
    };
  }

  cycleWeapon(delta) {
    if (delta === 0) return;
    const step = delta > 0 ? 1 : -1;
    this.weaponIndex = (this.weaponIndex + step + 3) % 3;
  }

  update(dt, axes, inputManager) {
    if (!this.alive) return;

    this.autopilotActive = axes.autopilot;

    // 1. Attitude control
    if (this.autopilotActive) {
      // Autopilot takes priority over pitch/roll AND throttle!
      // Smoothly level pitch & roll while preserving current heading
      this.getForward(_forward);
      const heading = Math.atan2(-_forward.x, -_forward.z);
      _euler.set(0, heading, 0, 'YXZ');
      _qTarget.setFromEuler(_euler);
      this.quaternion.slerp(_qTarget, Math.min(1, dt * 3.8));

      // Gently re-center virtual stick so releasing autopilot feels smooth
      if (inputManager) {
        inputManager.stickX *= Math.max(0, 1 - dt * 5);
        inputManager.stickY *= Math.max(0, 1 - dt * 5);
      }

      // Return toward cruise speed while autopilot is engaged
      this.afterburner = false;
      this.airbrake = false;
      const diff = this.cruiseSpeed - this.speed;
      this.speed += Math.sign(diff) * Math.min(Math.abs(diff), this.accel * 0.5 * dt);
    } else {
      // Manual pitch, roll, yaw
      const stallFactor = this.stalling ? 0.45 : 1.0;
      const pitchDelta = axes.pitch * this.pitchRate * stallFactor * dt;
      const rollDelta = -axes.roll * this.rollRate * stallFactor * dt;
      const yawDelta = axes.yaw * this.yawRate * stallFactor * dt;

      // Apply local rotations (X = pitch, Y = yaw, Z = roll)
      _euler.set(pitchDelta, yawDelta, rollDelta, 'YXZ');
      _qStep.setFromEuler(_euler);
      this.quaternion.multiply(_qStep).normalize();

      // Spec throttle: accelerate while W held, decelerate while S held, settle toward cruise otherwise
      if (axes.accelerate && !axes.decelerate) {
        this.speed = Math.min(this.maxSpeed, this.speed + this.accel * dt);
        this.afterburner = true;
        this.airbrake = false;
      } else if (axes.decelerate && !axes.accelerate) {
        this.speed = Math.max(this.minSpeed, this.speed - this.accel * 1.15 * dt);
        this.afterburner = false;
        this.airbrake = true;
      } else {
        this.afterburner = false;
        this.airbrake = false;
        const diff = this.cruiseSpeed - this.speed;
        this.speed += Math.sign(diff) * Math.min(Math.abs(diff), this.accel * 0.42 * dt);
      }
    }

    // 2. Gravity / climb energy effect & stall
    this.getForward(_forward);
    this.speed -= _forward.y * 28 * dt;
    this.speed = THREE.MathUtils.clamp(this.speed, this.minSpeed, this.maxSpeed * 1.08);
    this.stalling = this.speed < this.stallSpeed;

    if (this.stalling && !this.autopilotActive) {
      // Slight nose drop during stall
      _euler.set(-0.35 * dt, 0, 0, 'YXZ');
      _qStep.setFromEuler(_euler);
      this.quaternion.multiply(_qStep).normalize();
    }

    // 3. Position integration
    this.getForward(_forward);
    this.velocity.copy(_forward).multiplyScalar(this.speed);
    if (this.stalling) {
      this.velocity.y -= 32;
    }
    this.position.addScaledVector(this.velocity, dt);

    // Sea-level collision / ground safety
    this.pullUpWarning = this.position.y < 110 && this.velocity.y < -15;
    if (this.position.y < 14) {
      this.position.y = 14;
      this.takeDamage(22);
      // Bounce nose up slightly
      if (_forward.y < 0) {
        _euler.set(0.35, 0, 0, 'YXZ');
        _qStep.setFromEuler(_euler);
        this.quaternion.multiply(_qStep).normalize();
      }
    }
    // Ceiling clamp
    if (this.position.y > 6500) {
      this.position.y = 6500;
    }

    // 4. Weapon slot reload timers
    for (let i = 0; i < this.mslSlots.length; i++) {
      if (this.mslSlots[i] > 0) {
        this.mslSlots[i] = Math.max(0, this.mslSlots[i] - dt);
      }
    }

    // Spec rescue reload: when MSL hits 0, reload 2 missiles after 10 seconds
    if (this.mslAmmo <= 0) {
      this.mslRescueTimer += dt;
      if (this.mslRescueTimer >= BASE_MSL.rescueCooldown) {
        this.mslAmmo = BASE_MSL.rescueAmount;
        this.mslRescueTimer = 0;
        this.mslSlots.fill(0);
      }
    } else {
      this.mslRescueTimer = 0;
    }

    for (const st of this.spwStates) {
      for (let i = 0; i < st.slots.length; i++) {
        if (st.slots[i] > 0) {
          st.slots[i] = Math.max(0, st.slots[i] - dt);
        }
      }
      if (st.cooldown > 0) st.cooldown = Math.max(0, st.cooldown - dt);
    }

    if (this.gunCooldown > 0) this.gunCooldown = Math.max(0, this.gunCooldown - dt);
    if (this.flareCooldown > 0) this.flareCooldown = Math.max(0, this.flareCooldown - dt);
    if (this.flareActiveTimer > 0) this.flareActiveTimer = Math.max(0, this.flareActiveTimer - dt);

    // 5. Sync 3D mesh & afterburner flame visual
    this.mesh.position.copy(this.position);
    this.mesh.quaternion.copy(this.quaternion);

    const cones = this.mesh.userData.burnerCones || [];
    const targetOpacity = this.afterburner ? 0.85 : this.speed > this.cruiseSpeed * 0.9 ? 0.22 : 0.05;
    const scaleZ = this.afterburner ? 1.35 + Math.random() * 0.35 : 0.55;
    for (const cone of cones) {
      cone.material.opacity = targetOpacity;
      cone.scale.set(1, scaleZ, 1);
    }
  }

  tryConsumeActiveWeapon() {
    if (this.weaponIndex === 0) {
      if (this.mslAmmo <= 0) return null;
      const slotIdx = this.mslSlots.findIndex((t) => t <= 0);
      if (slotIdx === -1) return null;
      this.mslAmmo -= 1;
      this.mslSlots[slotIdx] = this.mslStats.reloadTime;
      return {
        kind: 'MSL',
        slotIndex: slotIdx,
        damage: this.mslStats.damage,
        speed: this.mslStats.speed,
        range: this.mslStats.range,
        turnRate: this.mslStats.turnRate,
      };
    }

    const st = this.spwStates[this.weaponIndex - 1];
    if (st.ammo <= 0) return null;

    // Gun-type SPW (MGP / 50MM)
    if (st.config.domain === 'GUN') {
      if (st.cooldown > 0) return null;
      st.ammo -= 2;
      if (st.ammo < 0) st.ammo = 0;
      st.cooldown = st.config.relReload;
      return {
        kind: st.config.id,
        isGunPod: true,
        damage: 14 * (st.config.relDamage / 0.25) * this.tune.weaponPower,
        speed: 950 * (st.config.id === '50MM' ? 0.72 : 1.0),
      };
    }

    const slotIdx = st.slots.findIndex((t) => t <= 0);
    if (slotIdx === -1) return null;
    st.ammo -= 1;
    st.slots[slotIdx] = st.reloadTime;
    return {
      kind: st.config.id,
      slotIndex: slotIdx,
      config: st.config,
      damage: this.mslStats.damage * (st.config.relDamage || 1.0),
      speed: Math.max(220, this.mslStats.speed * (st.config.relSpeed || 1.0)),
      range: Math.max(1200, this.mslStats.range * (st.config.relRange || 1.0)),
      turnRate: this.mslStats.turnRate * (st.config.relTurn || 1.0),
    };
  }

  tryFireGun() {
    if (this.gunAmmo <= 0 || this.gunCooldown > 0) return false;
    this.gunAmmo -= 1;
    this.gunCooldown = 0.068;
    return true;
  }

  tryDeployFlare() {
    if (this.flares <= 0 || this.flareCooldown > 0) return false;
    this.flares -= 1;
    this.flareCooldown = 5.0;
    this.flareActiveTimer = 2.6;
    return true;
  }

  takeDamage(amount) {
    if (!this.alive) return;
    this.hp = Math.max(0, this.hp - amount);
    if (this.hp <= 0) {
      this.alive = false;
    }
  }

  getForward(target = new THREE.Vector3()) {
    return target.set(0, 0, -1).applyQuaternion(this.quaternion).normalize();
  }

  getUp(target = new THREE.Vector3()) {
    return target.set(0, 1, 0).applyQuaternion(this.quaternion).normalize();
  }

  getRight(target = new THREE.Vector3()) {
    return target.set(1, 0, 0).applyQuaternion(this.quaternion).normalize();
  }

  getPitchRollHeading() {
    this.getForward(_forward);
    this.getUp(_up);
    this.getRight(_right);

    const pitch = Math.asin(THREE.MathUtils.clamp(_forward.y, -1, 1));
    const headingRad = Math.atan2(_forward.x, -_forward.z);
    const headingDeg = ((THREE.MathUtils.radToDeg(headingRad) % 360) + 360) % 360;
    const roll = Math.atan2(_right.y, _up.y);
    return { pitch, roll, headingDeg };
  }
}
