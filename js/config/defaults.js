export const DIFFICULTIES = {
  Easy: {
    label: 'EASY',
    enemyDamage: 0.6,
    enemyDefense: 0.5,
    annihilationQuota: 0.6,
    allyDefense: 1.5,
    targetTimeLimit: 1.2,
    scoreBonus: 1.0,
    description: '敵攻撃力 x0.6 / 敵防御力 x0.5 / 殲滅ノルマ x0.6 / 味方防御 x1.5 / 制限時間 x1.2',
  },
  Normal: {
    label: 'NORMAL',
    enemyDamage: 1.0,
    enemyDefense: 1.0,
    annihilationQuota: 1.0,
    allyDefense: 1.0,
    targetTimeLimit: 1.0,
    scoreBonus: 1.0,
    description: '標準バランス（全倍率 x1.0）',
  },
  Hard: {
    label: 'HARD',
    enemyDamage: 1.5,
    enemyDefense: 1.0,
    annihilationQuota: 1.5,
    allyDefense: 0.8,
    targetTimeLimit: 0.8,
    scoreBonus: 1.25,
    description: '敵攻撃力 x1.5 / 殲滅ノルマ x1.5 / 味方防御 x0.8 / 制限時間 x0.8 / スコア x1.25',
  },
  Ace: {
    label: 'ACE',
    enemyDamage: 2.0,
    enemyDefense: 1.0,
    annihilationQuota: 2.0,
    allyDefense: 0.8,
    targetTimeLimit: 0.7,
    scoreBonus: 1.5,
    description: '敵攻撃力 x2.0 / 殲滅ノルマ x2.0 / 味方防御 x0.8 / 制限時間 x0.7 / スコア x1.5',
  },
};

export const QUALITY_PRESETS = {
  Low: { pixelRatio: 0.75, shadows: false, cloudCount: 16, drawDistance: 9000, particleScale: 0.5 },
  Medium: { pixelRatio: 1.0, shadows: false, cloudCount: 36, drawDistance: 13000, particleScale: 0.85 },
  High: { pixelRatio: 1.5, shadows: true, cloudCount: 64, drawDistance: 18000, particleScale: 1.2 },
};

export const DEFAULT_KEYBINDS = {
  yawRight: 'KeyD',
  yawLeft: 'KeyA',
  accelerate: 'KeyW',
  decelerate: 'KeyS',
  fireMissile: 'Mouse0',
  fireGun: 'Mouse2',
  cycleWeapon: 'Wheel',
  flare: 'Space',
  targetAction: 'ShiftLeft',
  radarToggle: 'KeyE',
  cameraToggle: 'KeyC',
  pause: 'Escape',
};

export const KEYBIND_LABELS = {
  accelerate: '加速 (W)',
  decelerate: '減速 (S)',
  yawLeft: '左ヨー / オートパイロット(同時押し)',
  yawRight: '右ヨー / オートパイロット(同時押し)',
  fireMissile: 'ミサイル / 特殊兵装発射',
  fireGun: '機関砲発射',
  cycleWeapon: '兵装切り替え',
  flare: 'チャフ・フレア',
  targetAction: 'ターゲット切替(短押) / 注視(長押)',
  radarToggle: 'レーダーマップ切り替え',
  cameraToggle: '視点切り替え',
  pause: 'ポーズメニュー',
};

export const DEFAULT_SETTINGS = {
  difficulty: 'Normal',
  volumeMaster: 70,
  volumeBgm: 45,
  volumeSe: 80,
  quality: 'Medium',
  mouseSensitivity: 1.0,
  keybinds: { ...DEFAULT_KEYBINDS },
};

export const DEFAULT_CUSTOMIZATION = {
  mobility: 1.0,
  speed: 1.0,
  durability: 1.0,
  missileHoming: 1.0,
  missileReload: 1.0,
  weaponPower: 1.0,
};

export const CUSTOMIZE_SLIDERS = [
  { key: 'mobility', label: '機動力 (ピッチ/ロール/ヨー)' },
  { key: 'speed', label: '最高速度・加速性能' },
  { key: 'durability', label: '耐久力 (装甲/HP)' },
  { key: 'missileHoming', label: 'ミサイル誘導・射程' },
  { key: 'missileReload', label: 'リロード速度' },
  { key: 'weaponPower', label: '兵装威力 (ミサイル/機関砲)' },
];

export function formatCodeLabel(code) {
  if (!code) return '---';
  if (code === 'Mouse0') return 'L-CLICK';
  if (code === 'Mouse1') return 'M-CLICK';
  if (code === 'Mouse2') return 'R-CLICK';
  if (code === 'Wheel') return 'M-WHEEL';
  if (code === 'Space') return 'SPACE';
  if (code === 'Escape') return 'ESC';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'SHIFT';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code.toUpperCase();
}
