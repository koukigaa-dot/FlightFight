/**
 * Standard Missile (MSL) baseline & full Special Weapon (SPW) catalog.
 * Note: Missile-type SPW parameters are defined relative to MSL (which scales with aircraft perfRating).
 */
export const BASE_MSL = {
  id: 'MSL',
  name: 'MSL (通常ミサイル)',
  category: 'STANDARD',
  domain: 'ALL',
  damage: 55,
  speed: 520,
  range: 2400,
  turnRate: 2.4,
  reloadTime: 2.6,
  slots: 2,
  lockCount: 1,
  rescueCooldown: 10.0,
  rescueAmount: 2,
};

export const SPW_LIST = [
  // === AIR-TO-AIR ===
  {
    id: 'SAAM', name: 'SAAM', category: 'A2A', domain: 'AIR', ammo: 20, slots: 2, lockCount: 1,
    relDamage: 1.35, relSpeed: 1.25, relRange: 2.1, relTurn: 1.6, relReload: 1.3,
    desc: 'セミアクティブ誘導。HUD円内に目標を捉え続けることで高精度・長射程追尾。',
  },
  {
    id: 'QAAM', name: 'QAAM', category: 'A2A', domain: 'AIR', ammo: 18, slots: 2, lockCount: 1,
    relDamage: 1.2, relSpeed: 1.15, relRange: 1.4, relTurn: 2.1, relReload: 1.5,
    desc: '高機動・高航続距離。一度回避されても1回だけ再追尾する。',
  },
  {
    id: 'HVAA', name: 'HVAA', category: 'A2A', domain: 'AIR', ammo: 22, slots: 2, lockCount: 1,
    relDamage: 1.15, relSpeed: 1.95, relRange: 1.8, relTurn: 1.15, relReload: 1.25,
    desc: '超音速対空ミサイル。圧倒的な弾速で回避の猶予を与えない。',
  },
  {
    id: 'LAAM', name: 'LAAM', category: 'A2A', domain: 'AIR', ammo: 20, slots: 2, lockCount: 1,
    relDamage: 1.25, relSpeed: 1.1, relRange: 3.1, relTurn: 1.1, relReload: 1.4,
    desc: '長射程対空ミサイル。飛翔中に加速し続け、着弾直前の回避が困難。',
  },
  {
    id: 'HPAA', name: 'HPAA', category: 'A2A', domain: 'AIR', ammo: 18, slots: 2, lockCount: 1,
    relDamage: 2.3, relSpeed: 0.78, relRange: 0.95, relTurn: 0.72, relReload: 1.4,
    desc: '高威力ミサイル。速度・誘導は控えめだが大型機・低速機に絶大な威力。',
  },
  {
    id: 'XAAM', name: 'XAAM', category: 'A2A', domain: 'AIR', ammo: 14, slots: 2, lockCount: 1,
    relDamage: 1.35, relSpeed: 1.75, relRange: 2.8, relTurn: 1.35, relReload: 1.7,
    desc: 'HVAAとLAAMの利点を併せ持つステルスミサイル。直前まで敵に探知されない。',
  },
  {
    id: '4AAM', name: '4AAM', category: 'A2A', domain: 'AIR', ammo: 44, slots: 4, lockCount: 4,
    relDamage: 1.0, relSpeed: 1.1, relRange: 1.45, relTurn: 1.15, relReload: 1.35,
    desc: '最大4機同時ロックオン可能な中距離マルチロック対空ミサイル。',
  },
  {
    id: '6AAM', name: '6AAM', category: 'A2A', domain: 'AIR', ammo: 54, slots: 6, lockCount: 6,
    relDamage: 1.0, relSpeed: 1.12, relRange: 1.75, relTurn: 0.95, relReload: 1.5,
    desc: '最大6機同時ロックオン可能。4AAMより長射程だが誘導性能はやや低下。',
  },
  {
    id: '8AAM', name: '8AAM', category: 'A2A', domain: 'AIR', ammo: 64, slots: 8, lockCount: 8,
    relDamage: 1.0, relSpeed: 1.15, relRange: 2.05, relTurn: 0.80, relReload: 1.7,
    desc: '最大8機同時ロックオン可能。広域制圧向けだが誘導はさらに緩やか。',
  },

  // === AIR-TO-GROUND / ANTI-SHIP ===
  {
    id: 'LASM', name: 'LASM', category: 'A2G', domain: 'GROUND', ammo: 18, slots: 2, lockCount: 1,
    relDamage: 2.4, relSpeed: 1.25, relRange: 2.6, relTurn: 1.2, relReload: 1.5,
    desc: '長射程対地・対艦ミサイル。対地トップアタック／対艦シースキミング自動切替。CIWSに強い。',
  },
  {
    id: '4AGM', name: '4AGM', category: 'A2G', domain: 'GROUND', ammo: 44, slots: 4, lockCount: 4,
    relDamage: 1.1, relSpeed: 1.05, relRange: 1.55, relTurn: 1.2, relReload: 1.35,
    desc: '最大4目標同時ロックオン可能な対地・対艦ミサイル。',
  },
  {
    id: '8AGM', name: '8AGM', category: 'A2G', domain: 'GROUND', ammo: 64, slots: 8, lockCount: 8,
    relDamage: 1.1, relSpeed: 1.08, relRange: 2.05, relTurn: 1.1, relReload: 1.65,
    desc: '最大8目標同時ロックオン可能な長射程対地・対艦ミサイル。',
  },
  {
    id: 'SOD', name: 'SOD', category: 'A2G', domain: 'GROUND', ammo: 16, slots: 2, lockCount: 1,
    relDamage: 1.8, relSpeed: 0.9, relRange: 2.2, relTurn: 0.9, relReload: 1.6,
    desc: '目標上空を通過しつつ小型爆弾を直線状に散布するディスペンサー。',
  },
  {
    id: 'UGB', name: 'UGB', category: 'A2G', domain: 'BOMB', ammo: 32, slots: 2, lockCount: 0,
    relDamage: 2.1, relSpeed: 0.0, relRange: 0.0, relTurn: 0.0, relReload: 1.1,
    desc: '広範囲に大ダメージを与える無誘導爆弾。',
  },
  {
    id: 'GPB', name: 'GPB', category: 'A2G', domain: 'GROUND', ammo: 24, slots: 2, lockCount: 1,
    relDamage: 2.2, relSpeed: 0.75, relRange: 1.6, relTurn: 1.0, relReload: 1.25,
    desc: 'ロックオン目標へ精密落下する誘導爆弾。UGBより爆風範囲はやや狭い。',
  },
  {
    id: '6UGB', name: '6UGB', category: 'A2G', domain: 'BOMB', ammo: 48, slots: 6, lockCount: 0,
    relDamage: 2.1, relSpeed: 0.0, relRange: 0.0, relTurn: 0.0, relReload: 1.7,
    desc: '最大6発のUGBを同時投下できる絨毯爆撃向け兵装。',
  },
  {
    id: 'SFFS', name: 'SFFS', category: 'A2G', domain: 'BOMB', ammo: 24, slots: 2, lockCount: 0,
    relDamage: 1.6, relSpeed: 0.0, relRange: 0.0, relTurn: 0.0, relReload: 1.4,
    desc: '投下後に分裂拡散。高高度で広範囲制圧、低高度でピンポイント高火力。',
  },
  {
    id: 'RKT', name: 'RKT', category: 'A2G', domain: 'NONE', ammo: 120, slots: 10, lockCount: 0,
    relDamage: 1.0, relSpeed: 1.5, relRange: 1.3, relTurn: 0.0, relReload: 0.45,
    desc: '最大10発プリロード可能なロケットランチャー。直撃で通常ミサイル級威力。',
  },

  // === OTHER / SPECIAL ===
  {
    id: 'RLG', name: 'RLG (レールガン)', category: 'OTHER', domain: 'NONE', ammo: 18, slots: 1, lockCount: 0,
    relDamage: 2.4, relSpeed: 5.2, relRange: 3.0, relTurn: 0.0, relReload: 2.2,
    desc: '超高速レールガン。LAAM級の射程を約1秒で到達しLASM級の大威力。',
  },
  {
    id: 'ECM', name: 'ECM (電子妨害)', category: 'OTHER', domain: 'SELF', ammo: 8, slots: 1, lockCount: 0,
    relDamage: 0, relSpeed: 0, relRange: 1.0, relTurn: 0, relReload: 4.0,
    desc: 'ジャミング領域を展開。範囲内の敵ロックオンとミサイル誘導を妨害。',
  },
  {
    id: 'ESM', name: 'ESM (電子支援)', category: 'OTHER', domain: 'SELF', ammo: 8, slots: 1, lockCount: 0,
    relDamage: 0, relSpeed: 0, relRange: 1.0, relTurn: 0, relReload: 4.0,
    desc: '電子支援領域を展開。味方のロック速度・射程・誘導を強化し、敵ECMを相殺。',
  },
  {
    id: 'MGP', name: 'MGP (機関砲ポッド)', category: 'OTHER', domain: 'GUN', ammo: 1400, slots: 1, lockCount: 0,
    relDamage: 0.25, relSpeed: 2.2, relRange: 0.7, relTurn: 0, relReload: 0.06,
    desc: '追加機関砲2門。選択中に左クリック発射で通常機関砲と同時斉射可能。',
  },
  {
    id: '50MM', name: '50MM (50mm機関砲)', category: 'OTHER', domain: 'GUN', ammo: 320, slots: 1, lockCount: 0,
    relDamage: 0.9, relSpeed: 1.4, relRange: 0.85, relTurn: 0, relReload: 0.22,
    desc: '大口径50mm機関砲2門。低レート・低弾速だが一撃が極めて重い。',
  },
];

export function getSpwById(id) {
  return SPW_LIST.find((w) => w.id === id) || SPW_LIST[0];
}
