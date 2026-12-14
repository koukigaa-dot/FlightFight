import * as THREE from 'three';
import { DIFFICULTIES } from '../config/defaults.js';
import { getAircraftById } from '../config/aircraft.js';
import { getMissionById } from '../config/missions.js';
import { EffectsManager } from '../render/effects.js';
import { PlayerAircraft } from './player.js';
import { ProjectileManager } from './projectiles.js';
import { EnemyUnit } from './enemy.js';

const _forward = new THREE.Vector3();
const _up = new THREE.Vector3();
const _right = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _toEnemy = new THREE.Vector3();

export class SimulationEngine {
  constructor(sceneManager, input, sound, getSettings) {
    this.sceneMgr = sceneManager;
    this.scene = sceneManager.scene;
    this.camera = sceneManager.camera;
    this.input = input;
    this.sound = sound;
    this.getSettings = getSettings;

    this.effects = new EffectsManager(this.scene);
    this.projectiles = new ProjectileManager(this.scene, this.effects, this.sound);

    this.running = false;
    this.paused = false;

    this.mission = null;
    this.diffMult = DIFFICULTIES.Normal;
    this.player = null;
    this.enemies = [];

    // Camera & Radar modes
    this.cameraMode = 0; // 0: Chase, 1: Cockpit, 2: HUD-only
    this.radarMode = 0;  // 0: Mini, 1: Wide, 2: Full Map
    this.camPosSmooth = new THREE.Vector3();

    // Targeting
    this.selectedTarget = null;
    this.isLockedOn = false;

    // Mission telemetry
    this.timeElapsed = 0;
    this.timeRemaining = 360;
    this.score = 0;
    this.kills = 0;
    this.tgtDestroyed = 0;
    this.tgtTotal = 0;
    this.hitMessage = null;
    this.hitMessageTimer = 0;
    this.radioMessage = null;
    this.radioTimer = 0;
    this.missionEndState = null; // null | 'VICTORY' | 'FAILED'
    this.missionEndDelay = 0;

    this.onMissionComplete = null;
  }

  startMission(loadout) {
    this.cleanup();

    const settings = this.getSettings();
    this.diffMult = DIFFICULTIES[settings.difficulty] || DIFFICULTIES.Normal;
    this.mission = getMissionById(loadout.missionId);
    const aircraftCfg = getAircraftById(loadout.aircraftId);

    this.sceneMgr.setMode('flight');

    // Create Player
    this.player = new PlayerAircraft(aircraftCfg, loadout, loadout.customization);
    this.scene.add(this.player.mesh);

    // Initialize camera behind player
    this.cameraMode = 0;
    this.radarMode = 0;
    this.camPosSmooth.copy(this.player.position).add(new THREE.Vector3(0, 7, 26));

    // Spawn mission enemies
    this.enemies = [];
    for (const sp of this.mission.spawns) {
      const unit = new EnemyUnit(sp, this.diffMult);
      this.enemies.push(unit);
      this.scene.add(unit.mesh);
    }

    this.tgtTotal = this.enemies.filter((e) => e.isTgt).length;
    this.tgtDestroyed = 0;
    this.kills = 0;
    this.score = 0;
    this.timeElapsed = 0;
    this.timeRemaining = Math.round(
      this.mission.timeLimit *
        (this.mission.type === 'TARGET_DESTROY' ? this.diffMult.targetTimeLimit : 1.0)
    );
    this.missionEndState = null;
    this.missionEndDelay = 0;

    this.selectedTarget = this._findBestTarget();
    this.isLockedOn = false;

    this.showRadio('AWACS OVERLORD', `${this.mission.code} 開始。${this.mission.conditionText}`, 7.0);

    this.running = true;
    this.paused = false;
    this.input.centerStick();
    this.input.setActive(true);
    this.sound.startEngine();
  }

  cleanup() {
    this.running = false;
    this.paused = false;
    this.sound.stopEngine();

    if (this.player) {
      this.scene.remove(this.player.mesh);
      this.player = null;
    }
    for (const e of this.enemies) {
      this.scene.remove(e.mesh);
    }
    this.enemies = [];
    this.projectiles.clear();
    this.effects.clear();
  }

  setPaused(isPaused) {
    this.paused = isPaused;
    this.input.setActive(!isPaused);
    if (isPaused) {
      this.sound.stopEngine();
    } else if (this.running) {
      this.sound.startEngine();
    }
  }

  showRadio(speaker, text, duration = 5.5) {
    this.radioMessage = { speaker, text };
    this.radioTimer = duration;
  }

  showHitBanner(text, color = '#38f29c') {
    this.hitMessage = { text, color };
    this.hitMessageTimer = 1.6;
  }

  update(dt) {
    if (!this.running || this.paused) return;

    this.input.update(dt);
    const axes = this.input.getFlightAxes();

    // Toggles
    if (this.input.wasPressed('cameraToggle')) {
      this.cameraMode = (this.cameraMode + 1) % 3;
      this.sound.playUiClick(true);
    }
    if (this.input.wasPressed('radarToggle')) {
      this.radarMode = (this.radarMode + 1) % 3;
      this.sound.playUiClick(false);
    }

    const cycleDelta = this.input.getWeaponCycleDelta();
    if (cycleDelta !== 0) {
      this.player.cycleWeapon(cycleDelta);
      this.sound.playUiClick(false);
    }

    if (this.input.targetTapQueued) {
      this._cycleTarget();
      this.sound.playUiClick(true);
    }

    if (this.input.wasPressed('flare')) {
      if (this.player.tryDeployFlare()) {
        this.sound.playFlare();
        this.effects.spawnFlareBurst(this.player.position, this.player.velocity);
        this.projectiles.disruptEnemyMissilesNear(this.player.position, 1100);
        this.showHitBanner('CHAFF / FLARE DEPLOYED', '#ffbe3b');
      }
    }

    // Update Player
    this.player.update(dt, axes, this.input);
    this.sound.updateEngine(
      (this.player.speed - this.player.minSpeed) / Math.max(1, this.player.maxSpeed - this.player.minSpeed),
      this.player.afterburner
    );

    // Ensure valid target
    if (!this.selectedTarget || !this.selectedTarget.alive) {
      this.selectedTarget = this._findBestTarget();
    }

    // Lock-on check
    this.isLockedOn = this._checkLockOn();

    // Firing: Left Click (Missile or active SPW), Right Click (Standard Gun)
    const activeWep = this.player.getActiveWeaponState();
    const isGunPod = !activeWep.isMsl && activeWep.domain === 'GUN';

    if (isGunPod ? this.input.isDown('fireMissile') : this.input.wasPressed('fireMissile')) {
      this._fireActiveWeapon();
    }
    if (this.input.isDown('fireGun')) {
      this._fireStandardGun();
    }

    // Update Enemies
    for (const e of this.enemies) {
      e.update(dt, this.player, this.projectiles);
    }

    // Update Projectiles & Effects
    this.projectiles.update(dt, this.player, this.enemies, (enemy, dmg, destroyed) => {
      if (destroyed) {
        this.kills += 1;
        const pts = Math.round(enemy.scoreValue * this.diffMult.scoreBonus);
        this.score += pts;
        if (enemy.isTgt) {
          this.tgtDestroyed += 1;
          this.showHitBanner(`DESTROYED [TGT] +${pts}`, '#ffbe3b');
        } else {
          this.showHitBanner(`DESTROYED +${pts}`, '#38f29c');
        }
      } else {
        this.showHitBanner('HIT', '#48e5ff');
      }
    });
    this.effects.update(dt);

    // Warnings audio
    const incoming = this.projectiles.hasIncomingEnemyMissile(this.player.position);
    this.sound.tickWarnings(dt, {
      locked: this.isLockedOn,
      missileIncoming: incoming,
      stall: this.player.stalling,
    });

    // Timers
    if (this.hitMessageTimer > 0) this.hitMessageTimer = Math.max(0, this.hitMessageTimer - dt);
    if (this.radioTimer > 0) this.radioTimer = Math.max(0, this.radioTimer - dt);

    // Mission progression & completion checks
    if (!this.missionEndState) {
      this.timeElapsed += dt;
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);

      if (!this.player.alive) {
        this.missionEndState = 'FAILED';
        this.missionEndDelay = 2.2;
        this.effects.spawnExplosion(this.player.position, 2.2, 0xff5522);
        this.sound.playExplosion(1.6);
        this.player.mesh.visible = false;
        this.showRadio('AWACS OVERLORD', 'プレイヤー機被弾墜落！作戦失敗。', 4.0);
      } else if (this.timeRemaining <= 0) {
        this.missionEndState = 'FAILED';
        this.missionEndDelay = 2.0;
        this.showRadio('AWACS OVERLORD', '制限時間切れ。全機帰還せよ。', 4.0);
      } else if (this.tgtTotal > 0 && this.tgtDestroyed >= this.tgtTotal) {
        this.missionEndState = 'VICTORY';
        this.missionEndDelay = 2.6;
        this.showRadio('AWACS OVERLORD', '全目標の撃破を確認！見事だ、作戦完了！', 5.0);
      }
    } else {
      this.missionEndDelay -= dt;
      if (this.missionEndDelay <= 0) {
        this._finishMission(this.missionEndState === 'VICTORY');
      }
    }

    // Update Camera
    this._updateCamera(dt);

    this.input.endFrame();
  }

  _fireActiveWeapon() {
    const shot = this.player.tryConsumeActiveWeapon();
    if (!shot) return;

    this.player.getForward(_forward);
    this.player.getRight(_right);
    this.player.getUp(_up);

    if (shot.isGunPod) {
      // MGP / 50MM dual gun pods under wings
      for (const side of [-2.4, 2.4]) {
        const origin = this.player.position
          .clone()
          .addScaledVector(_right, side)
          .addScaledVector(_up, -0.8)
          .addScaledVector(_forward, 4);
        this.projectiles.spawnBullet({
          owner: 'player',
          position: origin,
          direction: _forward,
          speed: shot.speed,
          damage: shot.damage,
          color: shot.kind === '50MM' ? 0xff7744 : 0x66ffbb,
        });
      }
      this.sound.playGunShot();
      return;
    }

    const side = (shot.slotIndex % 2 === 0 ? -1 : 1) * 2.2;
    const origin = this.player.position
      .clone()
      .addScaledVector(_right, side)
      .addScaledVector(_up, -1.0)
      .addScaledVector(_forward, 3.5);

    this.projectiles.spawnMissile({
      owner: 'player',
      kind: shot.kind,
      position: origin,
      direction: _forward,
      target: this.isLockedOn ? this.selectedTarget : null,
      speed: shot.speed,
      turnRate: shot.turnRate,
      damage: shot.damage,
      range: shot.range,
    });
    this.sound.playMissileLaunch();
  }

  _fireStandardGun() {
    if (!this.player.tryFireGun()) return;
    this.player.getForward(_forward);
    const origin = this.player.position.clone().addScaledVector(_forward, 7.5);
    // Tiny realistic dispersion
    const dir = _forward.clone();
    dir.x += (Math.random() - 0.5) * 0.009;
    dir.y += (Math.random() - 0.5) * 0.009;
    dir.z += (Math.random() - 0.5) * 0.009;

    this.projectiles.spawnBullet({
      owner: 'player',
      position: origin,
      direction: dir,
      speed: 1180,
      damage: 11 * this.player.tune.weaponPower,
      color: 0xffe875,
    });
    this.sound.playGunShot();
  }

  _findBestTarget() {
    const alive = this.enemies.filter((e) => e.alive);
    if (alive.length === 0) return null;
    this.player.getForward(_forward);
    let best = alive[0];
    let bestScore = Infinity;
    for (const e of alive) {
      const dist = e.position.distanceTo(this.player.position);
      _toEnemy.subVectors(e.position, this.player.position).normalize();
      const anglePenalty = (1 - _forward.dot(_toEnemy)) * 1800;
      const tgtBonus = e.isTgt ? -400 : 0;
      const sc = dist + anglePenalty + tgtBonus;
      if (sc < bestScore) {
        bestScore = sc;
        best = e;
      }
    }
    return best;
  }

  _cycleTarget() {
    const alive = this.enemies.filter((e) => e.alive);
    if (alive.length === 0) {
      this.selectedTarget = null;
      return;
    }
    alive.sort(
      (a, b) =>
        a.position.distanceTo(this.player.position) - b.position.distanceTo(this.player.position)
    );
    const idx = alive.indexOf(this.selectedTarget);
    this.selectedTarget = alive[(idx + 1) % alive.length];
  }

  _checkLockOn() {
    if (!this.selectedTarget || !this.selectedTarget.alive) return false;
    const wep = this.player.getActiveWeaponState();
    if (wep.lockCount === 0) return false;
    if (wep.domain === 'AIR' && this.selectedTarget.domain !== 'AIR') return false;
    if (wep.domain === 'GROUND' && this.selectedTarget.domain !== 'GROUND') return false;

    const dist = this.selectedTarget.position.distanceTo(this.player.position);
    if (dist > wep.range) return false;

    this.player.getForward(_forward);
    _toEnemy.subVectors(this.selectedTarget.position, this.player.position).normalize();
    return _forward.dot(_toEnemy) > 0.84; // ~33 degree cone
  }

  _updateCamera(dt) {
    this.player.getForward(_forward);
    this.player.getUp(_up);

    // Dynamic FOV boost when accelerating
    const targetFov = this.player.afterburner ? 74 : this.player.airbrake ? 58 : 64;
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 6));
    this.camera.updateProjectionMatrix();

    // Hide player mesh in cockpit/HUD views
    this.player.mesh.visible = this.player.alive && this.cameraMode === 0;

    const lookAtTarget = this.input.targetLookActive && this.selectedTarget && this.selectedTarget.alive;

    if (this.cameraMode === 0) {
      // 3rd-Person Chase Camera
      if (lookAtTarget) {
        // Orbit behind player so both jet & target are framed (Ace Combat Triangle-hold feel)
        _toEnemy.subVectors(this.selectedTarget.position, this.player.position).normalize();
        _camGoal
          .copy(this.player.position)
          .addScaledVector(_toEnemy, -26)
          .addScaledVector(_up, 6.5);
        this.camPosSmooth.lerp(_camGoal, Math.min(1, dt * 9));
        this.camera.position.copy(this.camPosSmooth);
        this.camera.up.set(0, 1, 0);
        this.camera.lookAt(this.selectedTarget.position);
      } else {
        _camGoal
          .copy(this.player.position)
          .addScaledVector(_forward, -25)
          .addScaledVector(_up, 6.2);
        this.camPosSmooth.lerp(_camGoal, Math.min(1, dt * 11));
        this.camera.position.copy(this.camPosSmooth);
        this.camera.up.lerp(_up, Math.min(1, dt * 8));
        _lookGoal.copy(this.player.position).addScaledVector(_forward, 120);
        this.camera.lookAt(_lookGoal);
      }
    } else {
      // Cockpit (1) or HUD-only 1st person (2)
      const offsetFwd = this.cameraMode === 1 ? 1.8 : 6.2;
      const offsetUp = this.cameraMode === 1 ? 1.15 : 0.6;
      this.camera.position
        .copy(this.player.position)
        .addScaledVector(_forward, offsetFwd)
        .addScaledVector(_up, offsetUp);
      this.camera.up.copy(_up);
      if (lookAtTarget) {
        this.camera.lookAt(this.selectedTarget.position);
      } else {
        _lookGoal.copy(this.camera.position).addScaledVector(_forward, 200);
        this.camera.lookAt(_lookGoal);
      }
    }
  }

  _finishMission(victory) {
    this.running = false;
    this.input.setActive(false);
    this.sound.stopEngine();

    const timeBonus = victory ? Math.round(this.timeRemaining * 15 * this.diffMult.scoreBonus) : 0;
    const totalScore = this.score + timeBonus;

    let rank = 'D';
    if (victory) {
      if (totalScore >= 8500) rank = 'S';
      else if (totalScore >= 6500) rank = 'A';
      else if (totalScore >= 4500) rank = 'B';
      else rank = 'C';
    }

    if (this.onMissionComplete) {
      this.onMissionComplete({
        victory,
        mission: this.mission,
        difficulty: this.getSettings().difficulty,
        scoreBonus: this.diffMult.scoreBonus,
        combatScore: this.score,
        timeBonus,
        totalScore,
        kills: this.kills,
        tgtDestroyed: this.tgtDestroyed,
        tgtTotal: this.tgtTotal,
        timeElapsed: this.timeElapsed,
        rank,
      });
    }
  }

  getHudSnapshot() {
    if (!this.player) return null;
    return {
      player: this.player,
      enemies: this.enemies,
      missiles: this.projectiles.missiles,
      selectedTarget: this.selectedTarget,
      isLockedOn: this.isLockedOn,
      incomingMissile: this.projectiles.hasIncomingEnemyMissile(this.player.position),
      cameraMode: this.cameraMode,
      radarMode: this.radarMode,
      mission: this.mission,
      timeRemaining: this.timeRemaining,
      score: this.score,
      tgtDestroyed: this.tgtDestroyed,
      tgtTotal: this.tgtTotal,
      hitMessage: this.hitMessageTimer > 0 ? this.hitMessage : null,
      radioMessage: this.radioTimer > 0 ? this.radioMessage : null,
      stickX: this.input.stickX,
      stickY: this.input.stickY,
      targetLookActive: this.input.targetLookActive,
    };
  }
}
