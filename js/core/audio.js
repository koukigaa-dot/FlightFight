/**
 * Procedural Web Audio API synthesizer for PS2 Ace Combat style audio.
 * Zero external audio assets required.
 */
export class SoundEngine {
  constructor(getSettings) {
    this.getSettings = getSettings;
    this.ctx = null;
    this.masterGain = null;
    this.seGain = null;
    this.bgmGain = null;

    this.engineOsc = null;
    this.engineNoise = null;
    this.engineGain = null;
    this.engineRunning = false;

    this.alertTimer = 0;
    this.lockToneTimer = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.seGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();

      this.seGain.connect(this.masterGain);
      this.bgmGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.syncVolumes();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  syncVolumes() {
    if (!this.ctx) return;
    const s = this.getSettings();
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime((s.volumeMaster ?? 70) / 100, now, 0.03);
    this.seGain.gain.setTargetAtTime((s.volumeSe ?? 80) / 100, now, 0.03);
    this.bgmGain.gain.setTargetAtTime((s.volumeBgm ?? 45) / 100, now, 0.03);
  }

  playUiClick(high = false) {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(high ? 1180 : 760, now);
    osc.frequency.exponentialRampToValueAtTime(high ? 1620 : 520, now + 0.045);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.seGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  startEngine() {
    this.unlock();
    if (!this.ctx || this.engineRunning) return;

    const now = this.ctx.currentTime;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.setValueAtTime(0.06, now);
    this.engineGain.connect(this.seGain);

    // Turbine hum
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.setValueAtTime(75, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, now);

    this.engineOsc.connect(filter);
    filter.connect(this.engineGain);
    this.engineOsc.start(now);
    this.engineFilter = filter;
    this.engineRunning = true;
  }

  updateEngine(speedRatio, afterburner) {
    if (!this.ctx || !this.engineRunning) return;
    const now = this.ctx.currentTime;
    const freq = 62 + speedRatio * 115 + (afterburner ? 35 : 0);
    const cutoff = 220 + speedRatio * 520 + (afterburner ? 320 : 0);
    const vol = 0.04 + speedRatio * 0.055 + (afterburner ? 0.035 : 0);
    this.engineOsc.frequency.setTargetAtTime(freq, now, 0.06);
    this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.06);
    this.engineGain.gain.setTargetAtTime(vol, now, 0.06);
  }

  stopEngine() {
    if (!this.engineRunning) return;
    try {
      this.engineOsc?.stop();
      this.engineOsc?.disconnect();
      this.engineGain?.disconnect();
    } catch {
      // ignore
    }
    this.engineOsc = null;
    this.engineGain = null;
    this.engineRunning = false;
  }

  playMissileLaunch() {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // White noise burst whoosh
    const dur = 0.42;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.seGain);
    src.start(now);
  }

  playGunShot() {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240 + Math.random() * 40, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.04);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(this.seGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playExplosion(scale = 1.0) {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.55 * Math.min(1.8, scale);
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(55, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.38, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.seGain);
    src.start(now);
  }

  playFlare() {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.seGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playHitConfirm() {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1500, now);
    osc.frequency.setValueAtTime(1950, now + 0.04);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.seGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  tickWarnings(dt, { locked, missileIncoming, stall }) {
    if (!this.ctx) return;
    this.lockToneTimer -= dt;
    this.alertTimer -= dt;

    if (missileIncoming && this.alertTimer <= 0) {
      this._beep(1320, 0.075, 0.14, 'square');
      this.alertTimer = 0.22;
    } else if (stall && this.alertTimer <= 0) {
      this._beep(620, 0.11, 0.12, 'sawtooth');
      this.alertTimer = 0.36;
    } else if (locked && this.lockToneTimer <= 0) {
      this._beep(980, 0.055, 0.07, 'sine');
      this.lockToneTimer = 0.28;
    }
  }

  _beep(freq, dur, vol, type = 'sine') {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.seGain);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }
}
