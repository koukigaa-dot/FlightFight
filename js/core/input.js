/**
 * Input manager supporting:
 * - Click-less mouse cursor virtual flight stick (Pointer Lock preferred + fallback)
 * - Fully rebindable keyboard & mouse actions
 * - Shift tap (cycle target) vs hold (look-at target)
 * - A + D simultaneous press (Autopilot)
 */
export class InputManager {
  constructor(canvas, getSettings) {
    this.canvas = canvas;
    this.getSettings = getSettings;

    this.active = false;
    this.pointerLocked = false;

    // Virtual flight stick state in [-1, 1]
    // stickX > 0 => right roll, stickY > 0 => mouse moved down => pitch up
    this.stickX = 0;
    this.stickY = 0;

    this.pressedCodes = new Set();
    this.justPressed = new Set();
    this.wheelDelta = 0;

    // Target key tap vs hold tracking
    this.targetKeyDownTime = 0;
    this.targetKeyHeld = false;
    this.targetTapQueued = false;
    this.targetLookActive = false;

    // Pause / banner callbacks
    this.onPauseRequested = null;
    this.onPointerLockChanged = null;

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (!this.active) return;

      const kb = this.getSettings().keybinds;
      if (e.code === kb.pause) {
        e.preventDefault();
        if (this.onPauseRequested) this.onPauseRequested();
        return;
      }

      // Prevent browser scrolling on Space / Shift / Arrow keys during flight
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }

      const normCode = this._normalizeShift(e.code, kb.targetAction);
      if (!this.pressedCodes.has(normCode)) {
        this.pressedCodes.add(normCode);
        this.justPressed.add(normCode);

        if (normCode === kb.targetAction) {
          this.targetKeyDownTime = performance.now();
          this.targetKeyHeld = true;
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      const kb = this.getSettings().keybinds;
      const normCode = this._normalizeShift(e.code, kb.targetAction);
      this.pressedCodes.delete(normCode);

      if (normCode === kb.targetAction && this.targetKeyHeld) {
        const heldMs = performance.now() - this.targetKeyDownTime;
        if (heldMs < 260) {
          this.targetTapQueued = true;
        }
        this.targetKeyHeld = false;
        this.targetLookActive = false;
      }
    });

    window.addEventListener('mousedown', (e) => {
      if (!this.active) return;
      const code = `Mouse${e.button}`;
      if (!this.pressedCodes.has(code)) {
        this.pressedCodes.add(code);
        this.justPressed.add(code);
      }
      const kb = this.getSettings().keybinds;
      if (code === kb.targetAction) {
        this.targetKeyDownTime = performance.now();
        this.targetKeyHeld = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      const code = `Mouse${e.button}`;
      this.pressedCodes.delete(code);
      const kb = this.getSettings().keybinds;
      if (code === kb.targetAction && this.targetKeyHeld) {
        const heldMs = performance.now() - this.targetKeyDownTime;
        if (heldMs < 260) {
          this.targetTapQueued = true;
        }
        this.targetKeyHeld = false;
        this.targetLookActive = false;
      }
    });

    window.addEventListener('contextmenu', (e) => {
      if (this.active) e.preventDefault();
    });

    window.addEventListener(
      'wheel',
      (e) => {
        if (!this.active) return;
        e.preventDefault();
        this.wheelDelta += Math.sign(e.deltaY);
      },
      { passive: false }
    );

    window.addEventListener('mousemove', (e) => {
      if (!this.active) return;
      const sens = this.getSettings().mouseSensitivity ?? 1.0;

      if (this.pointerLocked) {
        // Virtual joystick driven by pointer movement without clicking
        const scale = 0.0042 * sens;
        this.stickX += e.movementX * scale;
        this.stickY += e.movementY * scale;

        // Clamp inside unit circle
        const len = Math.hypot(this.stickX, this.stickY);
        if (len > 1) {
          this.stickX /= len;
          this.stickY /= len;
        }
      } else {
        // Fallback when pointer lock is unavailable: cursor offset from screen center
        const cx = window.innerWidth * 0.5;
        const cy = window.innerHeight * 0.5;
        const radius = Math.min(cx, cy) * (0.65 / Math.max(0.4, sens));
        let sx = (e.clientX - cx) / radius;
        let sy = (e.clientY - cy) / radius;
        const len = Math.hypot(sx, sy);
        if (len > 1) {
          sx /= len;
          sy /= len;
        }
        this.stickX = sx;
        this.stickY = sy;
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
      if (this.onPointerLockChanged) {
        this.onPointerLockChanged(this.pointerLocked);
      }
    });

    window.addEventListener('blur', () => {
      this.clearState();
    });
  }

  _normalizeShift(code, targetBind) {
    if (
      (targetBind === 'ShiftLeft' || targetBind === 'ShiftRight') &&
      (code === 'ShiftLeft' || code === 'ShiftRight')
    ) {
      return targetBind;
    }
    return code;
  }

  setActive(isActive) {
    this.active = isActive;
    if (!isActive) {
      this.clearState();
      this.exitPointerLock();
    }
  }

  clearState() {
    this.pressedCodes.clear();
    this.justPressed.clear();
    this.wheelDelta = 0;
    this.targetKeyHeld = false;
    this.targetTapQueued = false;
    this.targetLookActive = false;
  }

  centerStick() {
    this.stickX = 0;
    this.stickY = 0;
  }

  requestPointerLock() {
    if (this.canvas.requestPointerLock) {
      try {
        this.canvas.requestPointerLock();
      } catch {
        // Ignore if browser rejects outside gesture
      }
    }
  }

  exitPointerLock() {
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
  }

  update(dt) {
    if (this.targetKeyHeld) {
      const heldMs = performance.now() - this.targetKeyDownTime;
      if (heldMs >= 260) {
        this.targetLookActive = true;
      }
    }

    // Gentle deadzone stabilization very close to center
    const len = Math.hypot(this.stickX, this.stickY);
    if (len < 0.03) {
      const decay = Math.max(0, 1 - dt * 8);
      this.stickX *= decay;
      this.stickY *= decay;
    }
  }

  endFrame() {
    this.justPressed.clear();
    this.wheelDelta = 0;
    this.targetTapQueued = false;
  }

  isDown(action) {
    const code = this.getSettings().keybinds[action];
    return this.pressedCodes.has(code);
  }

  wasPressed(action) {
    const code = this.getSettings().keybinds[action];
    if (code === 'Wheel') {
      return this.wheelDelta !== 0;
    }
    return this.justPressed.has(code);
  }

  getWeaponCycleDelta() {
    const code = this.getSettings().keybinds.cycleWeapon;
    if (code === 'Wheel') {
      return this.wheelDelta;
    }
    return this.justPressed.has(code) ? 1 : 0;
  }

  getFlightAxes() {
    const deadzone = 0.05;
    const applyDz = (v) => {
      const abs = Math.abs(v);
      if (abs < deadzone) return 0;
      return Math.sign(v) * ((abs - deadzone) / (1 - deadzone));
    };

    const yawLeft = this.isDown('yawLeft');
    const yawRight = this.isDown('yawRight');
    const autopilot = yawLeft && yawRight;

    let yaw = 0;
    if (!autopilot) {
      if (yawLeft) yaw += 1;
      if (yawRight) yaw -= 1;
    }

    return {
      // Spec: mouse down = pitch up (+1), mouse up = pitch down (-1)
      pitch: applyDz(this.stickY),
      // Spec: mouse right = right roll (+1), mouse left = left roll (-1)
      roll: applyDz(this.stickX),
      yaw,
      autopilot,
      accelerate: this.isDown('accelerate'),
      decelerate: this.isDown('decelerate'),
    };
  }
}
