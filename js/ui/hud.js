import * as THREE from 'three';
import { BASE_MSL } from '../config/weapons.js';

const _proj = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _toPos = new THREE.Vector3();

const HUD_GREEN = '#38f29c';
const HUD_CYAN = '#48e5ff';
const HUD_AMBER = '#ffbe3b';
const HUD_RED = '#ff4444';

export class HudRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this._resize();
    window.addEventListener('resize', () => this._resize());
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setVisible(visible) {
    this.canvas.classList.toggle('hidden', !visible);
  }

  render(snap, camera) {
    if (!snap) return;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const now = performance.now() * 0.001;

    ctx.clearRect(0, 0, w, h);

    // 1. Cockpit canopy frame (Camera Mode 1)
    if (snap.cameraMode === 1) {
      this._drawCockpitFrame(ctx, w, h);
    }

    // 2. Pitch Ladder & Flight Instruments
    const { pitch, roll, headingDeg } = snap.player.getPitchRollHeading();
    this._drawPitchLadder(ctx, cx, cy, pitch, roll);
    this._drawHeadingTape(ctx, cx, 34, headingDeg);
    this._drawSpeedAndAltTapes(ctx, cx, cy, snap.player);

    // 3. Boresight + Click-less Virtual Stick Indicator
    this._drawCenterReticle(ctx, cx, cy, snap.stickX, snap.stickY, snap.player.autopilotActive);

    // 4. 3D Target Boxes, Lock-on Diamond, Gun Lead Pipper, Off-screen Arrow
    this._drawTargets(ctx, w, h, cx, cy, snap, camera, now);

    // 5. Top-Left Mission Panel
    this._drawMissionPanel(ctx, snap);

    // 6. Bottom-Left Tactical Radar (3 Modes)
    this._drawRadar(ctx, w, h, snap, headingDeg, now);

    // 7. Bottom-Right Weapon & Aircraft Damage Panel
    this._drawWeaponAndDamagePanel(ctx, w, h, snap);

    // 8. Radio Subtitle Box & Central Warnings
    this._drawWarningsAndRadio(ctx, w, h, cx, snap, now);
  }

  _drawCockpitFrame(ctx, w, h) {
    ctx.save();
    ctx.strokeStyle = 'rgba(18, 28, 36, 0.92)';
    ctx.fillStyle = 'rgba(8, 14, 20, 0.88)';
    ctx.lineWidth = 14;

    // Upper canopy arch struts
    ctx.beginPath();
    ctx.moveTo(0, h * 0.28);
    ctx.lineTo(w * 0.14, h * 0.06);
    ctx.lineTo(w * 0.86, h * 0.06);
    ctx.lineTo(w, h * 0.28);
    ctx.stroke();

    // Lower dashboard glare shield
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.82);
    ctx.lineTo(w * 0.24, h * 0.76);
    ctx.lineTo(w * 0.76, h * 0.76);
    ctx.lineTo(w, h * 0.82);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(56, 242, 156, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.24, h * 0.76);
    ctx.lineTo(w * 0.76, h * 0.76);
    ctx.stroke();
    ctx.restore();
  }

  _drawPitchLadder(ctx, cx, cy, pitch, roll) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - 190, cy - 160, 380, 320);
    ctx.clip();

    ctx.translate(cx, cy);
    ctx.rotate(roll);

    const pxPerRad = 320;
    const pitchDeg = THREE.MathUtils.radToDeg(pitch);

    ctx.strokeStyle = 'rgba(56, 242, 156, 0.52)';
    ctx.fillStyle = 'rgba(56, 242, 156, 0.75)';
    ctx.font = '11px "Share Tech Mono", monospace';
    ctx.lineWidth = 1.4;

    for (let deg = -80; deg <= 80; deg += 10) {
      const y = (pitchDeg - deg) * (pxPerRad / 57.3);
      if (Math.abs(y) > 210) continue;

      if (deg === 0) {
        // Horizon line
        ctx.beginPath();
        ctx.moveTo(-140, y);
        ctx.lineTo(-34, y);
        ctx.moveTo(34, y);
        ctx.lineTo(140, y);
        ctx.stroke();
      } else {
        const half = 68;
        const gap = 28;
        if (deg < 0) ctx.setLineDash([6, 4]);
        else ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(-half, y);
        ctx.lineTo(-gap, y);
        ctx.moveTo(gap, y);
        ctx.lineTo(half, y);
        // End ticks
        const tick = deg > 0 ? 7 : -7;
        ctx.moveTo(-half, y);
        ctx.lineTo(-half, y + tick);
        ctx.moveTo(half, y);
        ctx.lineTo(half, y + tick);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.textAlign = 'right';
        ctx.fillText(`${deg}`, -half - 6, y + 4);
        ctx.textAlign = 'left';
        ctx.fillText(`${deg}`, half + 6, y + 4);
      }
    }
    ctx.restore();
  }

  _drawHeadingTape(ctx, cx, y, headingDeg) {
    ctx.save();
    const tapeW = 300;
    ctx.beginPath();
    ctx.rect(cx - tapeW / 2, y - 16, tapeW, 34);
    ctx.clip();

    ctx.strokeStyle = HUD_GREEN;
    ctx.fillStyle = HUD_GREEN;
    ctx.font = '12px "Share Tech Mono", monospace';
    ctx.textAlign = 'center';

    const pxPerDeg = 4.2;
    const startDeg = Math.floor(headingDeg - 45);
    const endDeg = Math.ceil(headingDeg + 45);

    for (let d = startDeg; d <= endDeg; d++) {
      if (d % 5 !== 0) continue;
      const norm = ((d % 360) + 360) % 360;
      const x = cx + (d - headingDeg) * pxPerDeg;
      const isMajor = norm % 15 === 0;
      ctx.beginPath();
      ctx.moveTo(x, y + 12);
      ctx.lineTo(x, y + (isMajor ? 2 : 7));
      ctx.stroke();

      if (norm % 30 === 0) {
        const label =
          norm === 0 ? 'N' : norm === 90 ? 'E' : norm === 180 ? 'S' : norm === 270 ? 'W' : String(norm).padStart(3, '0');
        ctx.fillText(label, x, y - 2);
      }
    }
    ctx.restore();

    // Center heading caret & numeric readout
    ctx.save();
    ctx.strokeStyle = HUD_GREEN;
    ctx.fillStyle = 'rgba(4, 16, 26, 0.78)';
    ctx.fillRect(cx - 24, y + 16, 48, 18);
    ctx.strokeRect(cx - 24, y + 16, 48, 18);
    ctx.fillStyle = HUD_GREEN;
    ctx.font = '12px "Share Tech Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.round(headingDeg) % 360).padStart(3, '0'), cx, y + 29);
    ctx.restore();
  }

  _drawSpeedAndAltTapes(ctx, cx, cy, player) {
    ctx.save();
    ctx.strokeStyle = HUD_GREEN;
    ctx.fillStyle = HUD_GREEN;
    ctx.font = '13px "Share Tech Mono", monospace';

    const kts = Math.round(player.speed * 2.2);
    const altFt = Math.round(player.position.y * 3.28);

    // Left Speed Box
    const lx = cx - 225;
    ctx.fillStyle = 'rgba(4, 16, 26, 0.65)';
    ctx.fillRect(lx - 76, cy - 16, 76, 32);
    ctx.strokeRect(lx - 76, cy - 16, 76, 32);
    ctx.fillStyle = HUD_GREEN;
    ctx.textAlign = 'right';
    ctx.fillText('SPD', lx - 6, cy - 22);
    ctx.font = 'bold 16px "Share Tech Mono", monospace';
    ctx.fillText(String(kts), lx - 8, cy + 5);

    // Throttle / Afterburner indicator
    ctx.font = '11px "Share Tech Mono", monospace';
    if (player.afterburner) {
      ctx.fillStyle = HUD_AMBER;
      ctx.fillText('AFTERBURNER', lx - 4, cy + 32);
    } else if (player.airbrake) {
      ctx.fillStyle = HUD_CYAN;
      ctx.fillText('AIRBRAKE', lx - 4, cy + 32);
    }

    // Right Altitude Box
    const rx = cx + 225;
    ctx.fillStyle = 'rgba(4, 16, 26, 0.65)';
    ctx.fillRect(rx, cy - 16, 82, 32);
    ctx.strokeRect(rx, cy - 16, 82, 32);
    ctx.fillStyle = HUD_GREEN;
    ctx.textAlign = 'left';
    ctx.font = '13px "Share Tech Mono", monospace';
    ctx.fillText('ALT', rx + 6, cy - 22);
    ctx.font = 'bold 16px "Share Tech Mono", monospace';
    ctx.fillText(String(altFt), rx + 8, cy + 5);

    ctx.restore();
  }

  _drawCenterReticle(ctx, cx, cy, stickX, stickY, autopilot) {
    ctx.save();
    // Fixed boresight mark (-v-)
    ctx.strokeStyle = HUD_GREEN;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy);
    ctx.lineTo(cx - 7, cy);
    ctx.lineTo(cx, cy + 7);
    ctx.lineTo(cx + 7, cy);
    ctx.lineTo(cx + 20, cy);
    ctx.stroke();

    // Virtual flight stick ring & cursor dot
    const stickRadius = 56;
    ctx.strokeStyle = autopilot ? 'rgba(72, 229, 255, 0.55)' : 'rgba(56, 242, 156, 0.26)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, stickRadius, 0, Math.PI * 2);
    ctx.stroke();

    const sx = cx + stickX * stickRadius;
    const sy = cy + stickY * stickRadius;

    if (Math.hypot(stickX, stickY) > 0.04) {
      ctx.strokeStyle = 'rgba(72, 229, 255, 0.5)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }

    ctx.fillStyle = autopilot ? HUD_CYAN : HUD_GREEN;
    ctx.beginPath();
    ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawTargets(ctx, w, h, cx, cy, snap, camera, now) {
    camera.getWorldDirection(_camForward);

    for (const e of snap.enemies) {
      if (!e.alive) continue;
      const isSelected = e === snap.selectedTarget;
      const dist = Math.round(e.position.distanceTo(snap.player.position));

      _proj.copy(e.position).project(camera);
      _toPos.subVectors(e.position, camera.position);
      const inFront = _toPos.dot(_camForward) > 0;

      const sx = (_proj.x * 0.5 + 0.5) * w;
      const sy = (-_proj.y * 0.5 + 0.5) * h;
      const onScreen = inFront && sx >= 24 && sx <= w - 24 && sy >= 24 && sy <= h - 24;

      if (onScreen) {
        const color = isSelected && snap.isLockedOn
          ? HUD_RED
          : e.isTgt
          ? HUD_AMBER
          : HUD_GREEN;

        const size = isSelected ? 18 : 12;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = isSelected ? 2 : 1.3;

        // Target Box
        ctx.strokeRect(sx - size, sy - size, size * 2, size * 2);

        // Lock-on diamond + blinking corners
        if (isSelected) {
          if (snap.isLockedOn && Math.floor(now * 10) % 2 === 0) {
            ctx.beginPath();
            ctx.moveTo(sx, sy - size - 7);
            ctx.lineTo(sx + size + 7, sy);
            ctx.lineTo(sx, sy + size + 7);
            ctx.lineTo(sx - size - 7, sy);
            ctx.closePath();
            ctx.stroke();
          }

          // Gun lead pipper within 1300m
          if (dist < 1300) {
            const leadTime = dist / 1180;
            const leadPos = e.position.clone().addScaledVector(e.velocity, leadTime);
            leadPos.project(camera);
            const lx = (leadPos.x * 0.5 + 0.5) * w;
            const ly = (-leadPos.y * 0.5 + 0.5) * h;
            ctx.strokeStyle = 'rgba(255, 228, 117, 0.85)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(lx, ly, 10, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(lx, ly, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Labels
        ctx.font = '11px "Share Tech Mono", monospace';
        ctx.textAlign = 'left';
        const tag = e.isTgt ? `TGT ${e.name}` : e.name;
        ctx.fillText(tag, sx + size + 6, sy - 4);
        ctx.fillText(`${dist}m`, sx + size + 6, sy + 9);

        if (isSelected && snap.isLockedOn) {
          ctx.fillStyle = HUD_RED;
          ctx.fillText('LOCK', sx + size + 6, sy + 22);
        }

        // Mini HP bar
        const hpRatio = Math.max(0, e.hp / e.maxHp);
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(sx - size, sy + size + 4, size * 2, 3);
        ctx.fillStyle = color;
        ctx.fillRect(sx - size, sy + size + 4, size * 2 * hpRatio, 3);
        ctx.restore();
      } else if (isSelected) {
        // Off-screen directional pointer for selected target
        let dx = sx - cx;
        let dy = sy - cy;
        if (!inFront) {
          dx = -dx;
          dy = -dy;
        }
        const angle = Math.atan2(dy, dx);
        const rx = Math.min(w * 0.36, 320);
        const ry = Math.min(h * 0.34, 210);
        const px = cx + Math.cos(angle) * rx;
        const py = cy + Math.sin(angle) * ry;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);
        ctx.fillStyle = e.isTgt ? HUD_AMBER : HUD_GREEN;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(-8, -7);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-8, 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  _drawMissionPanel(ctx, snap) {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 16, 26, 0.72)';
    ctx.strokeStyle = 'rgba(72, 229, 255, 0.45)';
    ctx.fillRect(18, 18, 250, 92);
    ctx.strokeRect(18, 18, 250, 92);

    const mins = Math.floor(snap.timeRemaining / 60);
    const secs = Math.floor(snap.timeRemaining % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    ctx.fillStyle = HUD_CYAN;
    ctx.font = '12px "Share Tech Mono", monospace';
    ctx.fillText(snap.mission.code, 28, 36);

    ctx.fillStyle = snap.timeRemaining < 45 ? HUD_RED : HUD_GREEN;
    ctx.font = 'bold 18px "Share Tech Mono", monospace';
    ctx.fillText(`TIME  ${timeStr}`, 28, 58);

    ctx.fillStyle = HUD_GREEN;
    ctx.font = '13px "Share Tech Mono", monospace';
    ctx.fillText(`SCORE ${String(snap.score).padStart(6, '0')}`, 28, 78);

    ctx.fillStyle = HUD_AMBER;
    ctx.fillText(`TGT   ${snap.tgtDestroyed} / ${snap.tgtTotal}`, 28, 97);
    ctx.restore();
  }

  _drawRadar(ctx, w, h, snap, headingDeg, now) {
    const mode = snap.radarMode;
    const isFull = mode === 2;
    const size = isFull ? Math.min(w, h) * 0.48 : 176;
    const rx = isFull ? w * 0.5 - size * 0.5 : 20;
    const ry = isFull ? h * 0.5 - size * 0.5 : h - size - 20;
    const rcx = rx + size * 0.5;
    const rcy = ry + size * 0.5;
    const radius = size * 0.46;

    const range = mode === 0 ? 2600 : mode === 1 ? 5200 : 8500;
    const headingRad = THREE.MathUtils.degToRad(headingDeg);

    ctx.save();
    ctx.fillStyle = isFull ? 'rgba(4, 16, 26, 0.86)' : 'rgba(4, 16, 26, 0.74)';
    ctx.strokeStyle = 'rgba(56, 242, 156, 0.58)';
    ctx.lineWidth = 1.4;
    ctx.fillRect(rx, ry, size, size);
    ctx.strokeRect(rx, ry, size, size);

    // Clip radar interior
    ctx.beginPath();
    ctx.rect(rx + 2, ry + 2, size - 4, size - 4);
    ctx.clip();

    // Range rings & crosshair
    ctx.strokeStyle = 'rgba(56, 242, 156, 0.22)';
    ctx.beginPath();
    ctx.arc(rcx, rcy, radius * 0.5, 0, Math.PI * 2);
    ctx.arc(rcx, rcy, radius, 0, Math.PI * 2);
    ctx.moveTo(rx, rcy);
    ctx.lineTo(rx + size, rcy);
    ctx.moveTo(rcx, ry);
    ctx.lineTo(rcx, ry + size);
    ctx.stroke();

    // Vision cone (upward when heading-up)
    if (!isFull) {
      ctx.fillStyle = 'rgba(56, 242, 156, 0.1)';
      ctx.beginPath();
      ctx.moveTo(rcx, rcy);
      ctx.arc(rcx, rcy, radius, -Math.PI * 0.5 - 0.52, -Math.PI * 0.5 + 0.52);
      ctx.closePath();
      ctx.fill();
    }

    const projectToRadar = (worldPos) => {
      const dx = worldPos.x - snap.player.position.x;
      const dz = worldPos.z - snap.player.position.z;
      let lx, ly;
      if (isFull) {
        lx = dx;
        ly = dz;
      } else {
        // Rotate by -heading so player nose points UP
        const c = Math.cos(-headingRad);
        const s = Math.sin(-headingRad);
        lx = dx * c - dz * s;
        ly = dx * s + dz * c;
      }
      return {
        x: rcx + (lx / range) * radius,
        y: rcy + (ly / range) * radius,
      };
    };

    // Plot enemies
    for (const e of snap.enemies) {
      if (!e.alive) continue;
      const p = projectToRadar(e.position);
      const isSel = e === snap.selectedTarget;
      ctx.fillStyle = isSel ? HUD_RED : e.isTgt ? HUD_AMBER : HUD_GREEN;
      if (e.domain === 'AIR') {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 4);
        ctx.lineTo(p.x + 4, p.y + 3);
        ctx.lineTo(p.x - 4, p.y + 3);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
      }
      if (isSel) {
        ctx.strokeStyle = HUD_RED;
        ctx.strokeRect(p.x - 6, p.y - 6, 12, 12);
      }
    }

    // Plot missiles
    for (const m of snap.missiles) {
      const p = projectToRadar(m.position);
      ctx.fillStyle = m.owner === 'player' ? HUD_CYAN : Math.floor(now * 12) % 2 === 0 ? HUD_RED : '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, m.owner === 'player' ? 2 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player icon at center
    ctx.save();
    ctx.translate(rcx, rcy);
    if (isFull) ctx.rotate(headingRad);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(0, 2);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();

    // Radar mode label
    ctx.save();
    ctx.fillStyle = HUD_CYAN;
    ctx.font = '11px "Share Tech Mono", monospace';
    const modeLabel = mode === 0 ? 'RADAR: MINI [E]' : mode === 1 ? 'RADAR: WIDE [E]' : 'TACTICAL MAP [E]';
    ctx.fillText(modeLabel, rx + 6, ry + 14);
    ctx.restore();
  }

  _drawWeaponAndDamagePanel(ctx, w, h, snap) {
    const pw = 256;
    const ph = 152;
    const px = w - pw - 20;
    const py = h - ph - 20;
    const p = snap.player;
    const activeWep = p.getActiveWeaponState();

    ctx.save();
    ctx.fillStyle = 'rgba(4, 16, 26, 0.78)';
    ctx.strokeStyle = 'rgba(56, 242, 156, 0.55)';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeRect(px, py, pw, ph);

    // Aircraft wireframe damage indicator (left side of panel)
    const hpPct = Math.round((p.hp / p.maxHp) * 100);
    const dmgColor = hpPct > 60 ? HUD_GREEN : hpPct > 30 ? HUD_AMBER : HUD_RED;
    const sx = px + 44;
    const sy = py + 72;

    ctx.strokeStyle = dmgColor;
    ctx.fillStyle = dmgColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 34);
    ctx.lineTo(sx + 6, sy - 10);
    ctx.lineTo(sx + 26, sy + 6);
    ctx.lineTo(sx + 26, sy + 14);
    ctx.lineTo(sx + 7, sy + 10);
    ctx.lineTo(sx + 13, sy + 28);
    ctx.lineTo(sx + 4, sy + 28);
    ctx.lineTo(sx, sy + 22);
    ctx.lineTo(sx - 4, sy + 28);
    ctx.lineTo(sx - 13, sy + 28);
    ctx.lineTo(sx - 7, sy + 10);
    ctx.lineTo(sx - 26, sy + 14);
    ctx.lineTo(sx - 26, sy + 6);
    ctx.lineTo(sx - 6, sy - 10);
    ctx.closePath();
    ctx.stroke();

    ctx.font = 'bold 13px "Share Tech Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`DMG ${100 - hpPct}%`, sx, py + 126);
    ctx.font = '11px "Share Tech Mono", monospace';
    ctx.fillStyle = HUD_CYAN;
    ctx.fillText(`HP ${Math.ceil(p.hp)}/${p.maxHp}`, sx, py + 142);

    // Weapons column (right side of panel)
    const wx = px + 92;
    ctx.textAlign = 'left';

    // Active Weapon Header
    ctx.fillStyle = HUD_AMBER;
    ctx.font = 'bold 14px "Share Tech Mono", monospace';
    ctx.fillText(`► ${activeWep.name}`, wx, py + 24);
    ctx.textAlign = 'right';
    ctx.fillStyle = activeWep.ammo > 0 ? HUD_GREEN : HUD_RED;
    ctx.fillText(String(activeWep.ammo).padStart(3, '0'), px + pw - 12, py + 24);

    // Ready slot bars for active weapon
    const slotCount = Math.min(activeWep.slots.length, 6);
    const barTotalW = 148;
    const barGap = 4;
    const barW = (barTotalW - barGap * (slotCount - 1)) / slotCount;
    for (let i = 0; i < slotCount; i++) {
      const rem = activeWep.slots[i];
      const fill = rem <= 0 ? 1 : Math.max(0, 1 - rem / activeWep.reloadTime);
      const bx = wx + i * (barW + barGap);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(bx, py + 32, barW, 8);
      ctx.fillStyle = fill >= 1 ? HUD_GREEN : HUD_AMBER;
      ctx.fillRect(bx, py + 32, barW * fill, 8);
    }

    // Rescue reload status when MSL is 0
    ctx.textAlign = 'left';
    ctx.font = '11px "Share Tech Mono", monospace';
    if (p.mslAmmo <= 0) {
      const rem = Math.max(0, BASE_MSL.rescueCooldown - p.mslRescueTimer).toFixed(1);
      ctx.fillStyle = HUD_AMBER;
      ctx.fillText(`MSL RESCUE: ${rem}s`, wx, py + 56);
    } else {
      ctx.fillStyle = p.weaponIndex === 0 ? HUD_GREEN : 'rgba(200,235,230,0.65)';
      ctx.fillText(`MSL  ${String(p.mslAmmo).padStart(3, '0')}`, wx, py + 56);
    }

    // SPW1 & SPW2 summary
    for (let i = 0; i < 2; i++) {
      const st = p.spwStates[i];
      ctx.fillStyle = p.weaponIndex === i + 1 ? HUD_GREEN : 'rgba(200,235,230,0.65)';
      ctx.fillText(
        `SPW${i + 1} ${st.config.id.padEnd(5, ' ')} ${String(st.ammo).padStart(3, '0')}`,
        wx,
        py + 74 + i * 16
      );
    }

    // Gun & Flares
    ctx.fillStyle = HUD_CYAN;
    ctx.fillText(`GUN  ${String(p.gunAmmo).padStart(4, '0')}`, wx, py + 114);
    ctx.fillStyle = p.flareCooldown > 0 ? HUD_AMBER : HUD_GREEN;
    const flrTxt = p.flareCooldown > 0 ? `FLR  ${p.flares} (CD ${p.flareCooldown.toFixed(1)}s)` : `FLR  ${p.flares} [SPACE]`;
    ctx.fillText(flrTxt, wx, py + 132);

    const viewNames = ['CHASE', 'COCKPIT', 'HUD'];
    ctx.fillStyle = 'rgba(150,210,215,0.75)';
    ctx.fillText(`CAM: ${viewNames[snap.cameraMode]} [C]`, wx, py + 146);

    ctx.restore();
  }

  _drawWarningsAndRadio(ctx, w, h, cx, snap, now) {
    ctx.save();
    ctx.textAlign = 'center';

    // Flashing critical banners
    const flashOn = Math.floor(now * 6) % 2 === 0;
    let warnY = h * 0.27;

    if (snap.incomingMissile) {
      if (flashOn) {
        ctx.fillStyle = 'rgba(120, 12, 12, 0.72)';
        ctx.fillRect(cx - 120, warnY - 18, 240, 26);
        ctx.strokeStyle = HUD_RED;
        ctx.strokeRect(cx - 120, warnY - 18, 240, 26);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 15px "Orbitron", monospace';
        ctx.fillText('!! MISSILE ALERT !!', cx, warnY);
      }
      warnY += 32;
    }

    if (snap.player.pullUpWarning && flashOn) {
      ctx.fillStyle = HUD_RED;
      ctx.font = 'bold 15px "Orbitron", monospace';
      ctx.fillText('PULL UP // LOW ALTITUDE', cx, warnY);
      warnY += 26;
    }

    if (snap.player.stalling && flashOn) {
      ctx.fillStyle = HUD_AMBER;
      ctx.font = 'bold 14px "Orbitron", monospace';
      ctx.fillText('STALL WARNING', cx, warnY);
      warnY += 24;
    }

    if (snap.player.autopilotActive) {
      ctx.fillStyle = HUD_CYAN;
      ctx.font = 'bold 13px "Orbitron", monospace';
      ctx.fillText('AUTOPILOT ENGAGED', cx, warnY);
      warnY += 22;
    }

    if (snap.targetLookActive) {
      ctx.fillStyle = HUD_CYAN;
      ctx.font = '12px "Share Tech Mono", monospace';
      ctx.fillText('[ TARGET TRACKING CAMERA ]', cx, h - 26);
    }

    // Hit / Destroy banner
    if (snap.hitMessage) {
      ctx.fillStyle = snap.hitMessage.color;
      ctx.font = 'bold 17px "Orbitron", monospace';
      ctx.fillText(snap.hitMessage.text, cx, h * 0.38);
    }

    // Radio subtitle box (PS2 AC style)
    if (snap.radioMessage) {
      const bw = Math.min(580, w - 40);
      const bx = cx - bw * 0.5;
      const by = 82;
      ctx.fillStyle = 'rgba(4, 16, 26, 0.82)';
      ctx.strokeStyle = 'rgba(56, 242, 156, 0.65)';
      ctx.fillRect(bx, by, bw, 54);
      ctx.strokeRect(bx, by, bw, 54);

      ctx.textAlign = 'left';
      ctx.fillStyle = HUD_GREEN;
      ctx.font = 'bold 12px "Share Tech Mono", monospace';
      ctx.fillText(`<< ${snap.radioMessage.speaker} >>`, bx + 14, by + 19);

      // Animated radio waveform
      ctx.fillStyle = HUD_CYAN;
      for (let i = 0; i < 10; i++) {
        const amp = 3 + Math.abs(Math.sin(now * 14 + i * 0.9)) * 10;
        ctx.fillRect(bx + bw - 82 + i * 7, by + 18 - amp * 0.5, 4, amp);
      }

      ctx.fillStyle = '#e8fff7';
      ctx.font = '13px "Noto Sans JP", sans-serif';
      ctx.fillText(snap.radioMessage.text, bx + 14, by + 40);
    }

    ctx.restore();
  }
}
