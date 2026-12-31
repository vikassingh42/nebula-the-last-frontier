import type {
  Difficulty,
  EngineGlowId,
  HullFinishId,
  LevelDef,
  PowerDef,
  PowerId,
  SensitivityPreset,
  ShipUpgrades,
  TrailEffectId,
  WeaponColorId,
  WeaponDef,
  WeaponId,
  WingLightId,
} from '../types/game';

export const BACKDROP_CYAN = '/src/assets/images/nebula_frontier_cyan_1797873562674.jpg';
export const BACKDROP_PURPLE = '/src/assets/images/nebula_rift_purple_1797873562860.jpg';
export const BACKDROP_BOSS = '/src/assets/images/nebula_eclipse_boss_1797873562959.jpg';

export const SENSITIVITY_CONFIG: Record<
  SensitivityPreset,
  { label: string; smoothAlpha: number; deadZone: number; spanScale: number; description: string }
> = {
  LOW: {
    label: 'Low',
    smoothAlpha: 0.22,
    deadZone: 0.012,
    spanScale: 1.15,
    description: 'Extra smooth and steady.',
  },
  MEDIUM: {
    label: 'Medium',
    smoothAlpha: 0.36,
    deadZone: 0.008,
    spanScale: 1.0,
    description: 'Recommended default balance.',
  },
  HIGH: {
    label: 'High',
    smoothAlpha: 0.56,
    deadZone: 0.005,
    spanScale: 0.85,
    description: 'Instant arcade response.',
  },
};

export const DIFFICULTY_CONFIG: Record<
  Difficulty,
  {
    label: string;
    asteroidSpeed: number;
    enemyHp: number;
    enemyFireRate: number;
    enemySpawnRate: number;
    playerMaxHp: number;
    scoreMult: number;
  }
> = {
  EASY: {
    label: 'Easy',
    asteroidSpeed: 0.78,
    enemyHp: 0.75,
    enemyFireRate: 0.65,
    enemySpawnRate: 0.78,
    playerMaxHp: 130,
    scoreMult: 0.85,
  },
  NORMAL: {
    label: 'Normal',
    asteroidSpeed: 0.94,
    enemyHp: 0.95,
    enemyFireRate: 0.88,
    enemySpawnRate: 0.92,
    playerMaxHp: 105,
    scoreMult: 1.0,
  },
  HARD: {
    label: 'Hard',
    asteroidSpeed: 1.2,
    enemyHp: 1.28,
    enemyFireRate: 1.22,
    enemySpawnRate: 1.18,
    playerMaxHp: 85,
    scoreMult: 1.35,
  },
};

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  laser: {
    id: 'laser',
    name: 'Basic Laser',
    shortName: 'Laser',
    description: 'Continuous high-precision energy laser bolts.',
    unlockHint: 'Available from Level 1',
    damage: 16,
    cooldownMs: 160,
    color: '#38BDF8',
  },
  plasma: {
    id: 'plasma',
    name: 'Plasma Cannon',
    shortName: 'Plasma',
    description: 'Heavy purple plasma spheres built to crack cruiser armor.',
    unlockHint: 'Complete Level 2: First Contact',
    damage: 44,
    cooldownMs: 360,
    color: '#A855F7',
  },
  missiles: {
    id: 'missiles',
    name: 'Homing Missiles',
    shortName: 'Missiles',
    description: 'Smart seeker missiles that lock onto enemy fighters.',
    unlockHint: 'Complete Level 1 or use HUD launch button',
    damage: 65,
    cooldownMs: 380,
    color: '#F59E0B',
    usesAmmo: true,
  },
  shockwave: {
    id: 'shockwave',
    name: 'Sonic Shockwave',
    shortName: 'Shockwave',
    description: 'Circular energy pulse clearing enemy bullets and blasting ships.',
    unlockHint: 'Complete Level 3: War Zone',
    damage: 70,
    cooldownMs: 600,
    color: '#06B6D4',
    energyCost: 26,
  },
  nova: {
    id: 'nova',
    name: 'Nova Burst',
    shortName: 'Nova',
    description: 'Screen-wide stellar explosion dealing massive area damage.',
    unlockHint: 'Complete Level 4: Mothership Attack',
    damage: 240,
    cooldownMs: 900,
    color: '#F43F5E',
    energyCost: 60,
  },
};

export const WEAPON_ORDER: WeaponId[] = ['laser', 'plasma', 'missiles'];

export const POWERS: Record<PowerId, PowerDef> = {
  shield: {
    id: 'shield',
    name: 'Energy Shield',
    shortName: 'Shield',
    description: 'Protective force field absorbing incoming hits.',
    unlockHint: 'Complete Level 1: Asteroid Belt',
    cooldownSec: 5,
    durationSec: 4.5,
    energyCost: 14,
    hotkey: 'Q',
    color: '#38BDF8',
  },
  plasmaBarrage: {
    id: 'plasmaBarrage',
    name: 'Plasma Barrage',
    shortName: 'Barrage',
    description: 'Fires a purple-blue fan volley of heavy plasma orbs.',
    unlockHint: 'Complete Level 1: Asteroid Belt',
    cooldownSec: 5.5,
    energyCost: 22,
    hotkey: 'B',
    color: '#A855F7',
  },
  missiles: {
    id: 'missiles',
    name: 'Plasma Missile',
    shortName: 'Missile',
    description: 'Fires a salvo of homing plasma missiles at enemies.',
    unlockHint: 'Complete Level 1: Asteroid Belt',
    cooldownSec: 2.5,
    energyCost: 10,
    hotkey: '1',
    color: '#F59E0B',
  },
  shockwave: {
    id: 'shockwave',
    name: 'Sonic Shockwave',
    shortName: 'Shockwave',
    description: 'Expanding energy ring clearing enemy fire & damaging ships.',
    unlockHint: 'Complete Level 3: War Zone',
    cooldownSec: 9,
    energyCost: 26,
    hotkey: 'E',
    color: '#06B6D4',
  },
  overdrive: {
    id: 'overdrive',
    name: 'Overdrive',
    shortName: 'Overdrive',
    description: 'Temporary turbo fire-rate and glowing thruster surge.',
    unlockHint: 'Complete Level 2: First Contact',
    cooldownSec: 12,
    durationSec: 5.5,
    energyCost: 22,
    hotkey: 'C',
    color: '#818CF8',
  },
  nova: {
    id: 'nova',
    name: 'Nova Burst',
    shortName: 'Nova Burst',
    description: 'Ultimate cinematic energy detonation across the entire sector.',
    unlockHint: 'Complete Level 4: Mothership Attack',
    cooldownSec: 18,
    energyCost: 60,
    hotkey: 'X',
    color: '#F43F5E',
  },
};

export const POWER_ORDER: PowerId[] = [
  'shield',
  'plasmaBarrage',
  'shockwave',
  'nova',
  'missiles',
  'overdrive',
];

export const AUDIO_SLOT_LABELS: Record<
  'singleClap' | 'doubleClap' | 'singleSnap' | 'doubleSnap',
  { title: string; gesture: string }
> = {
  singleClap: { title: 'Single Clap', gesture: '1× Clap' },
  doubleClap: { title: 'Double Clap', gesture: '2× Clap' },
  singleSnap: { title: 'Single Snap', gesture: '1× Snap' },
  doubleSnap: { title: 'Double Snap', gesture: '2× Snap' },
};

export const UPGRADE_META: Array<{
  key: keyof ShipUpgrades;
  label: string;
  effectText: string;
  baseCost: number;
  stepCost: number;
}> = [
  {
    key: 'engine',
    label: 'Engine Performance',
    effectText: '+8% thruster speed & responsiveness per tier',
    baseCost: 30,
    stepCost: 35,
  },
  {
    key: 'armour',
    label: 'Armour Plating',
    effectText: '+16 max hull integrity per tier',
    baseCost: 35,
    stepCost: 35,
  },
  {
    key: 'shield',
    label: 'Shield Strength',
    effectText: '+22 max shield & +12% recharge per tier',
    baseCost: 35,
    stepCost: 40,
  },
  {
    key: 'weapon',
    label: 'Weapon Damage',
    effectText: '+16% primary & barrage damage per tier',
    baseCost: 40,
    stepCost: 40,
  },
  {
    key: 'ability',
    label: 'Ability Efficiency',
    effectText: '-10% energy cost & -10% cooldowns per tier',
    baseCost: 40,
    stepCost: 45,
  },
];

export function getUpgradeCost(key: keyof ShipUpgrades, currentTier: number): number {
  const meta = UPGRADE_META.find((u) => u.key === key);
  if (!meta) return 40;
  return meta.baseCost + currentTier * meta.stepCost;
}

export const ENGINE_GLOW_OPTIONS: Array<{ id: EngineGlowId; label: string; hex: string | null }> = [
  { id: 'default', label: 'Ship Default', hex: null },
  { id: 'cyan', label: 'Ion Cyan', hex: '#22D3EE' },
  { id: 'violet', label: 'Void Violet', hex: '#C084FC' },
  { id: 'crimson', label: 'Crimson Core', hex: '#FB7185' },
  { id: 'emerald', label: 'Emerald Arc', hex: '#34D399' },
  { id: 'gold', label: 'Solar Gold', hex: '#FBBF24' },
];

export const WEAPON_COLOR_OPTIONS: Array<{ id: WeaponColorId; label: string; hex: string | null }> = [
  { id: 'default', label: 'Ship Default', hex: null },
  { id: 'cyan', label: 'Cyan Beam', hex: '#38BDF8' },
  { id: 'purple', label: 'Plasma Violet', hex: '#A855F7' },
  { id: 'amber', label: 'Solar Amber', hex: '#F59E0B' },
  { id: 'crimson', label: 'Crimson Lance', hex: '#F43F5E' },
  { id: 'emerald', label: 'Hyper Emerald', hex: '#34D399' },
];

export const HULL_FINISH_OPTIONS: Array<{ id: HullFinishId; label: string; swatch: string }> = [
  { id: 'standard', label: 'Factory Finish', swatch: '#94A3B8' },
  { id: 'obsidian', label: 'Obsidian Chrome', swatch: '#1E293B' },
  { id: 'stealth', label: 'Carbon Stealth', swatch: '#090D16' },
  { id: 'titanium', label: 'Bright Titanium', swatch: '#E2E8F0' },
  { id: 'gold', label: 'Sovereign Gold', swatch: '#D97706' },
];

export const WING_LIGHT_OPTIONS: Array<{ id: WingLightId; label: string; hex: string | null }> = [
  { id: 'default', label: 'Default', hex: null },
  { id: 'cyan', label: 'Cyan Edge', hex: '#67E8F9' },
  { id: 'violet', label: 'Violet Pulse', hex: '#C084FC' },
  { id: 'gold', label: 'Solar Flare', hex: '#FDE047' },
  { id: 'off', label: 'Blackout', hex: '#000000' },
];

export const TRAIL_EFFECT_OPTIONS: Array<{ id: TrailEffectId; label: string }> = [
  { id: 'classic', label: 'Classic Exhaust' },
  { id: 'ion', label: 'Ion Sparks' },
  { id: 'plasma', label: 'Plasma Ribbon' },
  { id: 'starlight', label: 'Starlight Motes' },
  { id: 'solar', label: 'Solar Comet' },
];

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    name: 'Asteroid Belt',
    subtitle: 'Master left-palm movement and clear the incoming asteroid corridor.',
    difficultyLabel: 'Beginner',
    backdrop: BACKDROP_CYAN,
    accent: '#38BDF8',
    targetAsteroids: 12,
    targetEnemies: 0,
    enemyTypes: [],
    spawnInterval: 99,
    asteroidInterval: 1.25,
    coreReward: 35,
    unlockShipGen: 2,
    unlockWeapons: ['missiles'],
    unlockPowers: ['shield', 'plasmaBarrage', 'missiles'],
    rewardText: 'Aether MK-II · Shield · Barrage · Missiles',
  },
  {
    id: 2,
    name: 'First Contact',
    subtitle: 'Ravager Interceptors breach the perimeter alongside drifting rocks.',
    difficultyLabel: 'Easy–Medium',
    backdrop: BACKDROP_CYAN,
    accent: '#60A5FA',
    targetAsteroids: 10,
    targetEnemies: 8,
    enemyTypes: ['scout', 'interceptor'],
    spawnInterval: 2.5,
    asteroidInterval: 1.35,
    coreReward: 50,
    unlockShipGen: 3,
    unlockWeapons: ['plasma'],
    unlockPowers: ['overdrive'],
    rewardText: 'Phantom MK-III · Plasma Cannon · Overdrive',
  },
  {
    id: 3,
    name: 'War Zone',
    subtitle: 'Phantom Bombers and Annihilator Destroyers advance in formation.',
    difficultyLabel: 'Medium',
    backdrop: BACKDROP_PURPLE,
    accent: '#A855F7',
    targetAsteroids: 10,
    targetEnemies: 12,
    enemyTypes: ['interceptor', 'bomber', 'destroyer'],
    spawnInterval: 2.25,
    asteroidInterval: 1.35,
    coreReward: 70,
    unlockShipGen: 4,
    unlockWeapons: ['shockwave'],
    unlockPowers: ['shockwave'],
    rewardText: 'Titan MK-IV · Sonic Shockwave',
  },
  {
    id: 4,
    name: 'Mothership Attack',
    subtitle: 'Heavy destroyers and shielded Elite Guardians block the inner gate.',
    difficultyLabel: 'Medium–Hard',
    backdrop: BACKDROP_PURPLE,
    accent: '#C084FC',
    targetAsteroids: 10,
    targetEnemies: 14,
    enemyTypes: ['bomber', 'destroyer', 'guardian'],
    spawnInterval: 2.15,
    asteroidInterval: 1.3,
    coreReward: 90,
    unlockShipGen: 5,
    unlockWeapons: ['nova'],
    unlockPowers: ['nova'],
    rewardText: 'Nova MK-V · Nova Burst Ultimate',
  },
  {
    id: 5,
    name: 'The Final Frontier',
    subtitle: 'Confront the Void Titan dreadnought guarding the outer frontier gate.',
    difficultyLabel: 'Hard',
    backdrop: BACKDROP_BOSS,
    accent: '#F43F5E',
    targetAsteroids: 6,
    targetEnemies: 6,
    hasBoss: true,
    bossType: 'boss',
    bossName: 'VOID TITAN',
    enemyTypes: ['interceptor', 'destroyer'],
    spawnInterval: 2.4,
    asteroidInterval: 1.65,
    coreReward: 130,
    unlockShipGen: 6,
    unlockWeapons: ['nova'],
    unlockPowers: ['nova'],
    rewardText: 'Spectre MK-VI · Ghost Sector Unlocked',
  },
  {
    id: 6,
    name: 'Ghost Protocol',
    subtitle: 'Cloaking stealth raiders phase through radar inside dense asteroid drifts.',
    difficultyLabel: 'Hard',
    backdrop: BACKDROP_PURPLE,
    accent: '#818CF8',
    targetAsteroids: 12,
    targetEnemies: 14,
    hazard: 'stealth_mist',
    enemyTypes: ['interceptor', 'stealth', 'bomber'],
    spawnInterval: 2.0,
    asteroidInterval: 1.05,
    coreReward: 115,
    unlockShipGen: 7,
    unlockWeapons: [],
    unlockPowers: [],
    rewardText: 'Vanguard MK-VII Heavy Assault Fighter',
  },
  {
    id: 7,
    name: 'Iron Dominion',
    subtitle: 'Heavy armored destroyers and bomber squadrons march in relentless waves.',
    difficultyLabel: 'Very Hard',
    backdrop: BACKDROP_CYAN,
    accent: '#F59E0B',
    targetAsteroids: 10,
    targetEnemies: 16,
    enemyTypes: ['bomber', 'destroyer', 'stealth'],
    spawnInterval: 1.9,
    asteroidInterval: 1.2,
    coreReward: 135,
    unlockShipGen: 8,
    unlockWeapons: [],
    unlockPowers: [],
    rewardText: 'Celestial MK-VIII Energy-Wing Craft',
  },
  {
    id: 8,
    name: 'Celestial Rift',
    subtitle: 'Navigate pulsing ion anomalies while elite guardians hold the nebula core.',
    difficultyLabel: 'Elite',
    backdrop: BACKDROP_PURPLE,
    accent: '#22D3EE',
    targetAsteroids: 12,
    targetEnemies: 16,
    hazard: 'ion_anomalies',
    enemyTypes: ['stealth', 'destroyer', 'guardian'],
    spawnInterval: 1.85,
    asteroidInterval: 1.15,
    coreReward: 155,
    unlockShipGen: 9,
    unlockWeapons: [],
    unlockPowers: [],
    rewardText: 'Omega MK-IX Experimental Interceptor',
  },
  {
    id: 9,
    name: 'Omega Conflict',
    subtitle: 'Survive coordinated alien armadas with cloaked wings and shielded dreadnought escorts.',
    difficultyLabel: 'Master',
    backdrop: BACKDROP_BOSS,
    accent: '#E879F9',
    targetAsteroids: 12,
    targetEnemies: 20,
    hazard: 'ion_anomalies',
    enemyTypes: ['stealth', 'bomber', 'destroyer', 'guardian'],
    spawnInterval: 1.7,
    asteroidInterval: 1.1,
    coreReward: 185,
    unlockShipGen: 10,
    unlockWeapons: [],
    unlockPowers: [],
    rewardText: 'ECLIPSE MK-X Legendary Final Spacecraft',
  },
  {
    id: 10,
    name: 'Eclipse – Final Frontier',
    subtitle: 'Defeat the three-phase Eclipse Sovereign dreadnought to secure the galaxy.',
    difficultyLabel: 'Legendary',
    backdrop: BACKDROP_BOSS,
    accent: '#FBBF24',
    targetAsteroids: 8,
    targetEnemies: 8,
    hasBoss: true,
    bossType: 'eclipseBoss',
    bossName: 'ECLIPSE SOVEREIGN',
    hazard: 'eclipse_storm',
    enemyTypes: ['stealth', 'guardian'],
    spawnInterval: 2.15,
    asteroidInterval: 1.5,
    coreReward: 300,
    unlockShipGen: 10,
    unlockWeapons: [],
    unlockPowers: [],
    rewardText: 'Grand Campaign Victory · Sovereign of Nebula',
  },
];

export function getLevelById(id: number): LevelDef {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}
