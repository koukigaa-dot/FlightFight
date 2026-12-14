import {
  DIFFICULTIES,
  KEYBIND_LABELS,
  CUSTOMIZE_SLIDERS,
  formatCodeLabel,
} from '../config/defaults.js';
import { AIRCRAFT_LIST, getAircraftById } from '../config/aircraft.js';
import { SPW_LIST, getSpwById } from '../config/weapons.js';
import { MISSIONS, getMissionById } from '../config/missions.js';

/**
 * Coordinates all 6 UI screens:
 * Title, Settings, Stage Select, Sortie Prep, Game (+Pause), and Result.
 */
export class ScreenManager {
  constructor({ storage, sceneMgr, sound, engine, hud, input }) {
    this.storage = storage;
    this.sceneMgr = sceneMgr;
    this.sound = sound;
    this.engine = engine;
    this.hud = hud;
    this.input = input;

    this.currentScreen = 'title';
    this.settingsReturnTo = 'title';
    this.aircraftFilter = 'ALL';
    this.listeningKeybind = null;

    this.screens = {
      title: document.getElementById('screen-title'),
      settings: document.getElementById('screen-settings'),
      stage: document.getElementById('screen-stage'),
      sortie: document.getElementById('screen-sortie'),
      pause: document.getElementById('screen-pause'),
      result: document.getElementById('screen-result'),
    };
    this.lockBanner = document.getElementById('pointer-lock-banner');

    this._bindButtons();
    this._setupKeybindCapture();
    this._renderSettingsUI();
    this._renderStageSelectUI();
    this._renderSortiePrepUI();

    this.engine.onMissionComplete = (res) => this.showResult(res);
    this.input.onPauseRequested = () => {
      if (this.currentScreen === 'game') this.openPause();
      else if (this.currentScreen === 'pause') this.resumeGame();
    };
    this.input.onPointerLockChanged = (locked) => {
      if (this.currentScreen === 'game') {
        this.lockBanner.classList.toggle('hidden', locked);
      } else {
        this.lockBanner.classList.add('hidden');
      }
    };

    this.lockBanner.addEventListener('click', () => {
      this.sound.unlock();
      this.input.requestPointerLock();
    });
  }

  showScreen(name) {
    this.currentScreen = name;
    for (const [k, el] of Object.entries(this.screens)) {
      el.classList.toggle('active', k === name);
    }

    const inFlight = name === 'game' || name === 'pause' || name === 'result';
    this.hud.setVisible(name === 'game' || name === 'pause');
    this.lockBanner.classList.toggle('hidden', name !== 'game' || this.input.pointerLocked);

    if (!inFlight) {
      this.sceneMgr.setMode('hangar');
      this.sceneMgr.setHangarAircraft(getAircraftById(this.storage.loadout.aircraftId));
    }
  }

  _bindButtons() {
    // 1. Title
    document.getElementById('btn-title-start').addEventListener('click', () => {
      this.sound.playUiClick(true);
      this._renderStageSelectUI();
      this.showScreen('stage');
    });
    document.getElementById('btn-title-settings').addEventListener('click', () => {
      this.sound.playUiClick(false);
      this.settingsReturnTo = 'title';
      this._renderSettingsUI();
      this.showScreen('settings');
    });

    // 2. Settings
    document.getElementById('btn-settings-back').addEventListener('click', () => {
      this.sound.playUiClick(false);
      this.listeningKeybind = null;
      this.showScreen(this.settingsReturnTo);
    });
    document.getElementById('btn-settings-reset').addEventListener('click', () => {
      this.sound.playUiClick(true);
      this.storage.resetSettings();
      this.sound.syncVolumes();
      this.sceneMgr.applyQuality();
      this._renderSettingsUI();
    });

    // Difficulty buttons
    document.querySelectorAll('#opt-difficulty-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.playUiClick(true);
        this.storage.settings.difficulty = btn.dataset.diff;
        this.storage.save();
        this._renderSettingsUI();
      });
    });

    // Quality buttons
    document.querySelectorAll('#opt-quality-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.playUiClick(true);
        this.storage.settings.quality = btn.dataset.quality;
        this.storage.save();
        this.sceneMgr.applyQuality();
        this._renderSettingsUI();
      });
    });

    // Volume & Sensitivity sliders
    const bindRange = (id, key, suffix, onChange) => {
      const el = document.getElementById(id);
      el.addEventListener('input', () => {
        this.storage.settings[key] = Number(el.value);
        this.storage.save();
        const badge = document.getElementById(id.replace('opt-', 'val-'));
        if (badge) {
          badge.textContent = suffix === 'f' ? Number(el.value).toFixed(2) : `${el.value}${suffix}`;
        }
        if (onChange) onChange();
      });
    };
    bindRange('opt-volume-master', 'volumeMaster', '%', () => this.sound.syncVolumes());
    bindRange('opt-volume-bgm', 'volumeBgm', '%', () => this.sound.syncVolumes());
    bindRange('opt-volume-se', 'volumeSe', '%', () => this.sound.syncVolumes());
    bindRange('opt-sensitivity', 'mouseSensitivity', 'f');

    // 3. Stage Select
    document.getElementById('btn-stage-back').addEventListener('click', () => {
      this.sound.playUiClick(false);
      this.showScreen('title');
    });
    document.getElementById('btn-stage-proceed').addEventListener('click', () => {
      this.sound.playUiClick(true);
      this._renderSortiePrepUI();
      this.showScreen('sortie');
    });

    // 4. Sortie Prep
    document.getElementById('btn-sortie-back').addEventListener('click', () => {
      this.sound.playUiClick(false);
      this._renderStageSelectUI();
      this.showScreen('stage');
    });

    document.querySelectorAll('#aircraft-filter-tabs .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.playUiClick(false);
        this.aircraftFilter = btn.dataset.cat;
        document
          .querySelectorAll('#aircraft-filter-tabs .tab-btn')
          .forEach((b) => b.classList.toggle('active', b === btn));
        this._renderAircraftList();
      });
    });

    document.getElementById('select-spw-1').addEventListener('change', (e) => {
      this.storage.loadout.spw1 = e.target.value;
      this.storage.save();
      this._updateSpwDescriptions();
    });
    document.getElementById('select-spw-2').addEventListener('change', (e) => {
      this.storage.loadout.spw2 = e.target.value;
      this.storage.save();
      this._updateSpwDescriptions();
    });

    document.getElementById('btn-customize-reset').addEventListener('click', () => {
      this.sound.playUiClick(false);
      this.storage.resetCustomization();
      this._renderSortiePrepUI();
    });

    document.getElementById('btn-sortie-launch').addEventListener('click', () => {
      this.sound.playUiClick(true);
      this.launchMission();
    });

    // 5. Pause Menu
    document.getElementById('btn-pause-resume').addEventListener('click', () => {
      this.sound.playUiClick(true);
      this.resumeGame();
    });
    document.getElementById('btn-pause-retry').addEventListener('click', () => {
      this.sound.playUiClick(true);
      this.launchMission();
    });
    document.getElementById('btn-pause-settings').addEventListener('click', () => {
      this.sound.playUiClick(false);
      this.settingsReturnTo = 'pause';
      this._renderSettingsUI();
      this.showScreen('settings');
    });
    document.getElementById('btn-pause-sortie').addEventListener('click', () => {
      this.sound.playUiClick(false);
      this.engine.cleanup();
      this._renderSortiePrepUI();
      this.showScreen('sortie');
    });
    document.getElementById('btn-pause-title').addEventListener('click', () => {
      this.sound.playUiClick(false);
      this.engine.cleanup();
      this.showScreen('title');
    });

    // 6. Result Screen
    document.getElementById('btn-result-retry').addEventListener('click', () => {
      this.sound.playUiClick(true);
      this.launchMission();
    });
    document.getElementById('btn-result-stage').addEventListener('click', () => {
      this.sound.playUiClick(true);
      this.engine.cleanup();
      this._renderStageSelectUI();
      this.showScreen('stage');
    });
    document.getElementById('btn-result-title').addEventListener('click', () => {
      this.sound.playUiClick(false);
      this.engine.cleanup();
      this.showScreen('title');
    });
  }

  _setupKeybindCapture() {
    window.addEventListener('keydown', (e) => {
      if (!this.listeningKeybind) return;
      e.preventDefault();
      e.stopPropagation();
      this.storage.settings.keybinds[this.listeningKeybind] = e.code;
      this.storage.save();
      this.listeningKeybind = null;
      this._renderKeybindList();
    });

    window.addEventListener('mousedown', (e) => {
      if (!this.listeningKeybind) return;
      if (e.target.classList.contains('keybind-btn')) return;
      e.preventDefault();
      e.stopPropagation();
      this.storage.settings.keybinds[this.listeningKeybind] = `Mouse${e.button}`;
      this.storage.save();
      this.listeningKeybind = null;
      this._renderKeybindList();
    });

    window.addEventListener('wheel', (e) => {
      if (!this.listeningKeybind) return;
      e.preventDefault();
      this.storage.settings.keybinds[this.listeningKeybind] = 'Wheel';
      this.storage.save();
      this.listeningKeybind = null;
      this._renderKeybindList();
    }, { passive: false });
  }

  _renderSettingsUI() {
    const s = this.storage.settings;

    document.querySelectorAll('#opt-difficulty-group .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.diff === s.difficulty);
    });
    document.getElementById('opt-difficulty-desc').textContent =
      DIFFICULTIES[s.difficulty]?.description || '';

    document.querySelectorAll('#opt-quality-group .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.quality === s.quality);
    });

    document.getElementById('opt-volume-master').value = s.volumeMaster;
    document.getElementById('val-volume-master').textContent = `${s.volumeMaster}%`;
    document.getElementById('opt-volume-bgm').value = s.volumeBgm;
    document.getElementById('val-volume-bgm').textContent = `${s.volumeBgm}%`;
    document.getElementById('opt-volume-se').value = s.volumeSe;
    document.getElementById('val-volume-se').textContent = `${s.volumeSe}%`;
    document.getElementById('opt-sensitivity').value = s.mouseSensitivity;
    document.getElementById('val-sensitivity').textContent = Number(s.mouseSensitivity).toFixed(2);

    this._renderKeybindList();
  }

  _renderKeybindList() {
    const container = document.getElementById('keybind-list');
    container.innerHTML = '';
    const kb = this.storage.settings.keybinds;

    for (const [action, label] of Object.entries(KEYBIND_LABELS)) {
      const row = document.createElement('div');
      row.className = 'keybind-item';

      const span = document.createElement('span');
      span.textContent = label;

      const btn = document.createElement('button');
      btn.className = 'keybind-btn';
      const isListening = this.listeningKeybind === action;
      if (isListening) btn.classList.add('listening');
      btn.textContent = isListening ? 'PRESS KEY...' : formatCodeLabel(kb[action]);

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.sound.playUiClick(false);
        this.listeningKeybind = isListening ? null : action;
        this._renderKeybindList();
      });

      row.append(span, btn);
      container.appendChild(row);
    }
  }

  _renderStageSelectUI() {
    const diff = this.storage.settings.difficulty;
    document.getElementById('stage-diff-label').textContent = diff.toUpperCase();

    const listEl = document.getElementById('mission-list');
    listEl.innerHTML = '';

    for (const m of MISSIONS) {
      const rec = this.storage.records[m.id];
      const card = document.createElement('div');
      card.className = 'mission-card';
      if (this.storage.loadout.missionId === m.id) card.classList.add('selected');

      card.innerHTML = `
        <div class="mission-card-top">
          <span>${m.code}</span>
          <span>${m.playable ? (rec ? `RANK ${rec.rank}` : 'READY') : 'PHASE 4'}</span>
        </div>
        <div class="mission-card-name">${m.name}</div>
        <div class="mission-card-meta">
          <span>${m.typeLabel}</span>
          <span>${m.area}</span>
        </div>
      `;

      card.addEventListener('click', () => {
        this.sound.playUiClick(false);
        this.storage.loadout.missionId = m.id;
        this.storage.save();
        this._renderStageSelectUI();
      });

      listEl.appendChild(card);
    }

    const selected = getMissionById(this.storage.loadout.missionId);
    const diffInfo = DIFFICULTIES[diff] || DIFFICULTIES.Normal;
    const rec = this.storage.records[selected.id];

    const effTime = Math.round(
      selected.timeLimit * (selected.type === 'TARGET_DESTROY' ? diffInfo.targetTimeLimit : 1.0)
    );
    const minStr = `${Math.floor(effTime / 60)}:${String(effTime % 60).padStart(2, '0')}`;

    document.getElementById('mission-detail').innerHTML = `
      <div class="briefing-banner">
        <div class="briefing-code">${selected.code} // ${selected.area}</div>
        <div class="briefing-title">${selected.name}</div>
        <p class="briefing-desc">${selected.briefing}</p>
      </div>
      <div class="briefing-grid">
        <div class="briefing-stat">
          <div class="briefing-stat-label">MISSION TYPE</div>
          <div class="briefing-stat-val">${selected.typeLabel}</div>
        </div>
        <div class="briefing-stat">
          <div class="briefing-stat-label">CLEAR CONDITION</div>
          <div class="briefing-stat-val">${selected.conditionText}</div>
        </div>
        <div class="briefing-stat">
          <div class="briefing-stat-label">TIME LIMIT (${diff.toUpperCase()})</div>
          <div class="briefing-stat-val">${minStr}</div>
        </div>
        <div class="briefing-stat">
          <div class="briefing-stat-label">BEST RECORD</div>
          <div class="briefing-stat-val">${rec ? `RANK ${rec.rank} / ${rec.score} PTS` : 'NO RECORD'}</div>
        </div>
      </div>
    `;

    const proceedBtn = document.getElementById('btn-stage-proceed');
    proceedBtn.disabled = !selected.playable;
    proceedBtn.style.opacity = selected.playable ? '1' : '0.45';
    proceedBtn.querySelector('.btn-jp').textContent = selected.playable
      ? '出撃準備へ'
      : 'Phase 4で実装予定（Mission 01を選択してください）';
  }

  _renderSortiePrepUI() {
    const mission = getMissionById(this.storage.loadout.missionId);
    document.getElementById('sortie-mission-code').textContent = `${mission.code} // ${mission.name}`;

    this._renderAircraftList();
    this._renderSelectedAircraftPreview();
    this._populateSpwSelects();
    this._renderCustomizeSliders();
  }

  _renderAircraftList() {
    const listEl = document.getElementById('aircraft-list');
    listEl.innerHTML = '';

    const filtered = AIRCRAFT_LIST.filter(
      (a) => this.aircraftFilter === 'ALL' || a.role === this.aircraftFilter
    );

    for (const ac of filtered) {
      const item = document.createElement('div');
      item.className = 'aircraft-item';
      if (this.storage.loadout.aircraftId === ac.id) item.classList.add('selected');
      item.innerHTML = `
        <span>${ac.name}</span>
        <span class="aircraft-tier">${ac.tier}</span>
      `;
      item.addEventListener('click', () => {
        this.sound.playUiClick(false);
        this.storage.loadout.aircraftId = ac.id;
        this.storage.save();
        this._renderAircraftList();
        this._renderSelectedAircraftPreview();
      });
      listEl.appendChild(item);
    }
  }

  _renderSelectedAircraftPreview() {
    const ac = getAircraftById(this.storage.loadout.aircraftId);
    const tune = this.storage.loadout.customization;
    this.sceneMgr.setHangarAircraft(ac);

    document.getElementById('hangar-aircraft-name').textContent = ac.name;
    document.getElementById('hangar-aircraft-role').textContent = `${ac.role} // ${ac.tier}`;

    const stats = [
      { label: 'SPEED', pct: Math.min(100, ((ac.maxSpeed * tune.speed) / 460) * 100), val: Math.round(ac.maxSpeed * tune.speed * 2.2) + ' KT' },
      { label: 'MOBILITY', pct: Math.min(100, ((ac.pitchRate * tune.mobility) / 2.9) * 100), val: (ac.pitchRate * tune.mobility).toFixed(2) },
      { label: 'ARMOR', pct: Math.min(100, ((ac.hp * tune.durability) / 260) * 100), val: Math.round(ac.hp * tune.durability) + ' HP' },
      { label: 'MSL PERF', pct: Math.min(100, ((ac.perfRating * tune.missileHoming) / 1.8) * 100), val: `x${(ac.perfRating * tune.missileHoming).toFixed(2)}` },
    ];

    const statsEl = document.getElementById('hangar-stats');
    statsEl.innerHTML = stats
      .map(
        (s) => `
        <div class="stat-bar-row">
          <div class="stat-bar-head"><span>${s.label}</span><span>${s.val}</span></div>
          <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${s.pct}%"></div></div>
        </div>
      `
      )
      .join('');
  }

  _populateSpwSelects() {
    const s1 = document.getElementById('select-spw-1');
    const s2 = document.getElementById('select-spw-2');

    const optionsHtml = SPW_LIST.map(
      (w) => `<option value="${w.id}">[${w.category}] ${w.name} (弾数:${w.ammo})</option>`
    ).join('');
    s1.innerHTML = optionsHtml;
    s2.innerHTML = optionsHtml;

    s1.value = this.storage.loadout.spw1;
    s2.value = this.storage.loadout.spw2;
    this._updateSpwDescriptions();
  }

  _updateSpwDescriptions() {
    const w1 = getSpwById(this.storage.loadout.spw1);
    const w2 = getSpwById(this.storage.loadout.spw2);
    document.getElementById('desc-spw-1').textContent = w1.desc;
    document.getElementById('desc-spw-2').textContent = w2.desc;
  }

  _renderCustomizeSliders() {
    const container = document.getElementById('customize-sliders');
    container.innerHTML = '';
    const tune = this.storage.loadout.customization;

    for (const sl of CUSTOMIZE_SLIDERS) {
      const row = document.createElement('div');
      row.className = 'tune-row';
      const val = tune[sl.key] ?? 1.0;

      row.innerHTML = `
        <label>
          <span>${sl.label}</span>
          <span class="val-badge">x${val.toFixed(2)}</span>
        </label>
        <input type="range" min="0.5" max="2.0" step="0.05" value="${val}" />
      `;
      const input = row.querySelector('input');
      const badge = row.querySelector('.val-badge');
      input.addEventListener('input', () => {
        tune[sl.key] = Number(input.value);
        badge.textContent = `x${tune[sl.key].toFixed(2)}`;
        this.storage.save();
        this._renderSelectedAircraftPreview();
      });

      container.appendChild(row);
    }
  }

  launchMission() {
    const mission = getMissionById(this.storage.loadout.missionId);
    if (!mission.playable) {
      this.storage.loadout.missionId = 'm01';
      this.storage.save();
    }
    this.showScreen('game');
    this.engine.startMission(this.storage.loadout);
    this.input.requestPointerLock();
  }

  openPause() {
    this.engine.setPaused(true);
    this.showScreen('pause');
  }

  resumeGame() {
    this.showScreen('game');
    this.engine.setPaused(false);
    this.input.requestPointerLock();
  }

  showResult(res) {
    if (res.victory) {
      this.storage.recordMissionResult(res.mission.id, {
        score: res.totalScore,
        rank: res.rank,
        difficulty: res.difficulty,
        timeSec: Math.round(res.timeElapsed),
      });
    }

    document.getElementById('result-status-code').textContent = res.victory
      ? `${res.mission.code} // CLEAR`
      : `${res.mission.code} // FAILED`;
    const heading = document.getElementById('result-heading');
    heading.textContent = res.victory ? 'MISSION ACCOMPLISHED' : 'MISSION FAILED';
    heading.style.color = res.victory ? '#38f29c' : '#ff4444';

    const rankEl = document.getElementById('result-rank');
    rankEl.textContent = res.rank;
    rankEl.style.color = res.victory ? '#38f29c' : '#ff4444';

    document.getElementById('result-difficulty').textContent =
      `${res.difficulty.toUpperCase()} (SCORE x${res.scoreBonus.toFixed(2)})`;

    const mins = Math.floor(res.timeElapsed / 60);
    const secs = Math.floor(res.timeElapsed % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    document.getElementById('result-stats').innerHTML = `
      <div class="result-row"><span>撃破ターゲット (TGT)</span><strong>${res.tgtDestroyed} / ${res.tgtTotal}</strong></div>
      <div class="result-row"><span>総撃破数 (TOTAL KILLS)</span><strong>${res.kills}</strong></div>
      <div class="result-row"><span>戦闘スコア</span><strong>${res.combatScore} PTS</strong></div>
      <div class="result-row"><span>タイムボーナス</span><strong>${res.timeBonus} PTS</strong></div>
      <div class="result-row"><span>総合スコア</span><strong>${res.totalScore} PTS</strong></div>
      <div class="result-row"><span>クリア所要時間</span><strong>${timeStr}</strong></div>
    `;

    this.showScreen('result');
  }
}
