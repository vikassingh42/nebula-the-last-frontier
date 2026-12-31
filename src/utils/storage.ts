import type { GameSettings, PlayerProgress, ShipCosmetics, ShipUpgrades } from '../types/game';

const PROGRESS_KEY = 'nebula_aether_progress_v2';
const SETTINGS_KEY = 'nebula_aether_settings_v2';

export const DEFAULT_SHIP_UPGRADES: ShipUpgrades = {
  engine: 0,
  armour: 0,
  shield: 0,
  weapon: 0,
  ability: 0,
};

export const DEFAULT_COSMETICS: ShipCosmetics = {
  engineGlow: 'default',
  weaponColor: 'default',
  hullFinish: 'standard',
  wingLighting: 'default',
  trailEffect: 'classic',
};

export const DEFAULT_PROGRESS: PlayerProgress = {
  highestUnlockedLevel: 1,
  completedLevels: [],
  unlockedShipGen: 1,
  equippedShipGen: 1,
  unlockedWeapons: ['laser'],
  unlockedPowers: [],
  energyCores: 0,
  bestScores: {},
  totalKills: 0,
  totalAsteroids: 0,
  weaponTier: 0,
  shieldTier: 0,
  shipUpgrades: { ...DEFAULT_SHIP_UPGRADES },
  cosmetics: { ...DEFAULT_COSMETICS },
  seenTips: [],
};

export const DEFAULT_AUDIO_SETTINGS = {
  enabled: true,
  skipped: false,
  gestureEnabled: true,
  clapsEnabled: true,
  snapsEnabled: true,
  sensitivity: 1.0,
  doubleWindowMs: 420,
  noiseFloor: 0.018,
  clapThreshold: 0.12,
  snapThreshold: 0.095,
  calibrated: false,
  calibratedSteps: {},
  commands: {
    singleClap: { enabled: true, action: 'shield' as const },
    doubleClap: { enabled: true, action: 'plasmaBarrage' as const },
    singleSnap: { enabled: true, action: 'shockwave' as const },
    doubleSnap: { enabled: true, action: 'nova' as const },
  },
};

export const DEFAULT_SETTINGS: GameSettings = {
  controlMode: 'GESTURE',
  difficulty: 'NORMAL',
  sensitivity: 'MEDIUM',
  muted: false,
  sfxVolume: 0.75,
  showTutorials: true,
  calibration: {
    minX: 0.16,
    maxX: 0.84,
    calibrated: false,
  },
  audio: DEFAULT_AUDIO_SETTINGS,
};

export function loadProgress(): PlayerProgress {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) {
      return {
        ...DEFAULT_PROGRESS,
        shipUpgrades: { ...DEFAULT_SHIP_UPGRADES },
        cosmetics: { ...DEFAULT_COSMETICS },
      };
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const unlockedShipGen = Math.max(1, Math.min(10, parsed.unlockedShipGen ?? 1));
    const equippedShipGen = Math.max(
      1,
      Math.min(unlockedShipGen, parsed.equippedShipGen ?? unlockedShipGen)
    );
    const legacyWeapon = Math.max(0, Math.min(3, parsed.weaponTier ?? 0));
    const legacyShield = Math.max(0, Math.min(3, parsed.shieldTier ?? 0));
    const shipUpgrades: ShipUpgrades = {
      engine: Math.max(0, Math.min(3, parsed.shipUpgrades?.engine ?? 0)),
      armour: Math.max(0, Math.min(3, parsed.shipUpgrades?.armour ?? legacyShield)),
      shield: Math.max(0, Math.min(3, parsed.shipUpgrades?.shield ?? legacyShield)),
      weapon: Math.max(0, Math.min(3, parsed.shipUpgrades?.weapon ?? legacyWeapon)),
      ability: Math.max(0, Math.min(3, parsed.shipUpgrades?.ability ?? 0)),
    };
    const cosmetics: ShipCosmetics = {
      ...DEFAULT_COSMETICS,
      ...(parsed.cosmetics ?? {}),
    };
    const highestUnlockedLevel = Math.max(1, Math.min(10, parsed.highestUnlockedLevel ?? 1));

    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      highestUnlockedLevel,
      unlockedShipGen,
      equippedShipGen,
      weaponTier: shipUpgrades.weapon,
      shieldTier: shipUpgrades.shield,
      shipUpgrades,
      cosmetics,
      unlockedWeapons: Array.isArray(parsed.unlockedWeapons)
        ? Array.from(new Set(['laser', ...parsed.unlockedWeapons]))
        : ['laser'],
      unlockedPowers: Array.isArray(parsed.unlockedPowers)
        ? Array.from(new Set(parsed.unlockedPowers))
        : [],
      completedLevels: Array.isArray(parsed.completedLevels)
        ? parsed.completedLevels
        : [],
      bestScores:
        parsed.bestScores && typeof parsed.bestScores === 'object'
          ? parsed.bestScores
          : {},
      seenTips: Array.isArray(parsed.seenTips) ? parsed.seenTips : [],
    };
  } catch {
    return {
      ...DEFAULT_PROGRESS,
      shipUpgrades: { ...DEFAULT_SHIP_UPGRADES },
      cosmetics: { ...DEFAULT_COSMETICS },
    };
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage errors
  }
}

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      showTutorials: parsed.showTutorials ?? true,
      calibration: parsed.calibration
        ? { ...DEFAULT_SETTINGS.calibration, ...parsed.calibration }
        : { ...DEFAULT_SETTINGS.calibration },
      audio: parsed.audio
        ? {
            ...DEFAULT_AUDIO_SETTINGS,
            ...parsed.audio,
            gestureEnabled: parsed.audio.gestureEnabled ?? true,
            clapsEnabled: parsed.audio.clapsEnabled ?? true,
            snapsEnabled: parsed.audio.snapsEnabled ?? true,
            calibratedSteps: parsed.audio.calibratedSteps ?? {},
            commands: {
              ...DEFAULT_AUDIO_SETTINGS.commands,
              ...(parsed.audio.commands ?? {}),
            },
          }
        : { ...DEFAULT_AUDIO_SETTINGS },
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function resetProgress(): PlayerProgress {
  const fresh: PlayerProgress = {
    ...DEFAULT_PROGRESS,
    shipUpgrades: { ...DEFAULT_SHIP_UPGRADES },
    cosmetics: { ...DEFAULT_COSMETICS },
  };
  saveProgress(fresh);
  return fresh;
}
