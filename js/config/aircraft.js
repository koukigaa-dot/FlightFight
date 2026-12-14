/**
 * Full roster of 24 playable aircraft defined in the spec.
 * perfRating (0.75 - 1.35) scales standard missile (MSL) speed, homing, reload, and range.
 * shape profile controls procedural PS2-style 3D model geometry in js/render/models.js.
 */
export const AIRCRAFT_LIST = [
  // === FIGHTERS (20) ===
  {
    id: 'f4', name: 'F-4 Phantom II', role: 'FIGHTER', tier: 'GEN-3',
    perfRating: 0.80, maxSpeed: 290, cruiseSpeed: 165, stallSpeed: 72,
    accel: 62, pitchRate: 1.45, rollRate: 2.35, yawRate: 0.62, hp: 115,
    mslAmmo: 64, gunAmmo: 800, flares: 4,
    shape: { wing: 'swept', tail: 'single', twinEngine: true, canards: false, color: 0x7b8794, accent: 0x3b4856 },
  },
  {
    id: 'f14d', name: 'F-14D Super Tomcat', role: 'FIGHTER', tier: 'GEN-4',
    perfRating: 0.98, maxSpeed: 335, cruiseSpeed: 180, stallSpeed: 68,
    accel: 72, pitchRate: 1.65, rollRate: 2.55, yawRate: 0.68, hp: 120,
    mslAmmo: 80, gunAmmo: 900, flares: 4,
    shape: { wing: 'swing', tail: 'twin', twinEngine: true, canards: false, color: 0x9aa7b4, accent: 0x1d2938 },
  },
  {
    id: 'f15c', name: 'F-15C Eagle', role: 'FIGHTER', tier: 'GEN-4',
    perfRating: 1.02, maxSpeed: 345, cruiseSpeed: 185, stallSpeed: 70,
    accel: 78, pitchRate: 1.75, rollRate: 2.75, yawRate: 0.72, hp: 115,
    mslAmmo: 84, gunAmmo: 950, flares: 4,
    shape: { wing: 'deltaCropped', tail: 'twin', twinEngine: true, canards: false, color: 0x8fa1b3, accent: 0x4b5c6e },
  },
  {
    id: 'f15ex', name: 'F-15EX Eagle II', role: 'FIGHTER', tier: 'GEN-4.5+',
    perfRating: 1.15, maxSpeed: 360, cruiseSpeed: 192, stallSpeed: 68,
    accel: 85, pitchRate: 1.88, rollRate: 2.90, yawRate: 0.78, hp: 130,
    mslAmmo: 100, gunAmmo: 1000, flares: 5,
    shape: { wing: 'deltaCropped', tail: 'twin', twinEngine: true, canards: false, color: 0x6f8194, accent: 0x263544 },
  },
  {
    id: 'f16v', name: 'F-16V Fighting Falcon', role: 'FIGHTER', tier: 'GEN-4.5',
    perfRating: 0.95, maxSpeed: 320, cruiseSpeed: 175, stallSpeed: 66,
    accel: 76, pitchRate: 1.85, rollRate: 3.10, yawRate: 0.75, hp: 95,
    mslAmmo: 76, gunAmmo: 900, flares: 4,
    shape: { wing: 'swept', tail: 'single', twinEngine: false, canards: false, color: 0x8998a8, accent: 0x3b4d60 },
  },
  {
    id: 'fa18f', name: 'F/A-18F Super Hornet', role: 'FIGHTER', tier: 'GEN-4.5',
    perfRating: 1.00, maxSpeed: 318, cruiseSpeed: 175, stallSpeed: 62,
    accel: 74, pitchRate: 1.82, rollRate: 2.85, yawRate: 0.76, hp: 115,
    mslAmmo: 88, gunAmmo: 950, flares: 4,
    shape: { wing: 'straightSwept', tail: 'twinCant', twinEngine: true, canards: false, color: 0x8c9aa6, accent: 0x374754 },
  },
  {
    id: 'f22a', name: 'F-22A Raptor', role: 'FIGHTER', tier: 'GEN-5',
    perfRating: 1.30, maxSpeed: 375, cruiseSpeed: 205, stallSpeed: 62,
    accel: 94, pitchRate: 2.15, rollRate: 3.25, yawRate: 0.92, hp: 125,
    mslAmmo: 104, gunAmmo: 1000, flares: 5,
    shape: { wing: 'stealthDiamond', tail: 'twinCant', twinEngine: true, canards: false, color: 0x677582, accent: 0x384552 },
  },
  {
    id: 'f35a', name: 'F-35A Lightning II', role: 'FIGHTER', tier: 'GEN-5',
    perfRating: 1.20, maxSpeed: 335, cruiseSpeed: 185, stallSpeed: 64,
    accel: 82, pitchRate: 1.90, rollRate: 2.95, yawRate: 0.80, hp: 120,
    mslAmmo: 96, gunAmmo: 900, flares: 5,
    shape: { wing: 'stealthDiamond', tail: 'twinCant', twinEngine: false, canards: false, color: 0x5c6875, accent: 0x2f3b47 },
  },
  {
    id: 'mig21', name: 'MiG-21 Fishbed', role: 'FIGHTER', tier: 'GEN-3',
    perfRating: 0.76, maxSpeed: 310, cruiseSpeed: 170, stallSpeed: 76,
    accel: 68, pitchRate: 1.55, rollRate: 2.80, yawRate: 0.62, hp: 85,
    mslAmmo: 56, gunAmmo: 750, flares: 3,
    shape: { wing: 'delta', tail: 'single', twinEngine: false, canards: false, color: 0xaab5be, accent: 0x8a3a32 },
  },
  {
    id: 'mig29', name: 'MiG-29 Fulcrum', role: 'FIGHTER', tier: 'GEN-4',
    perfRating: 0.96, maxSpeed: 330, cruiseSpeed: 180, stallSpeed: 65,
    accel: 78, pitchRate: 1.88, rollRate: 2.95, yawRate: 0.78, hp: 100,
    mslAmmo: 76, gunAmmo: 850, flares: 4,
    shape: { wing: 'swept', tail: 'twin', twinEngine: true, canards: false, color: 0x7d8f98, accent: 0x455a64 },
  },
  {
    id: 'mig31', name: 'MiG-31 Foxhound', role: 'FIGHTER', tier: 'GEN-4+',
    perfRating: 1.08, maxSpeed: 410, cruiseSpeed: 225, stallSpeed: 84,
    accel: 96, pitchRate: 1.38, rollRate: 2.20, yawRate: 0.58, hp: 135,
    mslAmmo: 88, gunAmmo: 800, flares: 4,
    shape: { wing: 'swept', tail: 'twinCant', twinEngine: true, canards: false, color: 0x7a858f, accent: 0x2a333c },
  },
  {
    id: 'su27', name: 'Su-27 Flanker', role: 'FIGHTER', tier: 'GEN-4',
    perfRating: 1.04, maxSpeed: 345, cruiseSpeed: 185, stallSpeed: 64,
    accel: 80, pitchRate: 1.92, rollRate: 2.90, yawRate: 0.80, hp: 110,
    mslAmmo: 84, gunAmmo: 900, flares: 4,
    shape: { wing: 'flanker', tail: 'twin', twinEngine: true, canards: false, color: 0x6f98b8, accent: 0x3b6380 },
  },
  {
    id: 'su30', name: 'Su-30 Flanker-C', role: 'FIGHTER', tier: 'GEN-4.5',
    perfRating: 1.12, maxSpeed: 348, cruiseSpeed: 188, stallSpeed: 62,
    accel: 83, pitchRate: 2.02, rollRate: 3.00, yawRate: 0.85, hp: 118,
    mslAmmo: 92, gunAmmo: 950, flares: 5,
    shape: { wing: 'flanker', tail: 'twin', twinEngine: true, canards: true, color: 0x5c7f9c, accent: 0x2f4d66 },
  },
  {
    id: 'su33', name: 'Su-33 Flanker-D', role: 'FIGHTER', tier: 'GEN-4.5',
    perfRating: 1.08, maxSpeed: 338, cruiseSpeed: 182, stallSpeed: 60,
    accel: 79, pitchRate: 1.98, rollRate: 2.95, yawRate: 0.82, hp: 118,
    mslAmmo: 92, gunAmmo: 900, flares: 4,
    shape: { wing: 'flanker', tail: 'twin', twinEngine: true, canards: true, color: 0x5684ab, accent: 0x274c6b },
  },
  {
    id: 'su35', name: 'Su-35 Flanker-M', role: 'FIGHTER', tier: 'GEN-4.5+',
    perfRating: 1.22, maxSpeed: 365, cruiseSpeed: 196, stallSpeed: 60,
    accel: 89, pitchRate: 2.12, rollRate: 3.15, yawRate: 0.90, hp: 120,
    mslAmmo: 98, gunAmmo: 950, flares: 5,
    shape: { wing: 'flanker', tail: 'twin', twinEngine: true, canards: false, color: 0x4f687a, accent: 0x233440 },
  },
  {
    id: 'su37', name: 'Su-37 Terminator', role: 'FIGHTER', tier: 'GEN-4.5+',
    perfRating: 1.24, maxSpeed: 362, cruiseSpeed: 195, stallSpeed: 58,
    accel: 90, pitchRate: 2.22, rollRate: 3.25, yawRate: 0.94, hp: 115,
    mslAmmo: 96, gunAmmo: 950, flares: 5,
    shape: { wing: 'flanker', tail: 'twin', twinEngine: true, canards: true, color: 0xb89660, accent: 0x5a4628 },
  },
  {
    id: 'su47', name: 'Su-47 Berkut', role: 'FIGHTER', tier: 'EXP',
    perfRating: 1.26, maxSpeed: 358, cruiseSpeed: 194, stallSpeed: 55,
    accel: 90, pitchRate: 2.28, rollRate: 3.30, yawRate: 0.96, hp: 112,
    mslAmmo: 96, gunAmmo: 950, flares: 5,
    shape: { wing: 'forwardSwept', tail: 'twinCant', twinEngine: true, canards: true, color: 0x2c333c, accent: 0x8f2c2c },
  },
  {
    id: 'su57', name: 'Su-57 Felon', role: 'FIGHTER', tier: 'GEN-5',
    perfRating: 1.32, maxSpeed: 378, cruiseSpeed: 205, stallSpeed: 58,
    accel: 95, pitchRate: 2.20, rollRate: 3.28, yawRate: 0.95, hp: 122,
    mslAmmo: 104, gunAmmo: 1000, flares: 5,
    shape: { wing: 'stealthDiamond', tail: 'twinCant', twinEngine: true, canards: false, color: 0x768fa3, accent: 0x354d61 },
  },
  {
    id: 'typhoon', name: 'Typhoon', role: 'FIGHTER', tier: 'GEN-4.5',
    perfRating: 1.14, maxSpeed: 355, cruiseSpeed: 192, stallSpeed: 64,
    accel: 86, pitchRate: 2.04, rollRate: 3.15, yawRate: 0.84, hp: 110,
    mslAmmo: 90, gunAmmo: 900, flares: 4,
    shape: { wing: 'delta', tail: 'single', twinEngine: true, canards: true, color: 0x909ca6, accent: 0x4a5763 },
  },
  {
    id: 'gripen_e', name: 'Gripen-E', role: 'FIGHTER', tier: 'GEN-4.5',
    perfRating: 1.08, maxSpeed: 332, cruiseSpeed: 182, stallSpeed: 60,
    accel: 80, pitchRate: 2.00, rollRate: 3.20, yawRate: 0.82, hp: 102,
    mslAmmo: 84, gunAmmo: 900, flares: 5,
    shape: { wing: 'delta', tail: 'single', twinEngine: false, canards: true, color: 0x7e8c96, accent: 0x42525c },
  },

  // === ATTACKERS (3) ===
  {
    id: 'a10c', name: 'A-10C Thunderbolt II', role: 'ATTACKER', tier: 'CAS',
    perfRating: 0.88, maxSpeed: 240, cruiseSpeed: 145, stallSpeed: 48,
    accel: 54, pitchRate: 1.78, rollRate: 2.40, yawRate: 0.85, hp: 185,
    mslAmmo: 96, gunAmmo: 1600, flares: 6,
    shape: { wing: 'straight', tail: 'twinH', twinEngine: true, canards: false, color: 0x6f7a7f, accent: 0x3a4247 },
  },
  {
    id: 'f15e', name: 'F-15E Strike Eagle', role: 'ATTACKER', tier: 'STRIKE',
    perfRating: 1.12, maxSpeed: 350, cruiseSpeed: 188, stallSpeed: 68,
    accel: 82, pitchRate: 1.72, rollRate: 2.70, yawRate: 0.72, hp: 145,
    mslAmmo: 100, gunAmmo: 1000, flares: 5,
    shape: { wing: 'deltaCropped', tail: 'twin', twinEngine: true, canards: false, color: 0x555f68, accent: 0x2d353c },
  },
  {
    id: 'su34', name: 'Su-34 Fullback', role: 'ATTACKER', tier: 'STRIKE',
    perfRating: 1.10, maxSpeed: 332, cruiseSpeed: 182, stallSpeed: 65,
    accel: 76, pitchRate: 1.70, rollRate: 2.55, yawRate: 0.72, hp: 155,
    mslAmmo: 104, gunAmmo: 1000, flares: 5,
    shape: { wing: 'flanker', tail: 'twin', twinEngine: true, canards: true, color: 0x5687a6, accent: 0x2f546d },
  },

  // === BOMBER (1) ===
  {
    id: 'b2', name: 'B-2 Spirit', role: 'BOMBER', tier: 'STEALTH',
    perfRating: 1.15, maxSpeed: 275, cruiseSpeed: 165, stallSpeed: 54,
    accel: 58, pitchRate: 1.25, rollRate: 1.85, yawRate: 0.55, hp: 220,
    mslAmmo: 80, gunAmmo: 600, flares: 6,
    shape: { wing: 'flyingWing', tail: 'none', twinEngine: true, canards: false, color: 0x2f363d, accent: 0x191e23 },
  },
];

export function getAircraftById(id) {
  return AIRCRAFT_LIST.find((a) => a.id === id) || AIRCRAFT_LIST[2]; // Default F-15C
}
