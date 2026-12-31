import { useEffect, useRef } from 'react';
import { getAsteroidSprite } from '../art/asteroidArt';
import {
  PLAYER_SHIP_MODELS,
  getEnemyShipSvg,
  getHullFilterCss,
  getPlayerShipSvg,
  resolveCosmeticEngineColor,
  resolveCosmeticWeaponColor,
  svgToDataUrl,
} from '../art/spacecraftSvg';
import {
  DIFFICULTY_CONFIG,
  POWERS,
  WEAPONS,
  getLevelById,
} from '../data/gameData';
import type {
  AsteroidKind,
  EnemyType,
  GameSettings,
  HudSnapshot,
  LevelResult,
  PickupKind,
  PlayerProgress,
  PowerId,
  ScreenState,
  TrackingState,
  WeaponId,
} from '../types/game';
import { soundEngine } from '../utils/sound';

interface NebulaCanvasProps {
  screen: ScreenState;
  levelId: number;
  runId: number;
  activeWeapon: WeaponId;
  onSelectWeapon: (weapon: WeaponId) => void;
  settings: GameSettings;
  progress: PlayerProgress;
  trackingRef: React.RefObject<TrackingState>;
  actionQueueRef: React.RefObject<{
    activatePower: PowerId | null;
  }>;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onLevelComplete: (result: LevelResult) => void;
  onGameOver: (score: number, levelId: number) => void;
}

interface Star {
  x: number;
  y: number;
  size: number;
  speed: number;
  alpha: number;
  phase: number;
  tint: string;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

interface PlayerProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 'laser' | 'plasma' | 'barrage' | 'missile';
  damage: number;
  radius: number;
  life: number;
  trail: Array<{ x: number; y: number }>;
}

interface EnemyProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
}

interface Asteroid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  rotation: number;
  rotSpeed: number;
  kind: AsteroidKind;
  variant: number;
  fragment: boolean;
  hitFlash: number;
}

interface EnemyShip {
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  radius: number;
  drawSize: number;
  hp: number;
  maxHp: number;
  shieldHp: number;
  fireTimer: number;
  phaseTimer: number;
  seed: number;
  hitFlash: number;
  bossPhase: number;
  scoreValue: number;
  cloakAlpha?: number;
}

interface IonAnomaly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  pulse: number;
  seed: number;
}

interface Pickup {
  x: number;
  y: number;
  vy: number;
  kind: PickupKind;
  life: number;
  pulse: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  glow?: boolean;
  shard?: boolean;
  rot?: number;
  vrot?: number;
}

interface WaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  width: number;
  damageEnemies?: number;
  clearBullets?: boolean;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function createStarfield(w: number, h: number): Star[] {
  const count = Math.min(200, Math.max(110, Math.floor((w * h) / 9000)));
  const tints = ['#F8FAFC', '#BAE6FD', '#C4B5FD', '#7DD3FC'];
  return Array.from({ length: count }, () => {
    const layer = Math.random();
    return {
      x: Math.random() * w,
      y: Math.random() * h,
      size: layer < 0.58 ? 1.1 : layer < 0.88 ? 1.8 : 2.7,
      speed: layer < 0.58 ? 18 : layer < 0.88 ? 44 : 94,
      alpha: 0.35 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      tint: tints[Math.floor(Math.random() * tints.length)],
    };
  });
}

function createDustfield(w: number, h: number): DustMote[] {
  return Array.from({ length: 34 }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    vx: (Math.random() - 0.5) * 14,
    vy: 16 + Math.random() * 26,
    size: 1.5 + Math.random() * 2.5,
    alpha: 0.08 + Math.random() * 0.14,
  }));
}

function createAsteroid(
  width: number,
  speedMult: number,
  opts?: {
    x?: number;
    y?: number;
    vx?: number;
    vy?: number;
    fragment?: boolean;
    kind?: AsteroidKind;
  }
): Asteroid {
  const fragment = opts?.fragment ?? false;
  let kind: AsteroidKind;
  if (opts?.kind) {
    kind = opts.kind;
  } else if (fragment) {
    kind = 'small';
  } else {
    const r = Math.random();
    if (r < 0.24) kind = 'small';
    else if (r < 0.55) kind = 'medium';
    else if (r < 0.72) kind = 'massive';
    else if (r < 0.86) kind = 'crystal';
    else kind = 'volcanic';
  }

  const radius =
    fragment
      ? 12 + Math.random() * 5
      : kind === 'small'
        ? 18 + Math.random() * 6
        : kind === 'medium'
          ? 27 + Math.random() * 8
          : kind === 'massive'
            ? 42 + Math.random() * 9
            : kind === 'crystal'
              ? 28 + Math.random() * 8
              : 30 + Math.random() * 8;

  const maxHp =
    fragment
      ? 14
      : kind === 'small'
        ? 24
        : kind === 'medium'
          ? 42
          : kind === 'massive'
            ? 84
            : kind === 'crystal'
              ? 52
              : 62;

  const x = opts?.x ?? radius + 36 + Math.random() * Math.max(60, width - (radius + 36) * 2);
  const y = opts?.y ?? -radius - 28;
  const baseSpeed =
    kind === 'small'
      ? 122 + Math.random() * 44
      : kind === 'medium'
        ? 92 + Math.random() * 34
        : kind === 'massive'
          ? 64 + Math.random() * 22
          : kind === 'crystal'
            ? 88 + Math.random() * 28
            : 82 + Math.random() * 26;
  const vy = (opts?.vy ?? baseSpeed) * speedMult;
  const vx = opts?.vx ?? (Math.random() - 0.5) * (kind === 'massive' ? 22 : 36);

  return {
    x,
    y,
    vx,
    vy,
    radius,
    hp: maxHp,
    maxHp,
    rotation: Math.random() * Math.PI * 2,
    rotSpeed:
      (Math.random() - 0.5) *
      (fragment ? 3.2 : kind === 'massive' ? 0.65 : kind === 'small' ? 2.1 : 1.15),
    kind,
    variant: Math.floor(Math.random() * 4),
    fragment,
    hitFlash: 0,
  };
}

function createEnemy(
  type: EnemyType,
  width: number,
  hpMult: number,
  fireMult: number
): EnemyShip {
  const seed = Math.random() * Math.PI * 2;
  const margin = 76;
  const isBoss = type === 'boss' || type === 'eclipseBoss';
  const spawnX = isBoss
    ? width * 0.5
    : margin + Math.random() * Math.max(80, width - margin * 2);

  switch (type) {
    case 'scout':
    case 'interceptor': {
      const hp = Math.round((type === 'scout' ? 30 : 44) * hpMult);
      return {
        type, x: spawnX, y: -56, vx: (Math.random() - 0.5) * 65, vy: 82,
        targetY: 115 + Math.random() * 115, radius: 26, drawSize: 66,
        hp, maxHp: hp, shieldHp: 0,
        fireTimer: (type === 'scout' ? 1.85 : 1.5) / fireMult,
        phaseTimer: 0, seed, hitFlash: 0, bossPhase: 1,
        scoreValue: type === 'scout' ? 45 : 70,
      };
    }
    case 'bomber': {
      const hp = Math.round(80 * hpMult);
      return {
        type, x: spawnX, y: -64, vx: (Math.random() < 0.5 ? -1 : 1) * 55, vy: 56,
        targetY: 110 + Math.random() * 85, radius: 34, drawSize: 88,
        hp, maxHp: hp, shieldHp: 0, fireTimer: 2.2 / fireMult,
        phaseTimer: 0, seed, hitFlash: 0, bossPhase: 1, scoreValue: 115,
      };
    }
    case 'destroyer': {
      const hp = Math.round(145 * hpMult);
      return {
        type, x: spawnX, y: -84, vx: (Math.random() < 0.5 ? -1 : 1) * 38, vy: 44,
        targetY: 120 + Math.random() * 65, radius: 42, drawSize: 108,
        hp, maxHp: hp, shieldHp: 0, fireTimer: 1.9 / fireMult,
        phaseTimer: 0, seed, hitFlash: 0, bossPhase: 1, scoreValue: 185,
      };
    }
    case 'guardian': {
      const hp = Math.round(180 * hpMult);
      return {
        type, x: spawnX, y: -86, vx: (Math.random() < 0.5 ? -1 : 1) * 52, vy: 46,
        targetY: 125 + Math.random() * 75, radius: 40, drawSize: 102,
        hp, maxHp: hp, shieldHp: Math.round(75 * hpMult), fireTimer: 1.7 / fireMult,
        phaseTimer: 0, seed, hitFlash: 0, bossPhase: 1, scoreValue: 260,
      };
    }
    case 'stealth': {
      const hp = Math.round(92 * hpMult);
      return {
        type, x: spawnX, y: -64, vx: (Math.random() < 0.5 ? -1 : 1) * 95, vy: 76,
        targetY: 115 + Math.random() * 120, radius: 28, drawSize: 78,
        hp, maxHp: hp, shieldHp: 0, fireTimer: 1.55 / fireMult,
        phaseTimer: 0, seed, hitFlash: 0, bossPhase: 1, scoreValue: 215,
        cloakAlpha: 1,
      };
    }
    case 'boss': {
      const hp = Math.round(1350 * hpMult);
      return {
        type, x: width * 0.5, y: -160, vx: 65, vy: 52,
        targetY: 162, radius: 88, drawSize: 256,
        hp, maxHp: hp, shieldHp: 0, fireTimer: 1.9 / fireMult,
        phaseTimer: 0, seed, hitFlash: 0, bossPhase: 1, scoreValue: 1600,
      };
    }
    case 'eclipseBoss': {
      const hp = Math.round(2400 * hpMult);
      return {
        type, x: width * 0.5, y: -180, vx: 78, vy: 48,
        targetY: 170, radius: 102, drawSize: 284,
        hp, maxHp: hp, shieldHp: Math.round(220 * hpMult), fireTimer: 1.6 / fireMult,
        phaseTimer: 0, seed, hitFlash: 0, bossPhase: 1, scoreValue: 4000,
        cloakAlpha: 1,
      };
    }
  }
}

export function NebulaCanvas({
  screen,
  levelId,
  runId,
  activeWeapon,
  onSelectWeapon,
  settings,
  progress,
  trackingRef,
  actionQueueRef,
  onHudUpdate,
  onLevelComplete,
  onGameOver,
}: NebulaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const backdropCacheRef = useRef<Record<string, HTMLImageElement>>({});
  const playerSpritesRef = useRef<Record<number, HTMLImageElement>>({});
  const enemySpritesRef = useRef<Record<string, HTMLImageElement>>({});

  const propsRef = useRef({
    screen,
    levelId,
    activeWeapon,
    settings,
    progress,
    onSelectWeapon,
    onHudUpdate,
    onLevelComplete,
    onGameOver,
  });

  useEffect(() => {
    propsRef.current = {
      screen,
      levelId,
      activeWeapon,
      settings,
      progress,
      onSelectWeapon,
      onHudUpdate,
      onLevelComplete,
      onGameOver,
    };
  }, [
    screen,
    levelId,
    activeWeapon,
    settings,
    progress,
    onSelectWeapon,
    onHudUpdate,
    onLevelComplete,
    onGameOver,
  ]);

  // Preload backdrops + all enemy SVG sprites (including stealth & eclipseBoss)
  useEffect(() => {
    const backdrops = [
      '/src/assets/images/nebula_frontier_cyan_1797873562674.jpg',
      '/src/assets/images/nebula_rift_purple_1797873562860.jpg',
      '/src/assets/images/nebula_eclipse_boss_1797873562959.jpg',
    ];
    backdrops.forEach((url) => {
      if (!backdropCacheRef.current[url]) {
        const img = new Image();
        img.src = url;
        backdropCacheRef.current[url] = img;
      }
    });

    (
      [
        'scout',
        'interceptor',
        'bomber',
        'destroyer',
        'guardian',
        'stealth',
        'boss',
        'eclipseBoss',
      ] as EnemyType[]
    ).forEach((type) => {
      if (!enemySpritesRef.current[type]) {
        const img = new Image();
        img.src = svgToDataUrl(getEnemyShipSvg(type));
        enemySpritesRef.current[type] = img;
      }
    });
  }, []);

  // Preload / refresh all 10 player fighter SVG sprites whenever cosmetics change
  const cosmeticsKey = JSON.stringify(progress.cosmetics ?? {});
  useEffect(() => {
    const nextCache: Record<number, HTMLImageElement> = {};
    for (let gen = 1; gen <= 10; gen++) {
      const img = new Image();
      img.src = svgToDataUrl(getPlayerShipSvg(gen, progress.cosmetics));
      nextCache[gen] = img;
    }
    playerSpritesRef.current = nextCache;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cosmeticsKey]);

  const simRef = useRef({
    width: window.innerWidth,
    height: window.innerHeight,
    stars: createStarfield(window.innerWidth, window.innerHeight),
    dust: createDustfield(window.innerWidth, window.innerHeight),
    shipX: window.innerWidth * 0.5,
    shipRoll: 0,
    lastHandActive: false,
    handReacquireOffset: 0,
    hp: 105,
    maxHp: 105,
    shield: 100,
    maxShield: 100,
    energy: 100,
    maxEnergy: 100,
    score: 0,
    asteroidsDestroyed: 0,
    enemiesDestroyed: 0,
    shotsFired: 0,
    shotsHit: 0,
    coresCollected: 0,
    missileAmmo: 16,
    projectiles: [] as PlayerProjectile[],
    enemyBullets: [] as EnemyProjectile[],
    asteroids: [] as Asteroid[],
    enemies: [] as EnemyShip[],
    ionAnomalies: [] as IonAnomaly[],
    pickups: [] as Pickup[],
    particles: [] as Particle[],
    waves: [] as WaveRing[],
    texts: [] as FloatingText[],
    asteroidTimer: 0.7,
    enemyTimer: 1.7,
    ionTimer: 4.5,
    lastShotMs: 0,
    invulnTimer: 0,
    hitFlashTimer: 0,
    shieldTimer: 0,
    overdriveTimer: 0,
    boostTimer: 0,
    screenShake: 0,
    bossSpawned: false,
    bossDefeated: false,
    bossIntroTimer: 0,
    completed: false,
    dead: false,
    noticeText: null as string | null,
    noticeTimer: 0,
    cooldowns: {
      shield: 0,
      plasmaBarrage: 0,
      overdrive: 0,
      missiles: 0,
      shockwave: 0,
      nova: 0,
    },
    keys: {
      left: false,
      right: false,
      shoot: false,
      shieldHold: false,
    },
    mouseDown: false,
    mouseRightDown: false,
    mouseX: null as number | null,
    lastHudPush: 0,
  });

  // Reset level run whenever runId changes
  useEffect(() => {
    if (runId === 0) return;
    const sim = simRef.current;
    const { settings: cfg, progress: prog } = propsRef.current;
    const diff = DIFFICULTY_CONFIG[cfg.difficulty];
    const shipGen = Math.min(prog.equippedShipGen || prog.unlockedShipGen, prog.unlockedShipGen);
    const model = PLAYER_SHIP_MODELS[shipGen] ?? PLAYER_SHIP_MODELS[1];
    const armourTier = prog.shipUpgrades?.armour ?? prog.shieldTier ?? 0;
    const shieldTier = prog.shipUpgrades?.shield ?? prog.shieldTier ?? 0;
    const maxHp = diff.playerMaxHp + model.hpBonus + armourTier * 16;
    const maxShield = 100 + model.shieldBonus + shieldTier * 22;

    sim.shipX = sim.width * 0.5;
    sim.shipRoll = 0;
    sim.hp = maxHp;
    sim.maxHp = maxHp;
    sim.shield = maxShield;
    sim.maxShield = maxShield;
    sim.energy = 100;
    sim.maxEnergy = 100;
    sim.score = 0;
    sim.asteroidsDestroyed = 0;
    sim.enemiesDestroyed = 0;
    sim.shotsFired = 0;
    sim.shotsHit = 0;
    sim.coresCollected = 0;
    sim.missileAmmo = 18;
    sim.projectiles = [];
    sim.enemyBullets = [];
    sim.asteroids = [];
    sim.enemies = [];
    sim.ionAnomalies = [];
    sim.pickups = [];
    sim.particles = [];
    sim.waves = [];
    sim.texts = [];
    sim.asteroidTimer = 0.7;
    sim.enemyTimer = 1.8;
    sim.ionTimer = 4.2;
    sim.lastShotMs = 0;
    sim.invulnTimer = 0.9;
    sim.hitFlashTimer = 0;
    sim.shieldTimer = 0;
    sim.overdriveTimer = 0;
    sim.boostTimer = 0;
    sim.screenShake = 0;
    sim.bossSpawned = false;
    sim.bossDefeated = false;
    sim.bossIntroTimer = 0;
    sim.completed = false;
    sim.dead = false;
    sim.noticeText = `SECTOR ${levelId} · ${getLevelById(levelId).name.toUpperCase()}`;
    sim.noticeTimer = 2.4;
    sim.cooldowns = {
      shield: 0,
      plasmaBarrage: 0,
      overdrive: 0,
      missiles: 0,
      shockwave: 0,
      nova: 0,
    };
    sim.mouseX = null;
  }, [runId, levelId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const handleResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      simRef.current.width = w;
      simRef.current.height = h;
      simRef.current.shipX = clamp(simRef.current.shipX, 62, w - 62);
      simRef.current.stars = createStarfield(w, h);
      simRef.current.dust = createDustfield(w, h);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const showNotice = (text: string, duration = 1.8) => {
      simRef.current.noticeText = text;
      simRef.current.noticeTimer = duration;
    };

    const spawnParticles = (
      x: number,
      y: number,
      count: number,
      colors: string[],
      speedMax = 240,
      sizeMax = 4.2,
      shard = false
    ) => {
      const sim = simRef.current;
      if (sim.particles.length > 360) return;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 38 + Math.random() * speedMax;
        const life = 0.28 + Math.random() * 0.48;
        sim.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life,
          maxLife: life,
          size: shard ? 3 + Math.random() * (sizeMax + 2) : 1.5 + Math.random() * sizeMax,
          color: colors[Math.floor(Math.random() * colors.length)],
          glow: !shard && i % 3 === 0,
          shard,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 9,
        });
      }
    };

    const fireMissileSalvo = () => {
      const sim = simRef.current;
      const { progress: prog } = propsRef.current;
      if (sim.missileAmmo <= 0) {
        showNotice('NO MISSILES LEFT', 1.2);
        return;
      }
      const shipY = sim.height - 122;
      const shipGen = Math.min(prog.equippedShipGen || prog.unlockedShipGen, prog.unlockedShipGen);
      const model = PLAYER_SHIP_MODELS[shipGen] ?? PLAYER_SHIP_MODELS[1];
      const wTier = prog.shipUpgrades?.weapon ?? prog.weaponTier ?? 0;
      const dmg = WEAPONS.missiles.damage * model.damageMult * (1 + wTier * 0.16);
      const count = Math.min(2, sim.missileAmmo);
      sim.missileAmmo -= count;
      sim.shotsFired += count;
      for (let i = 0; i < count; i++) {
        const off = count === 1 ? 0 : i === 0 ? -24 : 24;
        sim.projectiles.push({
          x: sim.shipX + off,
          y: shipY - 22,
          vx: off * 2.2,
          vy: -360,
          kind: 'missile',
          damage: dmg,
          radius: 10,
          life: 3.4,
          trail: [],
        });
      }
      soundEngine.playMissile();
      showNotice('PLASMA MISSILES LAUNCHED', 1.4);
    };

    const triggerPower = (powerId: PowerId) => {
      const sim = simRef.current;
      const { progress: prog } = propsRef.current;
      const def = POWERS[powerId];
      if (!prog.unlockedPowers.includes(powerId)) {
        showNotice(`${def.shortName.toUpperCase()} LOCKED · ${def.unlockHint.toUpperCase()}`, 1.8);
        return;
      }
      if (sim.cooldowns[powerId] > 0) {
        showNotice(`${def.shortName.toUpperCase()} RECHARGING (${Math.ceil(sim.cooldowns[powerId])}S)`, 1.1);
        return;
      }

      if (powerId === 'missiles') {
        if (sim.missileAmmo <= 0) {
          showNotice('NO MISSILES LEFT', 1.3);
          return;
        }
        sim.cooldowns.missiles = def.cooldownSec;
        fireMissileSalvo();
        return;
      }

      const shipGen = Math.min(prog.equippedShipGen || prog.unlockedShipGen, prog.unlockedShipGen);
      const model = PLAYER_SHIP_MODELS[shipGen] ?? PLAYER_SHIP_MODELS[1];
      const aTier = prog.shipUpgrades?.ability ?? 0;
      const wTier = prog.shipUpgrades?.weapon ?? prog.weaponTier ?? 0;
      const sTier = prog.shipUpgrades?.shield ?? prog.shieldTier ?? 0;
      const energyCostMult = model.energyCostMult * Math.max(0.55, 1 - aTier * 0.1);
      const cooldownMult = model.cooldownMult * Math.max(0.55, 1 - aTier * 0.1);
      const effectiveCost = Math.round(def.energyCost * energyCostMult);

      if (sim.energy < effectiveCost) {
        showNotice(`LOW ENERGY (${def.shortName.toUpperCase()})`, 1.3);
        return;
      }

      sim.energy -= effectiveCost;
      sim.cooldowns[powerId] = def.cooldownSec * cooldownMult;
      const shipY = sim.height - 122;

      if (powerId === 'shield') {
        sim.shieldTimer = (def.durationSec ?? 4.5) + sTier * 0.65;
        sim.shield = sim.maxShield;
        sim.waves.push({
          x: sim.shipX,
          y: shipY,
          radius: 18,
          maxRadius: 96,
          life: 0.36,
          maxLife: 0.36,
          color: '#38BDF8',
          width: 4,
        });
        soundEngine.playShield();
        showNotice(`ENERGY SHIELD ACTIVE (${sim.shieldTimer.toFixed(1)}S)`, 1.6);
      } else if (powerId === 'plasmaBarrage') {
        const dmg = 52 * model.damageMult * (1 + wTier * 0.16);
        const angles = [-0.36, -0.18, 0, 0.18, 0.36];
        angles.forEach((ang) => {
          sim.shotsFired += 1;
          const speed = 780;
          sim.projectiles.push({
            x: sim.shipX + Math.sin(ang) * 18,
            y: shipY - 30,
            vx: Math.sin(ang) * speed,
            vy: -Math.cos(ang) * speed,
            kind: 'barrage',
            damage: dmg,
            radius: 14,
            life: 2.0,
            trail: [],
          });
        });
        sim.waves.push({
          x: sim.shipX,
          y: shipY - 26,
          radius: 12,
          maxRadius: 88,
          life: 0.28,
          maxLife: 0.28,
          color: '#A855F7',
          width: 4,
        });
        spawnParticles(sim.shipX, shipY - 28, 22, ['#C084FC', '#60A5FA', '#E0E7FF'], 220, 4);
        sim.screenShake = Math.max(sim.screenShake, 5);
        soundEngine.playPlasmaBarrage();
        showNotice('PLASMA BARRAGE FIRED', 1.5);
      } else if (powerId === 'overdrive') {
        sim.overdriveTimer = def.durationSec ?? 5.5;
        soundEngine.playShield();
        showNotice('OVERDRIVE ENGAGED', 1.6);
      } else if (powerId === 'shockwave') {
        sim.waves.push({
          x: sim.shipX,
          y: shipY,
          radius: 20,
          maxRadius: Math.max(sim.width, sim.height) * 0.5,
          life: 0.54,
          maxLife: 0.54,
          color: '#22D3EE',
          width: 8,
          damageEnemies: (82 + wTier * 18) * model.damageMult,
          clearBullets: true,
        });
        sim.waves.push({
          x: sim.shipX,
          y: shipY,
          radius: 8,
          maxRadius: Math.max(sim.width, sim.height) * 0.36,
          life: 0.44,
          maxLife: 0.44,
          color: '#A855F7',
          width: 4,
        });
        spawnParticles(sim.shipX, shipY, 24, ['#22D3EE', '#A5F3FC', '#A855F7'], 310, 3.8);
        sim.screenShake = Math.max(sim.screenShake, 9);
        soundEngine.playShockwave();
        showNotice('SONIC SHOCKWAVE', 1.5);
      } else if (powerId === 'nova') {
        sim.waves.push({
          x: sim.shipX,
          y: shipY,
          radius: 28,
          maxRadius: Math.max(sim.width, sim.height) * 0.98,
          life: 0.9,
          maxLife: 0.9,
          color: '#F43F5E',
          width: 15,
          damageEnemies: (270 + wTier * 45) * model.damageMult,
          clearBullets: true,
        });
        sim.waves.push({
          x: sim.shipX,
          y: shipY,
          radius: 16,
          maxRadius: Math.max(sim.width, sim.height) * 0.72,
          life: 0.68,
          maxLife: 0.68,
          color: '#FDE047',
          width: 7,
        });
        spawnParticles(
          sim.shipX,
          shipY,
          64,
          ['#F43F5E', '#22D3EE', '#FDE047', '#FFFFFF'],
          460,
          6.5
        );
        sim.screenShake = Math.max(sim.screenShake, 18);
        soundEngine.playNova();
        showNotice('NOVA BURST DETONATED', 2.0);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        simRef.current.keys.left = true;
        simRef.current.mouseX = null;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        simRef.current.keys.right = true;
        simRef.current.mouseX = null;
      } else if (e.code === 'Space') {
        if (propsRef.current.screen === 'PLAYING') e.preventDefault();
        simRef.current.keys.shoot = true;
      } else if (e.key === 'q' || e.key === 'Q') {
        simRef.current.keys.shieldHold = true;
        if (propsRef.current.screen === 'PLAYING') triggerPower('shield');
      } else if (propsRef.current.screen === 'PLAYING') {
        if (e.key === 'e' || e.key === 'E') {
          const p = propsRef.current.progress.unlockedPowers;
          if (p.includes('shockwave')) triggerPower('shockwave');
          else if (p.includes('missiles')) triggerPower('missiles');
          else if (p.includes('overdrive')) triggerPower('overdrive');
        } else if (e.key === 'b' || e.key === 'B') triggerPower('plasmaBarrage');
        else if (e.key === 'c' || e.key === 'C') triggerPower('overdrive');
        else if (e.key === 'x' || e.key === 'X') triggerPower('nova');
        else if (e.key === '1') propsRef.current.onSelectWeapon('laser');
        else if (e.key === '2' && propsRef.current.progress.unlockedWeapons.includes('plasma'))
          propsRef.current.onSelectWeapon('plasma');
        else if (e.key === '3' && propsRef.current.progress.unlockedWeapons.includes('missiles'))
          triggerPower('missiles');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A')
        simRef.current.keys.left = false;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D')
        simRef.current.keys.right = false;
      else if (e.code === 'Space') simRef.current.keys.shoot = false;
      else if (e.key === 'q' || e.key === 'Q') simRef.current.keys.shieldHold = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (
        e.target === canvas &&
        (propsRef.current.screen === 'PLAYING' || propsRef.current.screen === 'CALIBRATION')
      ) {
        simRef.current.mouseX = e.clientX;
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.target !== canvas) return;
      if (e.button === 0) simRef.current.mouseDown = true;
      if (e.button === 2) {
        simRef.current.mouseRightDown = true;
        if (propsRef.current.screen === 'PLAYING') triggerPower('shield');
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) simRef.current.mouseDown = false;
      if (e.button === 2) simRef.current.mouseRightDown = false;
    };

    const onContextMenu = (e: MouseEvent) => {
      if (e.target === canvas) e.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('contextmenu', onContextMenu);

    const damagePlayer = (amount: number, sourceX: number, sourceY: number) => {
      const sim = simRef.current;
      const track = trackingRef.current;
      const shieldFromPalm =
        propsRef.current.settings.controlMode === 'GESTURE' &&
        propsRef.current.progress.unlockedPowers.includes('shield') &&
        track.rightOpenPalm &&
        sim.energy > 4;

      if (sim.invulnTimer > 0 || sim.completed || sim.dead) return;

      if (sim.shieldTimer > 0 || shieldFromPalm) {
        spawnParticles(sourceX, sourceY, 14, ['#38BDF8', '#E0F2FE'], 170, 3);
        sim.screenShake = Math.max(sim.screenShake, 3);
        soundEngine.playShield();
        return;
      }

      const eqGen = Math.min(
        propsRef.current.progress.equippedShipGen || propsRef.current.progress.unlockedShipGen,
        propsRef.current.progress.unlockedShipGen
      );
      const eqModel = PLAYER_SHIP_MODELS[eqGen] ?? PLAYER_SHIP_MODELS[1];
      if (eqModel.evasionChance > 0 && Math.random() < eqModel.evasionChance) {
        sim.invulnTimer = 0.25;
        sim.texts.push({
          x: sim.shipX,
          y: sim.height - 165,
          vy: -42,
          life: 0.65,
          maxLife: 0.65,
          text: 'EVADED',
          color: eqModel.accent,
        });
        spawnParticles(sim.shipX, sim.height - 122, 8, [eqModel.accent, '#FFFFFF'], 130, 2.2);
        return;
      }

      let rem = amount;
      if (sim.shield > 0) {
        const ab = Math.min(sim.shield, rem);
        sim.shield -= ab;
        rem -= ab;
      }
      if (rem > 0) sim.hp = Math.max(0, sim.hp - rem);

      sim.invulnTimer = 0.78;
      sim.hitFlashTimer = 0.32;
      sim.screenShake = Math.max(sim.screenShake, 9);
      spawnParticles(sim.shipX, sim.height - 122, 18, ['#F87171', '#FB923C', '#FFFFFF'], 240, 4);
      soundEngine.playHit();

      if (sim.hp <= 0) {
        sim.dead = true;
        spawnParticles(
          sim.shipX,
          sim.height - 122,
          56,
          ['#F43F5E', '#FB923C', '#FDE047', '#38BDF8', '#FFFFFF'],
          380,
          6
        );
        soundEngine.playExplosion(2.5);
        soundEngine.playGameOver();
        propsRef.current.onGameOver(sim.score, propsRef.current.levelId);
      }
    };

    const dropPickup = (x: number, y: number, kind?: PickupKind) => {
      const r = Math.random();
      const chosen: PickupKind =
        kind ??
        (r < 0.34
          ? 'core'
          : r < 0.52
            ? 'shield'
            : r < 0.7
              ? 'health'
              : r < 0.86
                ? 'ammo'
                : 'boost');
      simRef.current.pickups.push({
        x, y, vy: 76, kind: chosen, life: 9, pulse: Math.random() * Math.PI * 2,
      });
    };

    const destroyEnemy = (e: EnemyShip) => {
      const sim = simRef.current;
      const diff = DIFFICULTY_CONFIG[propsRef.current.settings.difficulty];
      const pts = Math.round(e.scoreValue * diff.scoreMult);
      sim.score += pts;
      sim.enemiesDestroyed += 1;
      const isBoss = e.type === 'boss' || e.type === 'eclipseBoss';
      sim.energy = Math.min(sim.maxEnergy, sim.energy + (isBoss ? 55 : 9));

      const isBig = e.type === 'destroyer' || e.type === 'guardian' || isBoss;
      spawnParticles(
        e.x, e.y,
        isBoss ? 120 : isBig ? 46 : 24,
        e.type === 'eclipseBoss'
          ? ['#FDE047', '#F43F5E', '#A855F7', '#22D3EE', '#FFFFFF']
          : e.type === 'boss'
            ? ['#F43F5E', '#FB923C', '#A855F7', '#FDE047', '#FFFFFF']
            : e.type === 'stealth'
              ? ['#22D3EE', '#A855F7', '#E0E7FF']
              : ['#FB923C', '#F43F5E', '#FDE047', '#38BDF8'],
        isBoss ? 520 : 270,
        isBoss ? 7.5 : 4.5
      );
      sim.waves.push({
        x: e.x, y: e.y, radius: 14,
        maxRadius: e.radius * (isBoss ? 5.2 : 2.5),
        life: isBoss ? 1.05 : 0.4,
        maxLife: isBoss ? 1.05 : 0.4,
        color: e.type === 'eclipseBoss' ? '#FDE047' : e.type === 'boss' ? '#F43F5E' : '#FB923C',
        width: isBoss ? 10 : 3,
      });
      sim.texts.push({
        x: e.x, y: e.y - 10, vy: -52, life: 0.72, maxLife: 0.72,
        text: `+${pts}`, color: isBoss ? '#FDE047' : '#38BDF8',
      });
      sim.screenShake = Math.max(sim.screenShake, isBoss ? 22 : isBig ? 9 : 4);
      soundEngine.playExplosion(isBoss ? 3 : isBig ? 1.8 : 1);

      if (isBoss) {
        sim.bossDefeated = true;
        dropPickup(e.x - 28, e.y, 'core');
        dropPickup(e.x + 28, e.y, 'core');
      } else if (e.type === 'guardian' || e.type === 'stealth') {
        dropPickup(e.x, e.y, 'core');
      } else if (Math.random() < 0.36) {
        dropPickup(e.x, e.y);
      }
    };

    const damageEnemy = (e: EnemyShip, dmg: number) => {
      e.hitFlash = 0.12;
      if (e.shieldHp > 0) {
        const ab = Math.min(e.shieldHp, dmg);
        e.shieldHp -= ab;
        if (dmg - ab > 0) e.hp -= dmg - ab;
      } else {
        e.hp -= dmg;
      }
    };

    const drawPlayerShip = (
      x: number,
      y: number,
      roll: number,
      shipGen: number,
      nowSec: number,
      invuln: number,
      shieldOn: boolean,
      overdriveOn: boolean
    ) => {
      if (invuln > 0 && Math.floor(invuln * 18) % 2 === 0 && !shieldOn) return;
      const model = PLAYER_SHIP_MODELS[shipGen] ?? PLAYER_SHIP_MODELS[1];
      const sprite = playerSpritesRef.current[shipGen];
      const cosmetics = propsRef.current.progress.cosmetics;
      const engineColor = resolveCosmeticEngineColor(shipGen, cosmetics);
      const hullFilter = getHullFilterCss(cosmetics);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(clamp(roll, -0.18, 0.18));

      // Eclipse MK-X radiant corona aura
      if (shipGen === 10) {
        const pulse = 0.8 + Math.sin(nowSec * 6) * 0.2;
        ctx.strokeStyle = `rgba(253, 224, 71, ${0.28 * pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 56 + pulse * 6, 0, Math.PI * 2);
        ctx.stroke();
        const corona = ctx.createRadialGradient(0, 0, 20, 0, 0, 74);
        corona.addColorStop(0, `rgba(34, 211, 238, ${0.22 * pulse})`);
        corona.addColorStop(0.55, `rgba(251, 191, 36, ${0.14 * pulse})`);
        corona.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(0, 0, 74, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dynamic thruster flames positioned exactly at each ship generation's exhausts
      const flicker = 0.85 + Math.sin(nowSec * 52) * 0.15;
      model.engineOffsets.forEach((eng) => {
        const flameLen = (overdriveOn ? 48 : 30) * eng.scale * flicker;
        const g = ctx.createLinearGradient(eng.x, eng.y, eng.x, eng.y + flameLen);
        g.addColorStop(0, '#FFFFFF');
        g.addColorStop(0.35, overdriveOn ? '#C084FC' : engineColor);
        g.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(eng.x - 5.5 * eng.scale, eng.y - 2);
        ctx.lineTo(eng.x, eng.y + flameLen);
        ctx.lineTo(eng.x + 5.5 * eng.scale, eng.y - 2);
        ctx.closePath();
        ctx.fill();
      });

      // Soft underglow rim behind ship for crisp AAA lighting
      const halo = ctx.createRadialGradient(0, 0, 12, 0, 0, 56);
      halo.addColorStop(0, `${engineColor}38`);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.fill();

      // Subtle cloak shimmer for Spectre MK-VI
      if (shipGen === 6) {
        ctx.globalAlpha = 0.86 + Math.sin(nowSec * 8) * 0.12;
      }

      // Draw crisp metallic SVG spacecraft sprite with live cosmetic hull finish
      if (sprite && sprite.complete && sprite.naturalWidth > 0) {
        const size = 94 + Math.min(shipGen - 1, 9) * 4.5;
        if (hullFilter !== 'none') ctx.filter = hullFilter;
        ctx.drawImage(sprite, -size * 0.5, -size * 0.5, size, size);
        ctx.filter = 'none';
      }
      ctx.globalAlpha = 1;

      // Holographic Energy Shield dome
      if (shieldOn) {
        const pulse = 0.85 + Math.sin(nowSec * 12) * 0.15;
        const r = 56 + shipGen * 2;
        const sGrad = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r);
        sGrad.addColorStop(0, 'rgba(56, 189, 248, 0.04)');
        sGrad.addColorStop(0.76, `rgba(56, 189, 248, ${0.22 * pulse})`);
        sGrad.addColorStop(1, `rgba(125, 211, 252, ${0.72 * pulse})`);
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#67E8F9';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawEnemy = (e: EnemyShip, nowSec: number) => {
      const sprite = enemySpritesRef.current[e.type];
      const isBoss = e.type === 'boss' || e.type === 'eclipseBoss';
      ctx.save();
      ctx.translate(e.x, e.y);

      if (e.cloakAlpha !== undefined && e.cloakAlpha < 1) {
        ctx.globalAlpha = clamp(e.cloakAlpha, 0.24, 1);
      }

      // Eclipse Sovereign corona ring
      if (e.type === 'eclipseBoss') {
        const pulse = 0.8 + Math.sin(nowSec * 5) * 0.2;
        ctx.strokeStyle =
          e.bossPhase === 3
            ? `rgba(244, 63, 94, ${0.55 * pulse})`
            : `rgba(253, 224, 71, ${0.42 * pulse})`;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 22 + pulse * 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Threat glow under enemy
      const gCol =
        e.type === 'eclipseBoss'
          ? 'rgba(253, 224, 71, 0.26)'
          : e.type === 'boss' || e.type === 'scout' || e.type === 'interceptor'
            ? 'rgba(244, 63, 94, 0.28)'
            : e.type === 'stealth'
              ? 'rgba(34, 211, 238, 0.3)'
              : e.type === 'bomber' || e.type === 'guardian'
                ? 'rgba(168, 85, 247, 0.28)'
                : 'rgba(251, 146, 60, 0.26)';
      const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, e.drawSize * 0.58);
      halo.addColorStop(0, gCol);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, e.drawSize * 0.58, 0, Math.PI * 2);
      ctx.fill();

      if (e.hitFlash > 0) {
        ctx.filter = 'brightness(2.4)';
      }

      if (sprite && sprite.complete && sprite.naturalWidth > 0) {
        const w = isBoss ? e.drawSize * 1.38 : e.drawSize;
        const h = e.drawSize;
        ctx.drawImage(sprite, -w * 0.5, -h * 0.5, w, h);
      }
      ctx.filter = 'none';
      ctx.globalAlpha = 1;

      // Guardian / Boss energy shield ring
      if (e.shieldHp > 0) {
        ctx.strokeStyle = `rgba(192, 132, 252, ${0.65 + Math.sin(nowSec * 9) * 0.25})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 10, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Small enemy HP bar
      if (!isBoss && e.hp < e.maxHp) {
        const bw = e.radius * 1.65;
        const pct = clamp(e.hp / e.maxHp, 0, 1);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(-bw * 0.5, -e.radius - 14, bw, 4);
        ctx.fillStyle = e.shieldHp > 0 ? '#A855F7' : '#F43F5E';
        ctx.fillRect(-bw * 0.5, -e.radius - 14, bw * pct, 4);
      }

      ctx.restore();
    };

    const drawAsteroid = (ast: Asteroid, nowSec: number) => {
      const sprite = getAsteroidSprite(ast.kind, ast.variant);
      const drawSize = ast.radius * 2.75;
      ctx.save();
      ctx.translate(ast.x, ast.y);

      // Subtle atmospheric aura for special mineral & volcanic rocks
      if (ast.kind === 'crystal' || ast.kind === 'volcanic') {
        const pulse = 0.8 + Math.sin(nowSec * 5 + ast.variant * 1.4) * 0.2;
        const glow = ctx.createRadialGradient(0, 0, ast.radius * 0.25, 0, 0, ast.radius * 1.45);
        if (ast.kind === 'crystal') {
          glow.addColorStop(0, `rgba(34, 211, 238, ${0.32 * pulse})`);
          glow.addColorStop(1, 'rgba(34, 211, 238, 0)');
        } else {
          glow.addColorStop(0, `rgba(249, 115, 22, ${0.36 * pulse})`);
          glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
        }
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, ast.radius * 1.45, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.rotate(ast.rotation);
      if (ast.hitFlash > 0) {
        ctx.filter = 'brightness(2.3)';
      }
      ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
      ctx.filter = 'none';

      // Tiny HP bar only for damaged massive/special rocks
      ctx.rotate(-ast.rotation);
      if (!ast.fragment && ast.hp < ast.maxHp && (ast.kind === 'massive' || ast.kind === 'volcanic' || ast.kind === 'crystal')) {
        const bw = ast.radius * 1.3;
        const pct = clamp(ast.hp / ast.maxHp, 0, 1);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(-bw * 0.5, -ast.radius - 11, bw, 3.5);
        ctx.fillStyle =
          ast.kind === 'crystal' ? '#22D3EE' : ast.kind === 'volcanic' ? '#FB923C' : '#94A3B8';
        ctx.fillRect(-bw * 0.5, -ast.radius - 11, bw * pct, 3.5);
      }

      ctx.restore();
    };

    const drawPickup = (p: Pickup) => {
      const color =
        p.kind === 'core' ? '#38BDF8'
          : p.kind === 'shield' ? '#818CF8'
            : p.kind === 'health' ? '#34D399'
              : p.kind === 'ammo' ? '#F59E0B'
                : '#C084FC';
      const label =
        p.kind === 'core' ? 'E'
          : p.kind === 'shield' ? 'S'
            : p.kind === 'health' ? '+'
              : p.kind === 'ammo' ? 'M'
                : 'B';
      const s = 1 + Math.sin(p.pulse) * 0.14;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(s, s);
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(12, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#03050d';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0.5);
      ctx.restore();
    };

    let rafId = 0;
    let prevMs = performance.now();

    const loop = (nowMs: number) => {
      const dt = Math.min((nowMs - prevMs) / 1000, 0.05);
      prevMs = nowMs;
      const nowSec = nowMs / 1000;

      const sim = simRef.current;
      const { width, height } = sim;
      const {
        screen: curScreen,
        levelId: curLevelId,
        activeWeapon: curWeapon,
        settings: cfg,
        progress: prog,
      } = propsRef.current;
      const level = getLevelById(curLevelId);
      const diff = DIFFICULTY_CONFIG[cfg.difficulty];
      const track = trackingRef.current;
      const shipY = height - 122;
      const isPlaying = curScreen === 'PLAYING' && !sim.completed && !sim.dead;
      const shipGen = Math.min(prog.equippedShipGen || prog.unlockedShipGen, prog.unlockedShipGen);
      const shipModel = PLAYER_SHIP_MODELS[shipGen] ?? PLAYER_SHIP_MODELS[1];
      const engineTier = prog.shipUpgrades?.engine ?? 0;
      const shieldTier = prog.shipUpgrades?.shield ?? prog.shieldTier ?? 0;
      const weaponTier = prog.shipUpgrades?.weapon ?? prog.weaponTier ?? 0;
      const moveSpeedMult = shipModel.speedMult * (1 + engineTier * 0.08);
      const weaponColorHex = resolveCosmeticWeaponColor(prog.cosmetics);

      // Consume queued HUD button power triggers
      if (isPlaying && actionQueueRef.current.activatePower) {
        triggerPower(actionQueueRef.current.activatePower);
        actionQueueRef.current.activatePower = null;
      }

      // Starfield & cosmic dust parallax
      const starMult = sim.overdriveTimer > 0 ? 2.5 : 1;
      if (curScreen !== 'PAUSED') {
        for (const s of sim.stars) {
          s.y += s.speed * starMult * dt;
          if (s.y > height + 6) {
            s.y = -6;
            s.x = Math.random() * width;
          }
        }
        for (const d of sim.dust) {
          d.x += d.vx * dt;
          d.y += d.vy * starMult * dt;
          if (d.y > height + 10) {
            d.y = -10;
            d.x = Math.random() * width;
          }
          if (d.x < -10) d.x = width + 10;
          if (d.x > width + 10) d.x = -10;
        }
      }

      if (isPlaying) {
        sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);
        sim.hitFlashTimer = Math.max(0, sim.hitFlashTimer - dt);
        sim.shieldTimer = Math.max(0, sim.shieldTimer - dt);
        sim.overdriveTimer = Math.max(0, sim.overdriveTimer - dt);
        sim.boostTimer = Math.max(0, sim.boostTimer - dt);
        sim.screenShake = Math.max(0, sim.screenShake - dt * 28);
        sim.bossIntroTimer = Math.max(0, sim.bossIntroTimer - dt);
        sim.noticeTimer = Math.max(0, sim.noticeTimer - dt);
        if (sim.noticeTimer <= 0) sim.noticeText = null;

        sim.cooldowns.shield = Math.max(0, sim.cooldowns.shield - dt);
        sim.cooldowns.plasmaBarrage = Math.max(0, sim.cooldowns.plasmaBarrage - dt);
        sim.cooldowns.overdrive = Math.max(0, sim.cooldowns.overdrive - dt);
        sim.cooldowns.missiles = Math.max(0, sim.cooldowns.missiles - dt);
        sim.cooldowns.shockwave = Math.max(0, sim.cooldowns.shockwave - dt);
        sim.cooldowns.nova = Math.max(0, sim.cooldowns.nova - dt);

        // Drain energy slowly while holding Right Open Palm shield; otherwise regen
        const palmShieldActive =
          cfg.controlMode === 'GESTURE' &&
          prog.unlockedPowers.includes('shield') &&
          track.rightOpenPalm &&
          sim.energy > 2;
        if (palmShieldActive) {
          sim.energy = Math.max(0, sim.energy - dt * 11);
        } else {
          sim.energy = Math.min(sim.maxEnergy, sim.energy + dt * 9);
        }
        sim.shield = Math.min(sim.maxShield, sim.shield + dt * 4 * (1 + shieldTier * 0.12));

        // ============ HORIZONTAL MOVEMENT (Absolute Left Palm OR Mouse/Keys) ============
        const prevX = sim.shipX;
        const minX = 62;
        const maxX = Math.max(62, width - 62);

        if (cfg.controlMode === 'GESTURE') {
          if (track.leftDetected && track.mappedLeftX !== null) {
            const rawTarget = minX + track.mappedLeftX * (maxX - minX);
            if (!sim.lastHandActive) {
              // Seamless resume: capture offset so ship never snaps/jumps when hand re-enters
              sim.handReacquireOffset = sim.shipX - rawTarget;
              sim.lastHandActive = true;
            }
            // Gently decay offset back toward zero for true 1:1 absolute mapping
            sim.handReacquireOffset *= Math.exp(-8 * dt);
            sim.shipX = clamp(rawTarget + sim.handReacquireOffset, minX, maxX);
            sim.mouseX = null;
          } else {
            // Hand disappeared: FREEZE instantly at last valid position!
            sim.lastHandActive = false;
            // Allow keyboard fallback if pressed
            if (sim.keys.left || sim.keys.right) {
              const dir = (sim.keys.right ? 1 : 0) - (sim.keys.left ? 1 : 0);
              sim.shipX = clamp(sim.shipX + dir * 560 * moveSpeedMult * dt, minX, maxX);
            }
          }
        } else {
          // Mouse & Keyboard mode: direct 1:1 mouse-like movement, zero drift!
          if (sim.keys.left || sim.keys.right) {
            const dir = (sim.keys.right ? 1 : 0) - (sim.keys.left ? 1 : 0);
            sim.shipX = clamp(sim.shipX + dir * 580 * moveSpeedMult * dt, minX, maxX);
          } else if (sim.mouseX !== null) {
            sim.shipX = clamp(sim.mouseX, minX, maxX);
          }
        }

        const instVx = dt > 0 ? (sim.shipX - prevX) / dt : 0;
        sim.shipRoll += (clamp(instVx / 1600, -0.16, 0.16) - sim.shipRoll) * Math.min(1, dt * 16);

        // Optional cosmetic thruster trail particles
        const trailKind = prog.cosmetics?.trailEffect ?? 'classic';
        if (trailKind !== 'classic' && Math.random() < (Math.abs(instVx) > 25 ? 0.65 : 0.25)) {
          const engCol = resolveCosmeticEngineColor(shipGen, prog.cosmetics);
          const tColors =
            trailKind === 'ion'
              ? [engCol, '#67E8F9']
              : trailKind === 'plasma'
                ? ['#C084FC', '#818CF8', engCol]
                : trailKind === 'starlight'
                  ? ['#FFFFFF', '#BAE6FD', '#E0E7FF']
                  : ['#FDE047', '#FB923C', '#F43F5E'];
          if (sim.particles.length < 340) {
            sim.particles.push({
              x: sim.shipX + (Math.random() - 0.5) * 26,
              y: shipY + 34,
              vx: (Math.random() - 0.5) * 24,
              vy: 110 + Math.random() * 80,
              life: 0.26 + Math.random() * 0.18,
              maxLife: 0.44,
              size: trailKind === 'starlight' ? 2.2 : 3.2,
              color: tColors[Math.floor(Math.random() * tColors.length)],
              glow: true,
            });
          }
        }

        // ============ PRIMARY FIRING ============
        const firing =
          (cfg.controlMode === 'GESTURE' && track.rightPinching) ||
          sim.keys.shoot ||
          sim.mouseDown;

        if (firing) {
          const wDef = WEAPONS[curWeapon];
          const fireFactor =
            (sim.overdriveTimer > 0 ? 0.62 : 1) * (sim.boostTimer > 0 ? 0.72 : 1);
          const dmgMult =
            shipModel.damageMult * (1 + weaponTier * 0.16) * (sim.boostTimer > 0 ? 1.35 : 1);

          if (nowMs - sim.lastShotMs >= wDef.cooldownMs * fireFactor) {
            sim.lastShotMs = nowMs;
            if (curWeapon === 'plasma') {
              sim.shotsFired += 1;
              sim.projectiles.push({
                x: sim.shipX, y: shipY - 36, vx: 0, vy: -740,
                kind: 'plasma', damage: wDef.damage * dmgMult, radius: 13, life: 2.2, trail: [],
              });
              soundEngine.playPlasma();
            } else if (curWeapon === 'missiles') {
              fireMissileSalvo();
            } else {
              // Laser bolts fire cleanly from the equipped ship's actual wing/nose muzzles (up to 5 lanes on MK-X!)
              const shots = shipModel.muzzleOffsets;
              const laneScale = shots.length >= 5 ? 1.65 : shots.length >= 3 ? 1.35 : shots.length === 2 ? 1.18 : 1;
              shots.forEach((m) => {
                sim.shotsFired += 1;
                sim.projectiles.push({
                  x: sim.shipX + m.x,
                  y: shipY + m.y,
                  vx: 0,
                  vy: -900,
                  kind: 'laser',
                  damage: (wDef.damage / laneScale) * dmgMult,
                  radius: 5,
                  life: 2.0,
                  trail: [],
                });
              });
              soundEngine.playLaser(shots.length >= 3);
            }
          }
        }

        // Spawn asteroids
        sim.asteroidTimer -= dt;
        if (sim.asteroidTimer <= 0 && sim.asteroids.length < 10) {
          sim.asteroids.push(createAsteroid(width, diff.asteroidSpeed));
          sim.asteroidTimer =
            (level.asteroidInterval * (0.8 + Math.random() * 0.45)) /
            Math.max(0.85, diff.asteroidSpeed * 0.9);
        }

        // Spawn enemies
        if (level.enemyTypes.length > 0) {
          const bossAlive = sim.enemies.some((e) => e.type === 'boss' || e.type === 'eclipseBoss');
          if (level.hasBoss && !sim.bossSpawned && sim.enemiesDestroyed >= level.targetEnemies) {
            sim.bossSpawned = true;
            sim.bossIntroTimer = 3.5;
            const bType = level.bossType ?? 'boss';
            sim.enemies.push(createEnemy(bType, width, diff.enemyHp, diff.enemyFireRate));
            soundEngine.playBossWarning();
          } else if (sim.enemies.length < (bossAlive ? 2 : 6)) {
            sim.enemyTimer -= dt;
            if (sim.enemyTimer <= 0) {
              const pool = bossAlive ? ['scout', 'interceptor'] : level.enemyTypes;
              const pick = pool[Math.floor(Math.random() * pool.length)] as EnemyType;
              sim.enemies.push(createEnemy(pick, width, diff.enemyHp, diff.enemyFireRate));
              sim.enemyTimer =
                (level.spawnInterval / diff.enemySpawnRate) *
                (bossAlive ? 2.4 : 0.8 + Math.random() * 0.45);
            }
          }
        }

        // Spawn pulsing Ion Anomalies on Sectors 8–10
        if (level.hazard === 'ion_anomalies' || level.hazard === 'eclipse_storm') {
          sim.ionTimer -= dt;
          if (sim.ionTimer <= 0 && sim.ionAnomalies.length < 3) {
            sim.ionAnomalies.push({
              x: 70 + Math.random() * Math.max(80, width - 140),
              y: -50,
              vx: (Math.random() - 0.5) * 44,
              vy: level.hazard === 'eclipse_storm' ? 92 : 72,
              radius: 28,
              hp: 45,
              maxHp: 45,
              pulse: Math.random() * Math.PI * 2,
              seed: Math.random() * Math.PI * 2,
            });
            sim.ionTimer = level.hazard === 'eclipse_storm' ? 4.4 : 6.2;
          }
        }

        // Update player projectiles
        for (let i = sim.projectiles.length - 1; i >= 0; i--) {
          const p = sim.projectiles[i];
          if (p.kind === 'missile') {
            let tx: number | null = null;
            let ty: number | null = null;
            let best = Infinity;
            for (const e of sim.enemies) {
              const d = Math.hypot(e.x - p.x, e.y - p.y);
              if (d < best) { best = d; tx = e.x; ty = e.y; }
            }
            if (tx === null) {
              for (const a of sim.asteroids) {
                const d = Math.hypot(a.x - p.x, a.y - p.y);
                if (d < best) { best = d; tx = a.x; ty = a.y; }
              }
            }
            if (tx !== null && ty !== null) {
              const ang = Math.atan2(ty - p.y, tx - p.x);
              p.vx += (Math.cos(ang) * 560 - p.vx) * Math.min(1, dt * 8);
              p.vy += (Math.sin(ang) * 560 - p.vy) * Math.min(1, dt * 8);
            }
            p.trail.push({ x: p.x, y: p.y });
            if (p.trail.length > 9) p.trail.shift();
          } else if (p.kind === 'barrage') {
            p.trail.push({ x: p.x, y: p.y });
            if (p.trail.length > 10) p.trail.shift();
          }

          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0 || p.y < -50 || p.y > height + 50 || p.x < -50 || p.x > width + 50) {
            sim.projectiles.splice(i, 1);
            continue;
          }

          let hit = false;
          for (let j = sim.enemies.length - 1; j >= 0; j--) {
            const e = sim.enemies[j];
            if (Math.hypot(p.x - e.x, p.y - e.y) <= e.radius + p.radius) {
              damageEnemy(e, p.damage);
              sim.shotsHit += 1;
              if (p.kind === 'barrage') {
                sim.waves.push({
                  x: p.x, y: p.y, radius: 6, maxRadius: 42,
                  life: 0.24, maxLife: 0.24, color: '#A855F7', width: 3.5,
                });
                spawnParticles(p.x, p.y, 16, ['#C084FC', '#60A5FA', '#E0E7FF'], 190, 3.4);
              } else {
                spawnParticles(
                  p.x, p.y,
                  p.kind === 'plasma' ? 12 : 6,
                  p.kind === 'plasma' ? ['#C084FC', '#FFFFFF'] : ['#38BDF8', '#E0F2FE'],
                  140, 2.8
                );
              }
              hit = true;
              if (e.hp <= 0) {
                sim.enemies.splice(j, 1);
                destroyEnemy(e);
              }
              break;
            }
          }
          if (hit) { sim.projectiles.splice(i, 1); continue; }

          for (let j = sim.asteroids.length - 1; j >= 0; j--) {
            const a = sim.asteroids[j];
            if (Math.hypot(p.x - a.x, p.y - a.y) <= a.radius + p.radius) {
              a.hp -= p.damage;
              a.hitFlash = 0.1;
              sim.shotsHit += 1;
              if (p.kind === 'barrage') {
                sim.waves.push({
                  x: p.x, y: p.y, radius: 6, maxRadius: 38,
                  life: 0.22, maxLife: 0.22, color: '#818CF8', width: 3,
                });
                spawnParticles(p.x, p.y, 10, ['#C084FC', '#60A5FA'], 160, 2.8);
              } else {
                spawnParticles(
                  p.x, p.y, 5,
                  a.kind === 'crystal' ? ['#67E8F9', '#E0F2FE'] : a.kind === 'volcanic' ? ['#FB923C', '#FDE047'] : ['#94A3B8', '#CBD5E1'],
                  130, 2.4
                );
              }
              hit = true;
              if (a.hp <= 0) {
                sim.asteroids.splice(j, 1);
                sim.asteroidsDestroyed += 1;
                const basePts =
                  a.fragment ? 10
                    : a.kind === 'small' ? 15
                      : a.kind === 'medium' ? 22
                        : a.kind === 'massive' ? 40
                          : a.kind === 'crystal' ? 45
                            : 50;
                const pts = Math.round(basePts * diff.scoreMult);
                sim.score += pts;

                // Shockwave ring & type-specific shards/embers
                sim.waves.push({
                  x: a.x, y: a.y, radius: a.radius * 0.4,
                  maxRadius: a.radius * (a.kind === 'volcanic' ? 3.2 : a.kind === 'massive' ? 2.6 : 2.1),
                  life: a.kind === 'massive' ? 0.44 : 0.32,
                  maxLife: a.kind === 'massive' ? 0.44 : 0.32,
                  color:
                    a.kind === 'crystal' ? '#22D3EE'
                      : a.kind === 'volcanic' ? '#F97316'
                        : '#94A3B8',
                  width: a.kind === 'volcanic' ? 5 : 3,
                });

                if (a.kind === 'crystal') {
                  spawnParticles(a.x, a.y, 20, ['#22D3EE', '#67E8F9', '#E0F2FE', '#38BDF8'], 230, 3.6);
                  spawnParticles(a.x, a.y, 12, ['#0EA5E9', '#67E8F9', '#FFFFFF'], 200, 3.2, true);
                  sim.energy = Math.min(sim.maxEnergy, sim.energy + 24);
                  dropPickup(a.x, a.y, 'core');
                } else if (a.kind === 'volcanic') {
                  spawnParticles(a.x, a.y, 28, ['#F97316', '#EF4444', '#FDE047', '#FB923C'], 260, 4.4);
                  spawnParticles(a.x, a.y, 10, ['#451A03', '#78350F', '#F97316'], 190, 3.6, true);
                  if (Math.random() < 0.65) dropPickup(a.x, a.y);
                } else {
                  const rockCount = a.fragment ? 6 : a.kind === 'massive' ? 16 : 10;
                  spawnParticles(a.x, a.y, rockCount, ['#64748B', '#475569', '#94A3B8'], 180, a.kind === 'massive' ? 4.8 : 3.2, true);
                  spawnParticles(a.x, a.y, a.fragment ? 8 : 16, ['#CBD5E1', '#FDE68A', '#FB923C'], 190, 3.1);
                  if (a.kind === 'massive' && Math.random() < 0.5) dropPickup(a.x, a.y);
                }

                sim.texts.push({
                  x: a.x, y: a.y, vy: -46, life: 0.65, maxLife: 0.65,
                  text: `+${pts}`,
                  color: a.kind === 'crystal' ? '#67E8F9' : a.kind === 'volcanic' ? '#FDBA74' : '#CBD5E1',
                });
                sim.screenShake = Math.max(sim.screenShake, a.kind === 'massive' ? 6 : a.kind === 'volcanic' ? 5 : 2.2);
                soundEngine.playExplosion(a.kind === 'massive' ? 1.55 : a.kind === 'volcanic' ? 1.35 : a.radius / 32);

                if (!a.fragment && a.kind === 'massive') {
                  for (let k = 0; k < 2; k++) {
                    sim.asteroids.push(
                      createAsteroid(width, diff.asteroidSpeed, {
                        x: a.x + (k === 0 ? -14 : 14),
                        y: a.y,
                        vx: (k === 0 ? -1 : 1) * (58 + Math.random() * 34),
                        vy: a.vy * 1.18,
                        fragment: true,
                        kind: 'small',
                      })
                    );
                  }
                }
              }
              break;
            }
          }
          if (hit) { sim.projectiles.splice(i, 1); continue; }

          // Check player projectile collisions with Ion Anomalies
          for (let j = sim.ionAnomalies.length - 1; j >= 0; j--) {
            const ion = sim.ionAnomalies[j];
            if (Math.hypot(p.x - ion.x, p.y - ion.y) <= ion.radius + p.radius) {
              ion.hp -= p.damage;
              sim.shotsHit += 1;
              spawnParticles(p.x, p.y, 7, ['#22D3EE', '#A855F7', '#FFFFFF'], 160, 2.8);
              hit = true;
              if (ion.hp <= 0) {
                sim.ionAnomalies.splice(j, 1);
                sim.score += Math.round(95 * diff.scoreMult);
                sim.energy = Math.min(sim.maxEnergy, sim.energy + 22);
                sim.waves.push({
                  x: ion.x, y: ion.y, radius: 10, maxRadius: 86,
                  life: 0.36, maxLife: 0.36, color: '#22D3EE', width: 4, clearBullets: true,
                });
                sim.texts.push({
                  x: ion.x, y: ion.y, vy: -46, life: 0.72, maxLife: 0.72,
                  text: 'RIFT CLEARED +22E', color: '#67E8F9',
                });
                soundEngine.playShockwave();
              }
              break;
            }
          }
          if (hit) sim.projectiles.splice(i, 1);
        }

        // Update Ion Anomalies
        for (let i = sim.ionAnomalies.length - 1; i >= 0; i--) {
          const ion = sim.ionAnomalies[i];
          ion.pulse += dt * 5;
          ion.x += (ion.vx + Math.sin(ion.pulse * 0.6 + ion.seed) * 28) * dt;
          ion.y += ion.vy * dt;
          if (ion.x < ion.radius + 16 || ion.x > width - ion.radius - 16) ion.vx *= -1;
          if (ion.y > height + ion.radius + 40) {
            sim.ionAnomalies.splice(i, 1);
            continue;
          }
          if (Math.hypot(ion.x - sim.shipX, ion.y - shipY) <= ion.radius + 24) {
            sim.ionAnomalies.splice(i, 1);
            damagePlayer(20, ion.x, ion.y);
          }
        }

        // Update asteroids
        for (let i = sim.asteroids.length - 1; i >= 0; i--) {
          const a = sim.asteroids[i];
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.rotation += a.rotSpeed * dt;
          a.hitFlash = Math.max(0, a.hitFlash - dt);
          if (a.x < a.radius && a.vx < 0) a.vx *= -1;
          if (a.x > width - a.radius && a.vx > 0) a.vx *= -1;
          if (a.y > height + a.radius + 50) { sim.asteroids.splice(i, 1); continue; }
          if (Math.hypot(a.x - sim.shipX, a.y - shipY) <= a.radius * 0.8 + 26) {
            sim.asteroids.splice(i, 1);
            damagePlayer(a.fragment ? 10 : 18, a.x, a.y);
          }
        }

        // Update enemies
        for (let i = sim.enemies.length - 1; i >= 0; i--) {
          const e = sim.enemies[i];
          e.phaseTimer += dt;
          e.hitFlash = Math.max(0, e.hitFlash - dt);

          if (e.y < e.targetY) e.y += e.vy * dt;
          else if (e.type === 'scout' || e.type === 'interceptor') {
            e.x += Math.sin(e.phaseTimer * 2.6 + e.seed) * 130 * dt;
          } else if (e.type === 'stealth') {
            e.x += Math.sin(e.phaseTimer * 2.1 + e.seed) * 165 * dt;
            e.cloakAlpha = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(e.phaseTimer * 2.4 + e.seed));
          } else if (e.type === 'boss') {
            e.bossPhase = e.hp / e.maxHp < 0.5 ? 2 : 1;
            const spd = e.bossPhase === 2 ? 120 : 72;
            e.x += Math.sin(e.phaseTimer * (e.bossPhase === 2 ? 1.1 : 0.72)) * spd * dt;
            e.x = clamp(e.x, 145, width - 145);
          } else if (e.type === 'eclipseBoss') {
            const hpPct = e.hp / e.maxHp;
            e.bossPhase = hpPct < 0.33 ? 3 : hpPct < 0.66 ? 2 : 1;
            const spd = e.bossPhase === 3 ? 165 : e.bossPhase === 2 ? 132 : 82;
            e.x += Math.sin(e.phaseTimer * (e.bossPhase === 3 ? 1.35 : 0.85)) * spd * dt;
            e.x = clamp(e.x, 165, width - 165);
            e.cloakAlpha =
              e.bossPhase === 2
                ? 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(e.phaseTimer * 3.0))
                : 1;
          } else {
            e.x += e.vx * dt;
            if (e.x < e.radius + 40 || e.x > width - e.radius - 40) e.vx *= -1;
          }
          e.x = clamp(e.x, e.radius + 24, width - e.radius - 24);

          e.fireTimer -= dt;
          if (e.fireTimer <= 0 && e.y > 20) {
            const aim = Math.atan2(shipY - e.y, sim.shipX - e.x);
            if (e.type === 'scout' || e.type === 'interceptor') {
              [-0.08, 0.08].forEach((off) => {
                sim.enemyBullets.push({
                  x: e.x, y: e.y + 22,
                  vx: Math.cos(aim + off) * 235, vy: Math.sin(aim + off) * 235,
                  radius: 5, damage: 10, color: '#FB7185',
                });
              });
              e.fireTimer = 2.0 / diff.enemyFireRate;
            } else if (e.type === 'stealth') {
              [-0.14, 0.14].forEach((off) => {
                sim.enemyBullets.push({
                  x: e.x, y: e.y + 24,
                  vx: Math.cos(aim + off) * 290, vy: Math.sin(aim + off) * 290,
                  radius: 5.5, damage: 13, color: '#22D3EE',
                });
              });
              e.fireTimer = 1.65 / diff.enemyFireRate;
            } else if (e.type === 'bomber') {
              [-0.36, 0, 0.36].forEach((off) => {
                sim.enemyBullets.push({
                  x: e.x, y: e.y + 28,
                  vx: Math.sin(off) * 210, vy: Math.cos(off) * 210,
                  radius: 7, damage: 14, color: '#FB923C',
                });
              });
              e.fireTimer = 2.5 / diff.enemyFireRate;
            } else if (e.type === 'destroyer' || e.type === 'guardian') {
              [-0.24, 0, 0.24].forEach((off) => {
                sim.enemyBullets.push({
                  x: e.x, y: e.y + 32,
                  vx: Math.cos(aim + off) * 255, vy: Math.sin(aim + off) * 255,
                  radius: 7, damage: 15, color: e.type === 'guardian' ? '#C084FC' : '#FB923C',
                });
              });
              e.fireTimer = 2.2 / diff.enemyFireRate;
            } else if (e.type === 'boss') {
              const count = e.bossPhase === 2 ? 7 : 5;
              const spread = e.bossPhase === 2 ? 1.0 : 0.78;
              for (let k = 0; k < count; k++) {
                const off = -spread * 0.5 + (spread / (count - 1)) * k;
                sim.enemyBullets.push({
                  x: e.x, y: e.y + 46,
                  vx: Math.cos(aim + off) * 250, vy: Math.sin(aim + off) * 250,
                  radius: 8, damage: 15, color: e.bossPhase === 2 ? '#F43F5E' : '#FB923C',
                });
              }
              e.fireTimer = (e.bossPhase === 2 ? 1.35 : 1.8) / diff.enemyFireRate;
            } else if (e.type === 'eclipseBoss') {
              if (e.bossPhase === 1) {
                for (let k = 0; k < 6; k++) {
                  const off = -0.7 + (1.4 / 5) * k;
                  sim.enemyBullets.push({
                    x: e.x, y: e.y + 52,
                    vx: Math.cos(aim + off) * 265, vy: Math.sin(aim + off) * 265,
                    radius: 8, damage: 15, color: '#FDE047',
                  });
                }
                e.fireTimer = 1.55 / diff.enemyFireRate;
              } else if (e.bossPhase === 2) {
                // Orbiting radial eclipse ring burst
                const count = 10;
                for (let k = 0; k < count; k++) {
                  const ang = e.phaseTimer * 1.4 + (k * Math.PI * 2) / count;
                  sim.enemyBullets.push({
                    x: e.x, y: e.y + 12,
                    vx: Math.cos(ang) * 225, vy: Math.sin(ang) * 225,
                    radius: 7.5, damage: 14, color: '#A855F7',
                  });
                }
                e.fireTimer = 1.38 / diff.enemyFireRate;
              } else {
                // Phase 3: Supernova fan + twin plasma spirals
                for (let k = 0; k < 8; k++) {
                  const off = -0.95 + (1.9 / 7) * k;
                  sim.enemyBullets.push({
                    x: e.x, y: e.y + 54,
                    vx: Math.cos(aim + off) * 290, vy: Math.sin(aim + off) * 290,
                    radius: 8.5, damage: 16, color: '#F43F5E',
                  });
                }
                [-1, 1].forEach((s) => {
                  const ang = e.phaseTimer * 3.8 * s;
                  sim.enemyBullets.push({
                    x: e.x, y: e.y + 20,
                    vx: Math.cos(ang) * 260, vy: Math.sin(ang) * 260,
                    radius: 8, damage: 15, color: '#FDE047',
                  });
                });
                e.fireTimer = 1.05 / diff.enemyFireRate;
              }
            }
          }

          if (Math.hypot(e.x - sim.shipX, e.y - shipY) <= e.radius * 0.78 + 26) {
            damagePlayer(20, e.x, e.y);
            if (e.type !== 'boss' && e.type !== 'eclipseBoss') { sim.enemies.splice(i, 1); destroyEnemy(e); }
          }
        }

        // Update enemy bullets
        for (let i = sim.enemyBullets.length - 1; i >= 0; i--) {
          const b = sim.enemyBullets[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.y > height + 30 || b.y < -30 || b.x < -30 || b.x > width + 30) {
            sim.enemyBullets.splice(i, 1);
            continue;
          }
          if (Math.hypot(b.x - sim.shipX, b.y - shipY) <= b.radius + 24) {
            sim.enemyBullets.splice(i, 1);
            damagePlayer(b.damage, b.x, b.y);
          }
        }

        // Update pickups
        for (let i = sim.pickups.length - 1; i >= 0; i--) {
          const pk = sim.pickups[i];
          pk.y += pk.vy * dt;
          pk.pulse += dt * 6;
          pk.life -= dt;
          if (pk.life <= 0 || pk.y > height + 30) { sim.pickups.splice(i, 1); continue; }
          if (Math.hypot(pk.x - sim.shipX, pk.y - shipY) <= 50) {
            sim.pickups.splice(i, 1);
            soundEngine.playPickup();
            sim.waves.push({
              x: pk.x, y: pk.y, radius: 6, maxRadius: 46,
              life: 0.28, maxLife: 0.28,
              color: pk.kind === 'core' ? '#38BDF8' : pk.kind === 'shield' ? '#818CF8' : pk.kind === 'health' ? '#34D399' : '#F59E0B',
              width: 2.5,
            });
            if (pk.kind === 'core') {
              sim.coresCollected += 5;
              sim.energy = Math.min(sim.maxEnergy, sim.energy + 18);
              sim.texts.push({ x: pk.x, y: pk.y, vy: -40, life: 0.7, maxLife: 0.7, text: '+5 CORE', color: '#38BDF8' });
            } else if (pk.kind === 'shield') {
              sim.shield = sim.maxShield;
              sim.energy = Math.min(sim.maxEnergy, sim.energy + 25);
              sim.texts.push({ x: pk.x, y: pk.y, vy: -40, life: 0.7, maxLife: 0.7, text: 'SHIELD FULL', color: '#818CF8' });
            } else if (pk.kind === 'health') {
              sim.hp = Math.min(sim.maxHp, sim.hp + 28);
              sim.texts.push({ x: pk.x, y: pk.y, vy: -40, life: 0.7, maxLife: 0.7, text: '+28 HULL', color: '#34D399' });
            } else if (pk.kind === 'ammo') {
              sim.missileAmmo += 8;
              sim.texts.push({ x: pk.x, y: pk.y, vy: -40, life: 0.7, maxLife: 0.7, text: '+8 MISSILES', color: '#F59E0B' });
            } else {
              sim.boostTimer = 7;
              sim.texts.push({ x: pk.x, y: pk.y, vy: -40, life: 0.7, maxLife: 0.7, text: 'WEAPON BOOST', color: '#C084FC' });
            }
          }
        }

        // Level complete check
        const asteroidsDone = sim.asteroidsDestroyed >= level.targetAsteroids;
        const enemiesDone = sim.enemiesDestroyed >= level.targetEnemies;
        const bossDone = !level.hasBoss || sim.bossDefeated;
        if (asteroidsDone && enemiesDone && bossDone && !sim.completed) {
          sim.completed = true;
          soundEngine.playLevelComplete();
          const newW = level.unlockWeapons.filter((w) => !prog.unlockedWeapons.includes(w));
          const newP = level.unlockPowers.filter((p) => !prog.unlockedPowers.includes(p));
          const newGen = level.unlockShipGen > prog.unlockedShipGen ? level.unlockShipGen : null;
          propsRef.current.onLevelComplete({
            levelId: level.id,
            levelName: level.name,
            score: sim.score,
            enemiesDestroyed: sim.enemiesDestroyed,
            asteroidsDestroyed: sim.asteroidsDestroyed,
            shotsFired: sim.shotsFired,
            shotsHit: sim.shotsHit,
            accuracy:
              sim.shotsFired > 0
                ? Math.min(100, Math.round((sim.shotsHit / sim.shotsFired) * 100))
                : 100,
            coresEarned: level.coreReward + sim.coresCollected,
            newlyUnlockedShipGen: newGen,
            newlyUnlockedWeapons: newW,
            newlyUnlockedPowers: newP,
            campaignComplete: level.id === 10,
          });
        }
      }

      // Allow testing movement cleanly during CALIBRATION screen!
      if (curScreen === 'CALIBRATION') {
        const minX = 62;
        const maxX = Math.max(62, width - 62);
        if (cfg.controlMode === 'GESTURE' && track.leftDetected && track.mappedLeftX !== null) {
          sim.shipX = clamp(minX + track.mappedLeftX * (maxX - minX), minX, maxX);
        } else if (sim.mouseX !== null) {
          sim.shipX = clamp(sim.mouseX, minX, maxX);
        }
      }

      // Update wave rings
      for (let i = sim.waves.length - 1; i >= 0; i--) {
        const w = sim.waves[i];
        if (curScreen !== 'PAUSED') {
          w.life -= dt;
          w.radius = 12 + (w.maxRadius - 12) * (1 - w.life / w.maxLife);
          if (w.clearBullets) {
            for (let b = sim.enemyBullets.length - 1; b >= 0; b--) {
              if (Math.hypot(sim.enemyBullets[b].x - w.x, sim.enemyBullets[b].y - w.y) <= w.radius) {
                sim.enemyBullets.splice(b, 1);
              }
            }
          }
          if (w.damageEnemies) {
            for (let j = sim.enemies.length - 1; j >= 0; j--) {
              const e = sim.enemies[j];
              if (Math.abs(Math.hypot(e.x - w.x, e.y - w.y) - w.radius) < 46) {
                damageEnemy(e, w.damageEnemies * dt * 2.5);
                if (e.hp <= 0) { sim.enemies.splice(j, 1); destroyEnemy(e); }
              }
            }
          }
        }
        if (w.life <= 0) sim.waves.splice(i, 1);
      }

      if (curScreen !== 'PAUSED') {
        for (let i = sim.particles.length - 1; i >= 0; i--) {
          const p = sim.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.96;
          p.vy *= 0.96;
          if (p.rot !== undefined && p.vrot !== undefined) {
            p.rot += p.vrot * dt;
          }
          p.life -= dt;
          if (p.life <= 0) sim.particles.splice(i, 1);
        }
        for (let i = sim.texts.length - 1; i >= 0; i--) {
          const t = sim.texts[i];
          t.y += t.vy * dt;
          t.life -= dt;
          if (t.life <= 0) sim.texts.splice(i, 1);
        }
      }

      // ==================== RENDERING ====================
      ctx.save();
      ctx.fillStyle = '#03050d';
      ctx.fillRect(0, 0, width, height);

      const bgImg = backdropCacheRef.current[level.backdrop];
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        const ia = bgImg.naturalWidth / bgImg.naturalHeight;
        const ca = width / height;
        let dw = width, dh = height, dx = 0, dy = 0;
        if (ca > ia) {
          dh = width / ia;
          dy = (height - dh) * (level.hasBoss ? 0.1 : 0.5);
        } else {
          dw = height * ia;
          dx = (width - dw) * 0.5;
        }
        ctx.globalAlpha = 0.78;
        ctx.drawImage(bgImg, dx, dy, dw, dh);
        ctx.globalAlpha = 1;
      }

      const scrim = ctx.createRadialGradient(
        width * 0.5, height * 0.5, width * 0.12,
        width * 0.5, height * 0.5, Math.max(width, height) * 0.78
      );
      scrim.addColorStop(0, 'rgba(3, 6, 18, 0.2)');
      scrim.addColorStop(1, 'rgba(3, 5, 13, 0.72)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, width, height);

      if (sim.screenShake > 0) {
        ctx.translate(
          (Math.random() - 0.5) * sim.screenShake * 1.3,
          (Math.random() - 0.5) * sim.screenShake * 1.3
        );
      }

      // Distant shaded planet & cosmic dust parallax for environmental depth
      ctx.save();
      const driftY = Math.sin(nowSec * 0.06) * 14;
      const planetX = level.hasBoss ? width * 0.84 : width * 0.16;
      const planetY = level.hasBoss ? height * 0.24 + driftY : height * 0.26 + driftY;
      const planetR = Math.min(width, height) * (level.hasBoss ? 0.15 : 0.11);

      const pAtmos = ctx.createRadialGradient(
        planetX, planetY, planetR * 0.72,
        planetX, planetY, planetR * 1.48
      );
      pAtmos.addColorStop(
        0,
        level.id >= 5
          ? 'rgba(244, 63, 94, 0.22)'
          : level.id >= 3
            ? 'rgba(168, 85, 247, 0.22)'
            : 'rgba(56, 189, 248, 0.2)'
      );
      pAtmos.addColorStop(1, 'rgba(3, 5, 13, 0)');
      ctx.fillStyle = pAtmos;
      ctx.beginPath();
      ctx.arc(planetX, planetY, planetR * 1.48, 0, Math.PI * 2);
      ctx.fill();

      const pBody = ctx.createRadialGradient(
        planetX - planetR * 0.42,
        planetY - planetR * 0.36,
        planetR * 0.08,
        planetX + planetR * 0.2,
        planetY + planetR * 0.2,
        planetR * 1.15
      );
      if (level.id >= 5) {
        pBody.addColorStop(0, '#9F1239');
        pBody.addColorStop(0.5, '#3B0714');
        pBody.addColorStop(1, '#09030A');
      } else if (level.id >= 3) {
        pBody.addColorStop(0, '#6D28D9');
        pBody.addColorStop(0.45, '#1E1B4B');
        pBody.addColorStop(1, '#060512');
      } else {
        pBody.addColorStop(0, '#0E7490');
        pBody.addColorStop(0.48, '#0F172A');
        pBody.addColorStop(1, '#03050D');
      }
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = pBody;
      ctx.beginPath();
      ctx.arc(planetX, planetY, planetR, 0, Math.PI * 2);
      ctx.fill();

      // Subtle tilted planetary ring on sectors 2 & 4
      if (level.id === 2 || level.id === 4) {
        ctx.save();
        ctx.translate(planetX, planetY);
        ctx.rotate(-0.28);
        ctx.strokeStyle =
          level.id === 4 ? 'rgba(192, 132, 252, 0.28)' : 'rgba(125, 211, 252, 0.26)';
        ctx.lineWidth = planetR * 0.14;
        ctx.beginPath();
        ctx.ellipse(0, 0, planetR * 1.65, planetR * 0.28, 0, 0.12, Math.PI - 0.12);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      for (const s of sim.stars) {
        ctx.globalAlpha = s.alpha * (0.65 + 0.35 * Math.sin(nowSec * 2.5 + s.phase));
        ctx.fillStyle = s.tint;
        if (sim.overdriveTimer > 0 && s.size > 1.3) ctx.fillRect(s.x, s.y - 10, s.size * 0.7, 16);
        else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Parallax cosmic dust motes
      for (const d of sim.dust) {
        ctx.globalAlpha = d.alpha;
        ctx.fillStyle = level.id >= 3 ? '#C4B5FD' : '#93C5FD';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const pk of sim.pickups) drawPickup(pk);
      for (const a of sim.asteroids) drawAsteroid(a, nowSec);

      // Render Ion Anomaly Rift Hazards (Sectors 8–10)
      for (const ion of sim.ionAnomalies) {
        const pulse = 0.8 + Math.sin(ion.pulse) * 0.2;
        ctx.save();
        ctx.translate(ion.x, ion.y);
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, ion.radius * 1.45);
        grad.addColorStop(0, `rgba(224, 242, 254, ${0.85 * pulse})`);
        grad.addColorStop(0.35, `rgba(34, 211, 238, ${0.65 * pulse})`);
        grad.addColorStop(0.7, `rgba(168, 85, 247, ${0.38 * pulse})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, ion.radius * 1.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(103, 232, 249, ${0.8 * pulse})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, ion.radius * (0.78 + pulse * 0.16), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Projectiles
      for (const p of sim.projectiles) {
        ctx.save();
        if (p.kind === 'barrage') {
          if (p.trail.length > 1) {
            ctx.strokeStyle = 'rgba(168, 85, 247, 0.55)';
            ctx.lineWidth = 8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            p.trail.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
            ctx.stroke();
            ctx.strokeStyle = 'rgba(96, 165, 250, 0.8)';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            p.trail.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
            ctx.stroke();
          }
          const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 1.9);
          g.addColorStop(0, '#FFFFFF');
          g.addColorStop(0.28, '#93C5FD');
          g.addColorStop(0.62, '#A855F7');
          g.addColorStop(1, 'rgba(88, 28, 135, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 1.9, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'plasma') {
          const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 1.6);
          g.addColorStop(0, '#FFFFFF');
          g.addColorStop(0.4, '#C084FC');
          g.addColorStop(1, 'rgba(168, 85, 247, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 1.6, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'missile') {
          if (p.trail.length > 1) {
            ctx.strokeStyle = 'rgba(251, 146, 60, 0.6)';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            p.trail.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
            ctx.stroke();
          }
          ctx.fillStyle = '#FBBF24';
          ctx.shadowColor = '#F59E0B';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.shadowColor = weaponColorHex;
          ctx.shadowBlur = 12;
          ctx.strokeStyle = weaponColorHex;
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x, p.y + 24);
          ctx.stroke();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y + 2);
          ctx.lineTo(p.x, p.y + 20);
          ctx.stroke();
        }
        ctx.restore();
      }

      for (const e of sim.enemies) drawEnemy(e, nowSec);

      for (const b of sim.enemyBullets) {
        ctx.save();
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 10;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (!sim.dead) {
        const isMenu =
          curScreen === 'MAIN_MENU' ||
          curScreen === 'CONTROL_SELECT' ||
          curScreen === 'AUDIO_CALIBRATION' ||
          curScreen === 'LEVEL_SELECT' ||
          curScreen === 'ARMORY' ||
          curScreen === 'HOW_TO_PLAY' ||
          curScreen === 'SETTINGS' ||
          curScreen === 'UPGRADE_SHOWCASE';
        const sx = isMenu ? width * 0.5 + Math.sin(nowSec * 0.85) * 26 : sim.shipX;
        const sy = isMenu ? height - 102 : shipY;
        const shieldVisual =
          sim.shieldTimer > 0 ||
          (isPlaying &&
            cfg.controlMode === 'GESTURE' &&
            prog.unlockedPowers.includes('shield') &&
            track.rightOpenPalm &&
            sim.energy > 2);
        drawPlayerShip(
          sx, sy,
          isMenu ? Math.cos(nowSec * 0.85) * 0.08 : sim.shipRoll,
          shipGen, nowSec, isMenu ? 0 : sim.invulnTimer,
          shieldVisual, sim.overdriveTimer > 0 || isMenu
        );
      }

      for (const w of sim.waves) {
        const alpha = Math.max(0, w.life / w.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = w.color;
        ctx.lineWidth = w.width * alpha;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const p of sim.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (p.shard) {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot ?? 0);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          const s = p.size * (0.45 + 0.55 * alpha);
          ctx.moveTo(-s, -s * 0.5);
          ctx.lineTo(s * 0.8, -s * 0.3);
          ctx.lineTo(s * 0.4, s * 0.85);
          ctx.lineTo(-s * 0.65, s * 0.5);
          ctx.closePath();
          ctx.fill();
        } else {
          if (p.glow) { ctx.shadowColor = p.color; ctx.shadowBlur = 10; }
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.35 + 0.65 * alpha), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      for (const t of sim.texts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
      }

      if (sim.hitFlashTimer > 0) {
        ctx.fillStyle = `rgba(244, 63, 94, ${sim.hitFlashTimer * 0.45})`;
        ctx.fillRect(0, 0, width, height);
      }

      ctx.restore();

      if (nowMs - sim.lastHudPush > 75) {
        sim.lastHudPush = nowMs;
        const boss = sim.enemies.find((e) => e.type === 'boss' || e.type === 'eclipseBoss');
        const shieldOn =
          sim.shieldTimer > 0 ||
          (cfg.controlMode === 'GESTURE' &&
            prog.unlockedPowers.includes('shield') &&
            track.rightOpenPalm &&
            sim.energy > 2);
        propsRef.current.onHudUpdate({
          hp: Math.round(sim.hp),
          maxHp: sim.maxHp,
          shield: Math.round(sim.shield),
          maxShield: sim.maxShield,
          energy: Math.round(sim.energy),
          maxEnergy: sim.maxEnergy,
          score: sim.score,
          levelId: level.id,
          shipGen,
          asteroidsDestroyed: sim.asteroidsDestroyed,
          targetAsteroids: level.targetAsteroids,
          enemiesDestroyed: sim.enemiesDestroyed,
          targetEnemies: level.targetEnemies,
          activeWeapon: curWeapon,
          missileAmmo: sim.missileAmmo,
          shieldActive: shieldOn,
          shieldTimeLeft: sim.shieldTimer,
          overdriveActive: sim.overdriveTimer > 0,
          boostActive: sim.boostTimer > 0,
          cooldowns: { ...sim.cooldowns },
          boss: boss
            ? {
                name:
                  level.bossName ??
                  (boss.type === 'eclipseBoss' ? 'ECLIPSE SOVEREIGN' : 'VOID TITAN'),
                hp: Math.max(0, Math.round(boss.hp)),
                maxHp: boss.maxHp,
                phase: boss.bossPhase,
              }
            : null,
          bossIntroActive: sim.bossIntroTimer > 0,
          activeNotice: sim.noticeText,
        });
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('contextmenu', onContextMenu);
    };
  }, [actionQueueRef, trackingRef]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 block w-full h-full cursor-crosshair"
      aria-label="NEBULA: THE LAST FRONTIER playfield"
    />
  );
}
