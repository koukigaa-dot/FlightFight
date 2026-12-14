import {
  DEFAULT_SETTINGS,
  DEFAULT_KEYBINDS,
  DEFAULT_CUSTOMIZATION,
} from '../config/defaults.js';

const STORAGE_KEY = 'flight_fight_save_v1';

const DEFAULT_SAVE = {
  settings: structuredClone(DEFAULT_SETTINGS),
  loadout: {
    missionId: 'm01',
    aircraftId: 'f15c',
    spw1: 'QAAM',
    spw2: 'LASM',
    customization: { ...DEFAULT_CUSTOMIZATION },
  },
  records: {},
};

class StorageManager {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_SAVE);
      const parsed = JSON.parse(raw);
      return {
        settings: {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings || {}),
          keybinds: {
            ...DEFAULT_KEYBINDS,
            ...(parsed.settings?.keybinds || {}),
          },
        },
        loadout: {
          ...DEFAULT_SAVE.loadout,
          ...(parsed.loadout || {}),
          customization: {
            ...DEFAULT_CUSTOMIZATION,
            ...(parsed.loadout?.customization || {}),
          },
        },
        records: parsed.records || {},
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota / privacy mode errors
    }
  }

  get settings() {
    return this.data.settings;
  }

  get loadout() {
    return this.data.loadout;
  }

  get records() {
    return this.data.records;
  }

  resetSettings() {
    this.data.settings = structuredClone(DEFAULT_SETTINGS);
    this.save();
  }

  resetCustomization() {
    this.data.loadout.customization = { ...DEFAULT_CUSTOMIZATION };
    this.save();
  }

  recordMissionResult(missionId, { score, rank, difficulty, timeSec }) {
    const prev = this.data.records[missionId];
    const rankOrder = { S: 5, A: 4, B: 3, C: 2, D: 1 };
    const isBetter =
      !prev ||
      score > prev.score ||
      (rankOrder[rank] || 0) > (rankOrder[prev.rank] || 0);
    if (isBetter) {
      this.data.records[missionId] = {
        score,
        rank,
        difficulty,
        timeSec,
        clearedAt: Date.now(),
      };
      this.save();
    }
  }
}

export const storage = new StorageManager();
