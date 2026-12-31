export type ScreenState =
  | 'MAIN_MENU'
  | 'CONTROL_SELECT'
  | 'CALIBRATION'
  | 'AUDIO_CALIBRATION'
  | 'LEVEL_SELECT'
  | 'ARMORY'
  | 'HOW_TO_PLAY'
  | 'SETTINGS'
  | 'UPGRADE_SHOWCASE'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER';

export type ControlMode = 'GESTURE' | 'MOUSE_KEYBOARD';

export type SensitivityPreset = 'LOW' | 'MEDIUM' | 'HIGH';

export type Difficulty = 'EASY' | 'NORMAL' | 'HARD';

export type WeaponId =
  | 'laser'
  | 'plasma'
  | 'missiles'
  | 'shockwave'
  | 'nova';

export type PowerId =
  | 'shield'
  | 'plasmaBarrage'
  | 'overdrive'
  | 'missiles'
  | 'shockwave'
  | 'nova';

export type AudioCommandSlot =
  | 'singleClap'
  | 'doubleClap'
  | 'singleSnap'
  | 'doubleSnap';

export type RecognitionSource = 'AUDIO' | 'GESTURE';

export type MicStatus =
  | 'NOT_REQUESTED'
  | 'REQUESTING'
  | 'CONNECTED'
  | 'DENIED'
  | 'UNAVAILABLE'
  | 'ERROR';

export type MicErrorCode =
  | 'NOT_ALLOWED'
  | 'NOT_FOUND'
  | 'NOT_READABLE'
  | 'OVERCONSTRAINED'
  | 'SECURITY'
  | 'UNSUPPORTED'
  | 'INSECURE_CONTEXT'
  | 'POLICY_BLOCKED'
  | 'DISCONNECTED'
  | 'UNKNOWN'
  | null;

export interface MicDiagnostics {
  isSecureContext: boolean;
  hasMediaDevices: boolean;
  hasGetUserMedia: boolean;
  isEmbedded: boolean;
  policyAllowsMic: boolean | null;
  permissionState: PermissionState | 'unsupported' | 'unknown';
  lastErrorName: string | null;
}

export type AudioDetectedKind = 'CLAP' | 'SNAP';

export interface AudioCommandConfig {
  enabled: boolean;
  action: PowerId;
}

export interface AudioSettings {
  enabled: boolean;
  skipped: boolean;
  gestureEnabled: boolean;
  clapsEnabled: boolean;
  snapsEnabled: boolean;
  sensitivity: number; // 0.5 to 2.0
  doubleWindowMs: number; // 280 to 580
  noiseFloor: number; // calibrated ambient RMS
  clapThreshold: number;
  snapThreshold: number;
  calibrated: boolean;
  calibratedSteps: Partial<Record<AudioCommandSlot, 'passed' | 'unreliable' | 'skipped'>>;
  commands: Record<AudioCommandSlot, AudioCommandConfig>;
}

export interface AudioMonitorState {
  status: MicStatus;
  streamActive: boolean;
  isEmbedded: boolean;
  policyBlocked: boolean;
  errorCode: MicErrorCode;
  diagnostics: MicDiagnostics;
  level: number; // normalized 0..1 live meter
  rms: number; // raw RMS 0..1
  noiseFloor: number;
  midEnergy: number; // 0..1 clap band
  highEnergy: number; // 0..1 snap band
  quietProgress: number; // 0..1 during 3s ambient scan
  lastEvent: AudioDetectedKind | null;
  lastSlot: AudioCommandSlot | null;
  lastEventAt: number;
  lastImpulseKind: AudioDetectedKind | null;
  lastImpulseAt: number;
  lastPeakBelowThresholdAt: number;
  errorMessage: string | null;
}

export type EnemyType =
  | 'scout'
  | 'interceptor'
  | 'bomber'
  | 'stealth'
  | 'destroyer'
  | 'guardian'
  | 'boss'
  | 'eclipseBoss';

export type AsteroidKind = 'small' | 'medium' | 'massive' | 'crystal' | 'volcanic';

export type PickupKind = 'core' | 'shield' | 'health' | 'ammo' | 'boost';

export type LevelHazard = 'none' | 'stealth_mist' | 'ion_anomalies' | 'eclipse_storm';

export type CameraStatus =
  | 'idle'
  | 'initializing'
  | 'ready'
  | 'denied'
  | 'unavailable'
  | 'error';

export interface TrackingState {
  leftDetected: boolean;
  rawLeftPalmX: number | null;
  mappedLeftX: number | null;
  rightDetected: boolean;
  rightPinching: boolean;
  rightOpenPalm: boolean;
  handsCount: number;
  visualClapAt: number;
  visualSnapAt: number;
  visualLastKind: 'CLAP' | 'SNAP' | null;
  palmDistance: number | null;
}

export interface CalibrationRange {
  minX: number;
  maxX: number;
  calibrated: boolean;
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  shortName: string;
  description: string;
  unlockHint: string;
  damage: number;
  cooldownMs: number;
  color: string;
  usesAmmo?: boolean;
  energyCost?: number;
}

export interface PowerDef {
  id: PowerId;
  name: string;
  shortName: string;
  description: string;
  unlockHint: string;
  cooldownSec: number;
  durationSec?: number;
  energyCost: number;
  hotkey: string;
  color: string;
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  difficultyLabel: string;
  backdrop: string;
  accent: string;
  targetAsteroids: number;
  targetEnemies: number;
  hasBoss?: boolean;
  bossType?: 'boss' | 'eclipseBoss';
  bossName?: string;
  hazard?: LevelHazard;
  enemyTypes: EnemyType[];
  spawnInterval: number;
  asteroidInterval: number;
  coreReward: number;
  unlockShipGen: number;
  unlockWeapons: WeaponId[];
  unlockPowers: PowerId[];
  rewardText: string;
}

export type EngineGlowId = 'default' | 'cyan' | 'violet' | 'crimson' | 'emerald' | 'gold';
export type WeaponColorId = 'default' | 'cyan' | 'purple' | 'amber' | 'crimson' | 'emerald';
export type HullFinishId = 'standard' | 'obsidian' | 'stealth' | 'titanium' | 'gold';
export type WingLightId = 'default' | 'cyan' | 'violet' | 'gold' | 'off';
export type TrailEffectId = 'classic' | 'ion' | 'plasma' | 'starlight' | 'solar';

export interface ShipUpgrades {
  engine: number; // 0..3
  armour: number; // 0..3
  shield: number; // 0..3
  weapon: number; // 0..3
  ability: number; // 0..3
}

export interface ShipCosmetics {
  engineGlow: EngineGlowId;
  weaponColor: WeaponColorId;
  hullFinish: HullFinishId;
  wingLighting: WingLightId;
  trailEffect: TrailEffectId;
}

export interface GameSettings {
  controlMode: ControlMode;
  difficulty: Difficulty;
  sensitivity: SensitivityPreset;
  muted: boolean;
  sfxVolume: number;
  showTutorials: boolean;
  calibration: CalibrationRange;
  audio: AudioSettings;
}

export interface PlayerProgress {
  highestUnlockedLevel: number; // 1..10
  completedLevels: number[];
  unlockedShipGen: number; // 1..10
  equippedShipGen: number; // 1..10
  unlockedWeapons: WeaponId[];
  unlockedPowers: PowerId[];
  energyCores: number;
  bestScores: Record<number, number>;
  totalKills: number;
  totalAsteroids: number;
  weaponTier: number; // legacy mirror
  shieldTier: number; // legacy mirror
  shipUpgrades: ShipUpgrades;
  cosmetics: ShipCosmetics;
  seenTips: string[];
}

export interface LevelResult {
  levelId: number;
  levelName: string;
  score: number;
  enemiesDestroyed: number;
  asteroidsDestroyed: number;
  shotsFired: number;
  shotsHit: number;
  accuracy: number;
  coresEarned: number;
  newlyUnlockedShipGen: number | null;
  newlyUnlockedWeapons: WeaponId[];
  newlyUnlockedPowers: PowerId[];
  campaignComplete: boolean;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  energy: number;
  maxEnergy: number;
  score: number;
  levelId: number;
  shipGen: number;
  asteroidsDestroyed: number;
  targetAsteroids: number;
  enemiesDestroyed: number;
  targetEnemies: number;
  activeWeapon: WeaponId;
  missileAmmo: number;
  shieldActive: boolean;
  shieldTimeLeft: number;
  overdriveActive: boolean;
  boostActive: boolean;
  cooldowns: {
    shield: number;
    plasmaBarrage: number;
    overdrive: number;
    missiles: number;
    shockwave: number;
    nova: number;
  };
  boss: {
    name: string;
    hp: number;
    maxHp: number;
    phase: number;
  } | null;
  bossIntroActive: boolean;
  activeNotice: string | null;
}
