import type { EnemyType, ShipCosmetics } from '../types/game';

/**
 * Generates crisp, high-detail metallic SVG data URIs for all 10 unique player spacecraft
 * (Aether MK-I through Eclipse MK-X) and all enemy spacecraft including Stealth Raiders
 * and the three-phase Eclipse Sovereign dreadnought.
 */

export interface ShipStats {
  armour: number; // 1..100 display + gameplay scaling
  speed: number; // 1..100
  weapon: number; // 1..100
  shield: number; // 1..100
  energyEff: number; // 1..100 (special ability efficiency)
}

export interface ShipModelMeta {
  level: number;
  name: string;
  code: string;
  role: string;
  shipClass: 'Interceptor' | 'Assault' | 'Stealth' | 'Heavy' | 'Energy' | 'Experimental' | 'Legendary';
  accent: string;
  engineColor: string;
  wingSpan: number;
  stats: ShipStats;
  evasionChance: number; // 0..0.24 passive dodge/phase mitigation
  speedMult: number; // movement speed factor
  hpBonus: number;
  shieldBonus: number;
  damageMult: number;
  energyCostMult: number; // lower = better efficiency
  cooldownMult: number; // lower = faster cooldowns
  specialTrait: string;
  strength: string;
  weakness: string;
  engineOffsets: Array<{ x: number; y: number; scale: number }>;
  muzzleOffsets: Array<{ x: number; y: number }>;
  highlights: string[];
}

export const PLAYER_SHIP_MODELS: Record<number, ShipModelMeta> = {
  1: {
    level: 1,
    name: 'AETHER MK-I',
    code: 'AF-01',
    role: 'Compact Silver Interceptor',
    shipClass: 'Interceptor',
    accent: '#38BDF8',
    engineColor: '#38BDF8',
    wingSpan: 76,
    stats: { armour: 48, speed: 78, weapon: 46, shield: 45, energyEff: 58 },
    evasionChance: 0.08,
    speedMult: 1.08,
    hpBonus: 0,
    shieldBonus: 0,
    damageMult: 1.0,
    energyCostMult: 1.0,
    cooldownMult: 1.0,
    specialTrait: 'Agile Frame — Nimble dodging & quick turn response.',
    strength: 'High mobility & low hitbox profile',
    weakness: 'Light starter armour plating',
    engineOffsets: [{ x: 0, y: 31, scale: 1.0 }],
    muzzleOffsets: [{ x: 0, y: -36 }],
    highlights: ['Silver Titanium Hull', 'Blue Ion Thruster', 'Starter Laser Array'],
  },
  2: {
    level: 2,
    name: 'AETHER MK-II',
    code: 'AF-02',
    role: 'Reinforced Twin-Engine Fighter',
    shipClass: 'Assault',
    accent: '#60A5FA',
    engineColor: '#22D3EE',
    wingSpan: 88,
    stats: { armour: 60, speed: 70, weapon: 58, shield: 58, energyEff: 60 },
    evasionChance: 0.05,
    speedMult: 1.02,
    hpBonus: 14,
    shieldBonus: 14,
    damageMult: 1.08,
    energyCostMult: 0.96,
    cooldownMult: 0.98,
    specialTrait: 'Twin Link — Dual laser wing pods for wide lane coverage.',
    strength: 'Balanced armour, shield, and twin lasers',
    weakness: 'Slightly slower than MK-I',
    engineOffsets: [
      { x: -12, y: 32, scale: 0.85 },
      { x: 12, y: 32, scale: 0.85 },
    ],
    muzzleOffsets: [
      { x: -17, y: -22 },
      { x: 17, y: -22 },
    ],
    highlights: ['Reinforced Wing Armour', 'Twin Afterburners', 'Improved Laser System'],
  },
  3: {
    level: 3,
    name: 'PHANTOM MK-III',
    code: 'PF-03',
    role: 'Dark Stealth Plasma Fighter',
    shipClass: 'Stealth',
    accent: '#A855F7',
    engineColor: '#C084FC',
    wingSpan: 98,
    stats: { armour: 52, speed: 86, weapon: 66, shield: 54, energyEff: 72 },
    evasionChance: 0.14,
    speedMult: 1.15,
    hpBonus: 6,
    shieldBonus: 8,
    damageMult: 1.14,
    energyCostMult: 0.9,
    cooldownMult: 0.93,
    specialTrait: 'Phase Drift — 14% evasion against incoming enemy bolts.',
    strength: 'High speed, angular agility & plasma punch',
    weakness: 'Lighter hull than assault gunships',
    engineOffsets: [
      { x: -15, y: 31, scale: 0.82 },
      { x: 15, y: 31, scale: 0.82 },
    ],
    muzzleOffsets: [
      { x: -24, y: -16 },
      { x: 0, y: -38 },
      { x: 24, y: -16 },
    ],
    highlights: ['Dark Stealth Composite', 'Forward-Swept Blades', 'Purple Plasma Weapons'],
  },
  4: {
    level: 4,
    name: 'TITAN MK-IV',
    code: 'TF-04',
    role: 'Heavy Combat Spacecraft',
    shipClass: 'Heavy',
    accent: '#06B6D4',
    engineColor: '#38BDF8',
    wingSpan: 112,
    stats: { armour: 84, speed: 56, weapon: 72, shield: 82, energyEff: 62 },
    evasionChance: 0.02,
    speedMult: 0.92,
    hpBonus: 38,
    shieldBonus: 36,
    damageMult: 1.2,
    energyCostMult: 0.94,
    cooldownMult: 0.95,
    specialTrait: 'Bastion Core — Heavy reactive hull & advanced shield dome.',
    strength: 'Massive durability & quad-cannon firepower',
    weakness: 'Slower lateral acceleration',
    engineOffsets: [
      { x: -26, y: 30, scale: 0.72 },
      { x: -9, y: 35, scale: 0.9 },
      { x: 9, y: 35, scale: 0.9 },
      { x: 26, y: 30, scale: 0.72 },
    ],
    muzzleOffsets: [
      { x: -30, y: -10 },
      { x: -14, y: -30 },
      { x: 14, y: -30 },
      { x: 30, y: -10 },
    ],
    highlights: ['Heavy Reactive Plating', 'Quad Vector Engines', 'Advanced Shield Generators'],
  },
  5: {
    level: 5,
    name: 'NOVA MK-V',
    code: 'NV-05',
    role: 'Premium Energy Fighter',
    shipClass: 'Energy',
    accent: '#22D3EE',
    engineColor: '#67E8F9',
    wingSpan: 120,
    stats: { armour: 66, speed: 78, weapon: 78, shield: 74, energyEff: 86 },
    evasionChance: 0.08,
    speedMult: 1.07,
    hpBonus: 22,
    shieldBonus: 26,
    damageMult: 1.24,
    energyCostMult: 0.82,
    cooldownMult: 0.85,
    specialTrait: 'Arc Conduit — Special abilities cost 18% less energy.',
    strength: 'Superior special ability uptime & cyan core',
    weakness: 'Moderate hull compared to heavy gunships',
    engineOffsets: [
      { x: -32, y: 26, scale: 0.7 },
      { x: -13, y: 36, scale: 1.0 },
      { x: 0, y: 40, scale: 1.15 },
      { x: 13, y: 36, scale: 1.0 },
      { x: 32, y: 26, scale: 0.7 },
    ],
    muzzleOffsets: [
      { x: -38, y: -8 },
      { x: -18, y: -28 },
      { x: 0, y: -42 },
      { x: 18, y: -28 },
      { x: 38, y: -8 },
    ],
    highlights: ['Obsidian-Chrome Hull', 'Cyan Energy Core', 'Detached Energy Wings'],
  },
  6: {
    level: 6,
    name: 'SPECTRE MK-VI',
    code: 'SP-06',
    role: 'Advanced Stealth Interceptor',
    shipClass: 'Stealth',
    accent: '#818CF8',
    engineColor: '#A5B4FC',
    wingSpan: 112,
    stats: { armour: 58, speed: 94, weapon: 76, shield: 66, energyEff: 78 },
    evasionChance: 0.22,
    speedMult: 1.24,
    hpBonus: 18,
    shieldBonus: 18,
    damageMult: 1.28,
    energyCostMult: 0.86,
    cooldownMult: 0.86,
    specialTrait: 'Active Cloak — 22% bolt evasion & translucent phase shimmer.',
    strength: 'Fastest thruster acceleration & top evasion',
    weakness: 'Low raw armour if caught unshielded',
    engineOffsets: [
      { x: -18, y: 34, scale: 0.78 },
      { x: 18, y: 34, scale: 0.78 },
    ],
    muzzleOffsets: [
      { x: -20, y: -32 },
      { x: 0, y: -42 },
      { x: 20, y: -32 },
    ],
    highlights: ['Cloaking Shimmer Hull', 'Precision Plasma Lances', 'Twin Recessed Ion Slits'],
  },
  7: {
    level: 7,
    name: 'VANGUARD MK-VII',
    code: 'VG-07',
    role: 'Heavy Assault Dreadnought',
    shipClass: 'Heavy',
    accent: '#F59E0B',
    engineColor: '#FB923C',
    wingSpan: 128,
    stats: { armour: 96, speed: 54, weapon: 84, shield: 90, energyEff: 66 },
    evasionChance: 0.02,
    speedMult: 0.9,
    hpBonus: 62,
    shieldBonus: 54,
    damageMult: 1.36,
    energyCostMult: 0.9,
    cooldownMult: 0.9,
    specialTrait: 'Siege Armour — Highest hull durability & twin rotary prows.',
    strength: 'Near-indestructible hull & triple cannon volley',
    weakness: 'Heaviest frame, slowest lateral drift',
    engineOffsets: [
      { x: -30, y: 34, scale: 0.85 },
      { x: -10, y: 36, scale: 0.95 },
      { x: 10, y: 36, scale: 0.95 },
      { x: 30, y: 34, scale: 0.85 },
    ],
    muzzleOffsets: [
      { x: -32, y: -22 },
      { x: -14, y: -36 },
      { x: 14, y: -36 },
      { x: 32, y: -22 },
    ],
    highlights: ['Twin-Prow Siege Armour', 'Quad Heavy Thrusters', 'Multi-Weapon Rotary Pods'],
  },
  8: {
    level: 8,
    name: 'CELESTIAL MK-VIII',
    code: 'CL-08',
    role: 'Energy-Wing Seraph Craft',
    shipClass: 'Energy',
    accent: '#38BDF8',
    engineColor: '#67E8F9',
    wingSpan: 132,
    stats: { armour: 70, speed: 84, weapon: 86, shield: 84, energyEff: 95 },
    evasionChance: 0.11,
    speedMult: 1.12,
    hpBonus: 32,
    shieldBonus: 42,
    damageMult: 1.38,
    energyCostMult: 0.74,
    cooldownMult: 0.78,
    specialTrait: 'Halo Reactor — 26% cheaper specials & rapid energy regen.',
    strength: 'Unmatched special ability frequency & radiant wings',
    weakness: 'Lower brute hull than Vanguard MK-VII',
    engineOffsets: [
      { x: -24, y: 32, scale: 0.8 },
      { x: 0, y: 39, scale: 1.2 },
      { x: 24, y: 32, scale: 0.8 },
    ],
    muzzleOffsets: [
      { x: -26, y: -20 },
      { x: 0, y: -44 },
      { x: 26, y: -20 },
    ],
    highlights: ['Arched Solar Energy Wings', 'Orbiting Reactor Halo', 'High-Speed Energy Lances'],
  },
  9: {
    level: 9,
    name: 'OMEGA MK-IX',
    code: 'OM-09',
    role: 'Experimental Adaptive Interceptor',
    shipClass: 'Experimental',
    accent: '#E879F9',
    engineColor: '#F0ABFC',
    wingSpan: 134,
    stats: { armour: 78, speed: 90, weapon: 93, shield: 84, energyEff: 90 },
    evasionChance: 0.15,
    speedMult: 1.18,
    hpBonus: 44,
    shieldBonus: 44,
    damageMult: 1.46,
    energyCostMult: 0.78,
    cooldownMult: 0.8,
    specialTrait: 'Adaptive Core — Overcharged quad-split fire & 15% evasion.',
    strength: 'Near-max offense & aggressive X-wing agility',
    weakness: 'Demands aggressive positioning to shine',
    engineOffsets: [
      { x: -34, y: 28, scale: 0.76 },
      { x: -14, y: 37, scale: 1.0 },
      { x: 14, y: 37, scale: 1.0 },
      { x: 34, y: 28, scale: 0.76 },
    ],
    muzzleOffsets: [
      { x: -36, y: -14 },
      { x: -15, y: -34 },
      { x: 15, y: -34 },
      { x: 36, y: -14 },
    ],
    highlights: ['Articulated X-Blade Wings', 'Singularity Core', 'Adaptive Weapon Pods'],
  },
  10: {
    level: 10,
    name: 'ECLIPSE MK-X',
    code: 'EC-10',
    role: 'Legendary Sovereign Fighter',
    shipClass: 'Legendary',
    accent: '#FBBF24',
    engineColor: '#22D3EE',
    wingSpan: 146,
    stats: { armour: 94, speed: 92, weapon: 100, shield: 96, energyEff: 96 },
    evasionChance: 0.16,
    speedMult: 1.2,
    hpBonus: 58,
    shieldBonus: 60,
    damageMult: 1.58,
    energyCostMult: 0.72,
    cooldownMult: 0.74,
    specialTrait: 'Eclipse Corona — Ultimate 5-lane fire, 6 engines & golden-cyan aura.',
    strength: 'Legendary black-chrome chassis & peak all-round stats',
    weakness: 'Earned only by mastering the outer frontier',
    engineOffsets: [
      { x: -42, y: 26, scale: 0.68 },
      { x: -24, y: 34, scale: 0.86 },
      { x: -9, y: 40, scale: 1.08 },
      { x: 9, y: 40, scale: 1.08 },
      { x: 24, y: 34, scale: 0.86 },
      { x: 42, y: 26, scale: 0.68 },
    ],
    muzzleOffsets: [
      { x: -44, y: -10 },
      { x: -22, y: -30 },
      { x: 0, y: -46 },
      { x: 22, y: -30 },
      { x: 44, y: -10 },
    ],
    highlights: ['Obsidian-Chrome Sovereign Hull', 'Illuminated Eclipse Wings', 'Six Energy Engines'],
  },
};

export function resolveCosmeticEngineColor(
  gen: number,
  cosmetics?: ShipCosmetics
): string {
  const model = PLAYER_SHIP_MODELS[gen] ?? PLAYER_SHIP_MODELS[1];
  switch (cosmetics?.engineGlow) {
    case 'cyan':
      return '#22D3EE';
    case 'violet':
      return '#C084FC';
    case 'crimson':
      return '#FB7185';
    case 'emerald':
      return '#34D399';
    case 'gold':
      return '#FBBF24';
    default:
      return model.engineColor;
  }
}

export function resolveCosmeticWeaponColor(
  cosmetics?: ShipCosmetics
): string {
  switch (cosmetics?.weaponColor) {
    case 'cyan':
      return '#38BDF8';
    case 'purple':
      return '#A855F7';
    case 'amber':
      return '#F59E0B';
    case 'crimson':
      return '#F43F5E';
    case 'emerald':
      return '#34D399';
    default:
      return '#38BDF8';
  }
}

export function resolveCosmeticWingLight(
  gen: number,
  cosmetics?: ShipCosmetics
): string | null {
  const model = PLAYER_SHIP_MODELS[gen] ?? PLAYER_SHIP_MODELS[1];
  switch (cosmetics?.wingLighting) {
    case 'cyan':
      return '#67E8F9';
    case 'violet':
      return '#C084FC';
    case 'gold':
      return '#FDE047';
    case 'off':
      return null;
    default:
      return model.accent;
  }
}

function getHullFilterCss(cosmetics?: ShipCosmetics): string {
  switch (cosmetics?.hullFinish) {
    case 'obsidian':
      return 'brightness(0.76) contrast(1.28)';
    case 'stealth':
      return 'brightness(0.62) saturate(0.55) contrast(1.18)';
    case 'titanium':
      return 'brightness(1.18) saturate(0.72) contrast(1.06)';
    case 'gold':
      return 'sepia(0.55) saturate(1.55) brightness(1.08)';
    default:
      return 'none';
  }
}

export { getHullFilterCss };

export function getPlayerShipSvg(gen: number, cosmetics?: ShipCosmetics): string {
  const eng = resolveCosmeticEngineColor(gen, cosmetics);
  const wingLight = resolveCosmeticWingLight(gen, cosmetics) ?? 'transparent';

  let raw: string;
  switch (gen) {
    case 1:
      raw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="m1hull" x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stop-color="#f8fafc"/>
            <stop offset="35%" stop-color="#cbd5e1"/>
            <stop offset="70%" stop-color="#64748b"/>
            <stop offset="100%" stop-color="#1e293b"/>
          </linearGradient>
          <linearGradient id="m1dark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#475569"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
          <linearGradient id="m1glass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#e0f2fe"/>
            <stop offset="30%" stop-color="#38bdf8"/>
            <stop offset="100%" stop-color="#0c4a6e"/>
          </linearGradient>
        </defs>
        <polygon points="94,142 74,178 96,170 100,154" fill="url(#m1dark)" stroke="${wingLight}" stroke-width="1.2"/>
        <polygon points="126,142 146,178 124,170 120,154" fill="url(#m1dark)" stroke="${wingLight}" stroke-width="1.2"/>
        <polygon points="96,86 38,144 46,158 92,140" fill="url(#m1hull)" stroke="#0f172a" stroke-width="1.5"/>
        <polygon points="124,86 182,144 174,158 128,140" fill="url(#m1hull)" stroke="#0f172a" stroke-width="1.5"/>
        <polygon points="88,100 50,140 58,146 90,122" fill="${wingLight}" opacity="0.82"/>
        <polygon points="132,100 170,140 162,146 130,122" fill="${wingLight}" opacity="0.82"/>
        <rect x="44" y="122" width="5" height="32" rx="2" fill="#334155" stroke="${wingLight}" stroke-width="1"/>
        <rect x="171" y="122" width="5" height="32" rx="2" fill="#334155" stroke="${wingLight}" stroke-width="1"/>
        <path d="M110,20 L124,58 L130,108 L126,162 L118,176 L102,176 L94,162 L90,108 L96,58 Z" fill="url(#m1hull)" stroke="#e2e8f0" stroke-width="1.2"/>
        <path d="M110,24 L116,66 L116,152 L104,152 L104,66 Z" fill="#94a3b8" opacity="0.45"/>
        <ellipse cx="110" cy="84" rx="10" ry="23" fill="url(#m1glass)" stroke="#bae6fd" stroke-width="1.4"/>
        <path d="M105,68 Q108,82 106,96" stroke="#ffffff" stroke-width="2" fill="none" opacity="0.7" stroke-linecap="round"/>
        <rect x="99" y="170" width="22" height="10" rx="3" fill="#0f172a" stroke="${eng}" stroke-width="1.5"/>
        <ellipse cx="110" cy="179" rx="9" ry="4" fill="${eng}"/>
        <circle cx="110" cy="126" r="5" fill="#0c4a6e" stroke="${eng}" stroke-width="1.5"/>
        <circle cx="110" cy="126" r="2.5" fill="#bae6fd"/>
      </svg>`;
      break;

    case 2:
      raw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="m2hull" x1="0" y1="0" x2="1" y2="0.6">
            <stop offset="0%" stop-color="#f8fafc"/>
            <stop offset="40%" stop-color="#94a3b8"/>
            <stop offset="78%" stop-color="#475569"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
          <linearGradient id="m2plate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1e40af"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
          <linearGradient id="m2glass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#e0f2fe"/>
            <stop offset="45%" stop-color="#0284c7"/>
            <stop offset="100%" stop-color="#082f49"/>
          </linearGradient>
        </defs>
        <polygon points="88,76 24,132 22,158 56,162 88,144" fill="url(#m2hull)" stroke="#0f172a" stroke-width="1.5"/>
        <polygon points="132,76 196,132 198,158 164,162 132,144" fill="url(#m2hull)" stroke="#0f172a" stroke-width="1.5"/>
        <polygon points="88,92 40,136 46,150 86,132" fill="url(#m2plate)" stroke="${wingLight}" stroke-width="1.2"/>
        <polygon points="132,92 180,136 174,150 134,132" fill="url(#m2plate)" stroke="${wingLight}" stroke-width="1.2"/>
        <rect x="64" y="68" width="12" height="58" rx="4" fill="#334155" stroke="${wingLight}" stroke-width="1.2"/>
        <rect x="144" y="68" width="12" height="58" rx="4" fill="#334155" stroke="${wingLight}" stroke-width="1.2"/>
        <rect x="67" y="54" width="6" height="16" rx="2" fill="${wingLight}"/>
        <rect x="147" y="54" width="6" height="16" rx="2" fill="${wingLight}"/>
        <circle cx="36" cy="144" r="6" fill="#0c4a6e" stroke="${wingLight}" stroke-width="2"/>
        <circle cx="184" cy="144" r="6" fill="#0c4a6e" stroke="${wingLight}" stroke-width="2"/>
        <polygon points="94,48 70,74 92,74" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.2"/>
        <polygon points="126,48 150,74 128,74" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.2"/>
        <rect x="78" y="138" width="22" height="42" rx="5" fill="#1e293b" stroke="${eng}" stroke-width="1.4"/>
        <rect x="120" y="138" width="22" height="42" rx="5" fill="#1e293b" stroke="${eng}" stroke-width="1.4"/>
        <ellipse cx="89" cy="180" rx="8" ry="4" fill="${eng}"/>
        <ellipse cx="131" cy="180" rx="8" ry="4" fill="${eng}"/>
        <path d="M110,16 L128,52 L134,116 L124,162 L96,162 L86,116 L92,52 Z" fill="url(#m2hull)" stroke="#e2e8f0" stroke-width="1.3"/>
        <ellipse cx="110" cy="82" rx="11" ry="22" fill="url(#m2glass)" stroke="#bae6fd" stroke-width="1.5"/>
        <path d="M105,66 Q107,80 105,94" stroke="#ffffff" stroke-width="2.2" fill="none" opacity="0.72" stroke-linecap="round"/>
      </svg>`;
      break;

    case 3:
      raw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="m3hull" x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stop-color="#475569"/>
            <stop offset="42%" stop-color="#1e1b4b"/>
            <stop offset="85%" stop-color="#0f172a"/>
            <stop offset="100%" stop-color="#020617"/>
          </linearGradient>
          <linearGradient id="m3glass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f5d0fe"/>
            <stop offset="40%" stop-color="#a855f7"/>
            <stop offset="100%" stop-color="#3b0764"/>
          </linearGradient>
        </defs>
        <polygon points="90,116 18,74 34,114 54,154 94,148" fill="url(#m3hull)" stroke="${wingLight}" stroke-width="1.6"/>
        <polygon points="130,116 202,74 186,114 166,154 126,148" fill="url(#m3hull)" stroke="${wingLight}" stroke-width="1.6"/>
        <polygon points="92,148 54,186 82,180 96,162" fill="#0f172a" stroke="${wingLight}" stroke-width="1.3"/>
        <polygon points="128,148 166,186 138,180 124,162" fill="#0f172a" stroke="${wingLight}" stroke-width="1.3"/>
        <path d="M84,122 L30,88 L46,118 L84,136" fill="none" stroke="${wingLight}" stroke-width="2.4"/>
        <path d="M136,122 L190,88 L174,118 L136,136" fill="none" stroke="${wingLight}" stroke-width="2.4"/>
        <path d="M52,62 L62,76 L62,126 L48,126 L48,76 Z" fill="#1e1b4b" stroke="${wingLight}" stroke-width="1.2"/>
        <path d="M168,62 L172,76 L172,126 L158,126 L158,76 Z" fill="#1e1b4b" stroke="${wingLight}" stroke-width="1.2"/>
        <polygon points="110,14 128,60 138,118 128,176 92,176 82,118 92,60" fill="url(#m3hull)" stroke="#94a3b8" stroke-width="1.3"/>
        <rect x="76" y="160" width="20" height="20" rx="3" fill="#090d16" stroke="${eng}" stroke-width="1.5"/>
        <rect x="124" y="160" width="20" height="20" rx="3" fill="#090d16" stroke="${eng}" stroke-width="1.5"/>
        <ellipse cx="86" cy="180" rx="7" ry="3.5" fill="${eng}"/>
        <ellipse cx="134" cy="180" rx="7" ry="3.5" fill="${eng}"/>
        <polygon points="110,54 122,82 118,110 102,110 98,82" fill="url(#m3glass)" stroke="#f0abfc" stroke-width="1.4"/>
        <circle cx="110" cy="134" r="9" fill="#3b0764" stroke="${wingLight}" stroke-width="1.8"/>
        <circle cx="110" cy="134" r="4.5" fill="#fae8ff"/>
      </svg>`;
      break;

    case 4:
      raw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="m4hull" x1="0" y1="0" x2="1" y2="0.7">
            <stop offset="0%" stop-color="#e2e8f0"/>
            <stop offset="30%" stop-color="#64748b"/>
            <stop offset="70%" stop-color="#1e293b"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
        </defs>
        <polygon points="80,58 14,106 10,148 34,168 82,158" fill="url(#m4hull)" stroke="${wingLight}" stroke-width="1.6"/>
        <polygon points="140,58 206,106 210,148 186,168 138,158" fill="url(#m4hull)" stroke="${wingLight}" stroke-width="1.6"/>
        <rect x="44" y="108" width="22" height="64" rx="5" fill="#0f172a" stroke="${eng}" stroke-width="1.6"/>
        <rect x="154" y="108" width="22" height="64" rx="5" fill="#0f172a" stroke="${eng}" stroke-width="1.6"/>
        <ellipse cx="55" cy="172" rx="8" ry="3.5" fill="${eng}"/>
        <ellipse cx="165" cy="172" rx="8" ry="3.5" fill="${eng}"/>
        <rect x="30" y="74" width="9" height="44" rx="2" fill="#334155" stroke="${wingLight}" stroke-width="1.2"/>
        <rect x="181" y="74" width="9" height="44" rx="2" fill="#334155" stroke="${wingLight}" stroke-width="1.2"/>
        <rect x="74" y="42" width="10" height="42" rx="2" fill="#475569" stroke="${wingLight}" stroke-width="1.2"/>
        <rect x="136" y="42" width="10" height="42" rx="2" fill="#475569" stroke="${wingLight}" stroke-width="1.2"/>
        <polygon points="110,18 142,48 148,136 132,182 88,182 72,136 78,48" fill="url(#m4hull)" stroke="#cbd5e1" stroke-width="1.5"/>
        <polygon points="110,36 132,66 132,102 110,82 88,102 88,66" fill="#0f172a" stroke="${wingLight}" stroke-width="1.4"/>
        <rect x="84" y="168" width="22" height="18" rx="3" fill="#020617" stroke="${eng}" stroke-width="1.5"/>
        <rect x="114" y="168" width="22" height="18" rx="3" fill="#020617" stroke="${eng}" stroke-width="1.5"/>
        <ellipse cx="95" cy="186" rx="8" ry="3.5" fill="${eng}"/>
        <ellipse cx="125" cy="186" rx="8" ry="3.5" fill="${eng}"/>
        <polygon points="110,50 124,72 120,96 100,96 96,72" fill="#06b6d4" stroke="#ecfeff" stroke-width="1.5"/>
        <circle cx="110" cy="128" r="16" fill="#083344" stroke="${wingLight}" stroke-width="2.4"/>
        <circle cx="110" cy="128" r="7" fill="${eng}"/>
      </svg>`;
      break;

    case 5:
      raw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="m5chrome" x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stop-color="#f8fafc"/>
            <stop offset="22%" stop-color="#334155"/>
            <stop offset="50%" stop-color="#020617"/>
            <stop offset="78%" stop-color="#475569"/>
            <stop offset="100%" stop-color="#e2e8f0"/>
          </linearGradient>
        </defs>
        <polygon points="62,92 8,62 18,108 6,144 48,162 72,126" fill="${wingLight}" opacity="0.24" stroke="${wingLight}" stroke-width="2"/>
        <polygon points="158,92 212,62 202,108 214,144 172,162 148,126" fill="${wingLight}" opacity="0.24" stroke="${wingLight}" stroke-width="2"/>
        <line x1="68" y1="108" x2="18" y2="78" stroke="${wingLight}" stroke-width="2.2"/>
        <line x1="152" y1="108" x2="202" y2="78" stroke="${wingLight}" stroke-width="2.2"/>
        <polygon points="66,78 44,104 42,166 56,174 66,146" fill="url(#m5chrome)" stroke="${wingLight}" stroke-width="1.5"/>
        <polygon points="154,78 176,104 178,166 164,174 154,146" fill="url(#m5chrome)" stroke="${wingLight}" stroke-width="1.5"/>
        <polygon points="110,10 126,48 144,102 138,162 122,190 98,190 82,162 76,102 94,48" fill="url(#m5chrome)" stroke="${wingLight}" stroke-width="1.7"/>
        <circle cx="110" cy="126" r="18" fill="#083344" stroke="${wingLight}" stroke-width="2.5"/>
        <circle cx="110" cy="126" r="11" fill="${eng}"/>
        <circle cx="110" cy="126" r="5" fill="#ffffff"/>
        <polygon points="110,56 122,78 116,102 104,102 98,78" fill="#020617" stroke="${wingLight}" stroke-width="1.6"/>
        <ellipse cx="110" cy="191" rx="10" ry="4" fill="${eng}"/>
        <ellipse cx="86" cy="183" rx="6" ry="3" fill="${eng}"/>
        <ellipse cx="134" cy="183" rx="6" ry="3" fill="${eng}"/>
      </svg>`;
      break;

    case 6:
      // SPECTRE MK-VI: Sleek twin-prong diamond stealth craft with cloaking shimmer edges
      raw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="m6hull" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#312e81"/>
            <stop offset="45%" stop-color="#0f172a"/>
            <stop offset="100%" stop-color="#020617"/>
          </linearGradient>
          <linearGradient id="m6cloak" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${wingLight}" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#1e1b4b" stop-opacity="0.1"/>
          </linearGradient>
        </defs>
        <!-- Translucent cloaking wing field -->
        <polygon points="110,6 210,126 178,162 110,130 42,162 10,126" fill="url(#m6cloak)" stroke="${wingLight}" stroke-width="1.4" stroke-dasharray="6 4"/>
        <!-- Inner swept diamond stealth chassis -->
        <polygon points="110,14 146,88 188,136 148,158 110,138 72,158 32,136 74,88" fill="url(#m6hull)" stroke="#6366f1" stroke-width="1.8"/>
        <!-- Twin forward needle precision lances -->
        <polygon points="84,42 90,104 78,108 74,56" fill="#1e293b" stroke="${wingLight}" stroke-width="1.3"/>
        <polygon points="136,42 130,104 142,108 146,56" fill="#1e293b" stroke="${wingLight}" stroke-width="1.3"/>
        <circle cx="80" cy="44" r="3" fill="${eng}"/>
        <circle cx="140" cy="44" r="3" fill="${eng}"/>
        <!-- Rear split rudder tails -->
        <polygon points="88,142 64,192 94,174" fill="#090d16" stroke="${wingLight}" stroke-width="1.3"/>
        <polygon points="132,142 156,192 126,174" fill="#090d16" stroke="${wingLight}" stroke-width="1.3"/>
        <!-- Faceted dorsal spine -->
        <polygon points="110,18 122,74 110,164 98,74" fill="#1e293b" stroke="#94a3b8" stroke-width="1.2"/>
        <!-- Narrow visor slit canopy -->
        <polygon points="110,56 119,78 110,98 101,78" fill="#818cf8" stroke="#e0e7ff" stroke-width="1.2"/>
        <!-- Recessed ion engine slits -->
        <rect x="78" y="168" width="18" height="7" rx="2" fill="${eng}"/>
        <rect x="124" y="168" width="18" height="7" rx="2" fill="${eng}"/>
      </svg>`;
      break;

    case 7:
      // VANGUARD MK-VII: Brutalist twin-prow heavy siege gunship
      raw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="m7hull" x1="0" y1="0" x2="1" y2="0.6">
            <stop offset="0%" stop-color="#cbd5e1"/>
            <stop offset="30%" stop-color="#475569"/>
            <stop offset="75%" stop-color="#1e293b"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
        </defs>
        <!-- Wide brutalist armored sponsons -->
        <polygon points="62,48 16,86 12,158 58,176 74,148" fill="url(#m7hull)" stroke="${wingLight}" stroke-width="1.8"/>
        <polygon points="158,48 204,86 208,158 162,176 146,148" fill="url(#m7hull)" stroke="${wingLight}" stroke-width="1.8"/>
        <!-- Dual armored forward siege prows (distinct flat-nose twin-hull silhouette!) -->
        <polygon points="66,22 94,22 98,166 64,172 56,82" fill="url(#m7hull)" stroke="#e2e8f0" stroke-width="1.5"/>
        <polygon points="154,22 126,22 122,166 156,172 164,82" fill="url(#m7hull)" stroke="#e2e8f0" stroke-width="1.5"/>
        <!-- Heavy center armored bridge -->
        <rect x="86" y="64" width="48" height="106" rx="6" fill="#0f172a" stroke="${wingLight}" stroke-width="2"/>
        <!-- Tri-barrel side artillery pods -->
        <rect x="26" y="48" width="12" height="62" rx="3" fill="#334155" stroke="${wingLight}" stroke-width="1.3"/>
        <rect x="182" y="48" width="12" height="62" rx="3" fill="#334155" stroke="${wingLight}" stroke-width="1.3"/>
        <!-- Hazard armor stripes -->
        <path d="M62,44 L94,44 M126,44 L158,44" stroke="${wingLight}" stroke-width="4"/>
        <!-- Reinforced cockpit -->
        <rect x="96" y="76" width="28" height="30" rx="5" fill="#f59e0b" opacity="0.88" stroke="#fef3c7" stroke-width="1.6"/>
        <!-- Armored reactor core -->
        <polygon points="110,122 124,136 110,150 96,136" fill="#451a03" stroke="${eng}" stroke-width="2.2"/>
        <circle cx="110" cy="136" r="5" fill="#fef3c7"/>
        <!-- 4 chunk box thrusters -->
        <rect x="38" y="168" width="22" height="14" rx="3" fill="${eng}"/>
        <rect x="82" y="172" width="20" height="15" rx="3" fill="${eng}"/>
        <rect x="118" y="172" width="20" height="15" rx="3" fill="${eng}"/>
        <rect x="160" y="168" width="22" height="14" rx="3" fill="${eng}"/>
      </svg>`;
      break;

    case 8:
      // CELESTIAL MK-VIII: Arched seraphic energy wings + orbiting halo reactor
      raw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="m8hull" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f8fafc"/>
            <stop offset="48%" stop-color="#bae6fd"/>
            <stop offset="100%" stop-color="#0c4a6e"/>
          </linearGradient>
          <linearGradient id="m8wing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${wingLight}" stop-opacity="0.78"/>
            <stop offset="100%" stop-color="#6366f1" stop-opacity="0.22"/>
          </linearGradient>
        </defs>
        <!-- Orbiting halo ring -->
        <circle cx="110" cy="118" r="54" fill="none" stroke="${wingLight}" stroke-width="2.2" stroke-dasharray="14 8" opacity="0.75"/>
        <!-- Sweeping curved seraphic energy wings -->
        <path d="M96,94 Q42,40 8,78 Q38,108 82,126 Q34,132 18,166 Q58,158 92,140 Z" fill="url(#m8wing)" stroke="${wingLight}" stroke-width="1.8"/>
        <path d="M124,94 Q178,40 212,78 Q182,108 138,126 Q186,132 202,166 Q162,158 128,140 Z" fill="url(#m8wing)" stroke="${wingLight}" stroke-width="1.8"/>
        <!-- Sleek sculpted pearl-azure fuselage -->
        <path d="M110,12 Q128,62 132,122 Q124,174 110,192 Q96,174 88,122 Q92,62 110,12 Z" fill="url(#m8hull)" stroke="#ffffff" stroke-width="1.5"/>
        <!-- Wing emitter lances -->
        <polygon points="56,56 64,62 56,112 50,112" fill="#e0f2fe" stroke="${wingLight}" stroke-width="1.2"/>
        <polygon points="164,56 156,62 164,112 170,112" fill="#e0f2fe" stroke="${wingLight}" stroke-width="1.2"/>
        <!-- Radiant crystalline core -->
        <circle cx="110" cy="118" r="19" fill="#082f49" stroke="${wingLight}" stroke-width="2.6"/>
        <polygon points="110,102 122,118 110,134 98,118" fill="${eng}"/>
        <circle cx="110" cy="118" r="5" fill="#ffffff"/>
        <!-- Canopy -->
        <ellipse cx="110" cy="68" rx="9" ry="20" fill="#0284c7" stroke="#f0f9ff" stroke-width="1.5"/>
        <!-- Triple engine halos -->
        <ellipse cx="64" cy="160" rx="7" ry="3.5" fill="${eng}"/>
        <ellipse cx="110" cy="193" rx="11" ry="4.5" fill="${eng}"/>
        <ellipse cx="156" cy="160" rx="7" ry="3.5" fill="${eng}"/>
      </svg>`;
      break;

    case 9:
      // OMEGA MK-IX: Experimental X-wing predator with articulated pods & singularity core
      raw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="m9hull" x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stop-color="#f5d0fe"/>
            <stop offset="28%" stop-color="#4c1d95"/>
            <stop offset="68%" stop-color="#0f172a"/>
            <stop offset="100%" stop-color="#e879f9"/>
          </linearGradient>
        </defs>
        <!-- Four articulated X-blade wings -->
        <polygon points="94,96 22,36 42,84 88,118" fill="url(#m9hull)" stroke="${wingLight}" stroke-width="1.8"/>
        <polygon points="126,96 198,36 178,84 132,118" fill="url(#m9hull)" stroke="${wingLight}" stroke-width="1.8"/>
        <polygon points="94,132 16,172 48,186 98,154" fill="url(#m9hull)" stroke="${wingLight}" stroke-width="1.8"/>
        <polygon points="126,132 204,172 172,186 122,154" fill="url(#m9hull)" stroke="${wingLight}" stroke-width="1.8"/>
        <!-- Floating adaptive shoulder weapon pods -->
        <polygon points="36,72 52,58 58,128 38,136" fill="#090d16" stroke="${wingLight}" stroke-width="1.6"/>
        <polygon points="184,72 168,58 162,128 182,136" fill="#090d16" stroke="${wingLight}" stroke-width="1.6"/>
        <circle cx="44" cy="68" r="4.5" fill="${eng}"/>
        <circle cx="176" cy="68" r="4.5" fill="${eng}"/>
        <!-- Razor Omega center chassis -->
        <polygon points="110,10 132,58 136,144 118,192 102,192 84,144 88,58" fill="#090d16" stroke="#f0abfc" stroke-width="1.9"/>
        <!-- Singularity reactor -->
        <circle cx="110" cy="118" r="21" fill="#3b0764" stroke="${wingLight}" stroke-width="2.6"/>
        <circle cx="110" cy="118" r="12" fill="${eng}"/>
        <circle cx="110" cy="118" r="6" fill="#020617" stroke="#ffffff" stroke-width="1.6"/>
        <!-- Angular elite visor -->
        <polygon points="110,42 122,72 110,92 98,72" fill="#e879f9" stroke="#ffffff" stroke-width="1.5"/>
        <!-- Quad vector nozzles -->
        <ellipse cx="48" cy="184" rx="7" ry="3.5" fill="${eng}"/>
        <ellipse cx="88" cy="190" rx="8" ry="4" fill="${eng}"/>
        <ellipse cx="132" cy="190" rx="8" ry="4" fill="${eng}"/>
        <ellipse cx="172" cy="184" rx="7" ry="3.5" fill="${eng}"/>
      </svg>`;
      break;

    default:
      // ECLIPSE MK-X: Legendary black & chrome sovereign final spacecraft with illuminated wings & corona
      raw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="m10hull" x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stop-color="#f8fafc"/>
            <stop offset="18%" stop-color="#1e293b"/>
            <stop offset="48%" stop-color="#020617"/>
            <stop offset="78%" stop-color="#334155"/>
            <stop offset="100%" stop-color="#fde68a"/>
          </linearGradient>
          <linearGradient id="m10wing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${wingLight}" stop-opacity="0.9"/>
            <stop offset="50%" stop-color="${eng}" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#0f172a" stop-opacity="0.15"/>
          </linearGradient>
        </defs>
        <!-- Outer Sovereign Eclipse Corona Ring -->
        <circle cx="110" cy="122" r="72" fill="none" stroke="#fbbf24" stroke-width="2" stroke-dasharray="22 8" opacity="0.72"/>
        <circle cx="110" cy="122" r="60" fill="none" stroke="${eng}" stroke-width="1.4" opacity="0.65"/>
        <!-- Segmented Illuminated Phoenix/Eclipse Wings -->
        <polygon points="88,76 4,48 22,96 2,126 38,148 16,174 74,158 92,132" fill="url(#m10wing)" stroke="#fbbf24" stroke-width="2"/>
        <polygon points="132,76 216,48 198,96 218,126 182,148 204,174 146,158 128,132" fill="url(#m10wing)" stroke="#fbbf24" stroke-width="2"/>
        <!-- Black & Chrome Armored Sub-Wings -->
        <polygon points="86,88 30,104 34,162 66,174 88,144" fill="url(#m10hull)" stroke="${wingLight}" stroke-width="1.8"/>
        <polygon points="134,88 190,104 186,162 154,174 132,144" fill="url(#m10hull)" stroke="${wingLight}" stroke-width="1.8"/>
        <!-- Crown Ultimate Weapon Spires -->
        <polygon points="56,34 66,56 60,118 48,118" fill="#020617" stroke="#fde68a" stroke-width="1.6"/>
        <polygon points="164,34 154,56 160,118 172,118" fill="#020617" stroke="#fde68a" stroke-width="1.6"/>
        <polygon points="110,4 128,44 142,112 134,182 118,200 102,200 86,182 78,112 92,44" fill="url(#m10hull)" stroke="#fde68a" stroke-width="2.1"/>
        <!-- Liquid Chrome Dorsal Trim -->
        <polygon points="110,12 118,58 110,82 102,58" fill="#f8fafc"/>
        <!-- Legendary Eclipse Singularity Core -->
        <circle cx="110" cy="122" r="24" fill="#020617" stroke="#fbbf24" stroke-width="3"/>
        <circle cx="110" cy="122" r="16" fill="${eng}" opacity="0.88"/>
        <circle cx="110" cy="122" r="9" fill="#020617"/>
        <circle cx="110" cy="122" r="4.5" fill="#fef3c7"/>
        <!-- Sovereign Cockpit -->
        <polygon points="110,50 124,74 116,96 104,96 96,74" fill="#020617" stroke="${wingLight}" stroke-width="1.8"/>
        <polygon points="110,55 117,73 110,88 103,73" fill="${eng}"/>
        <!-- 6 Energy Thruster Nozzles -->
        <ellipse cx="44" cy="166" rx="5.5" ry="3" fill="${eng}"/>
        <ellipse cx="68" cy="176" rx="6.5" ry="3.2" fill="#fbbf24"/>
        <ellipse cx="96" cy="198" rx="7.5" ry="4" fill="${eng}"/>
        <ellipse cx="124" cy="198" rx="7.5" ry="4" fill="${eng}"/>
        <ellipse cx="152" cy="176" rx="6.5" ry="3.2" fill="#fbbf24"/>
        <ellipse cx="176" cy="166" rx="5.5" ry="3" fill="${eng}"/>
      </svg>`;
      break;
  }

  return raw;
}

export function getEnemyShipSvg(type: EnemyType): string {
  switch (type) {
    case 'scout':
    case 'interceptor':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">
        <defs>
          <linearGradient id="erav" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#334155"/>
            <stop offset="50%" stop-color="#1f1722"/>
            <stop offset="100%" stop-color="#450a0a"/>
          </linearGradient>
        </defs>
        <polygon points="90,152 104,96 164,52 142,110 114,126" fill="url(#erav)" stroke="#f43f5e" stroke-width="1.8"/>
        <polygon points="90,152 76,96 16,52 38,110 66,126" fill="url(#erav)" stroke="#f43f5e" stroke-width="1.8"/>
        <rect x="64" y="24" width="16" height="32" rx="3" fill="#0f172a" stroke="#fb7185" stroke-width="1.5"/>
        <rect x="100" y="24" width="16" height="32" rx="3" fill="#0f172a" stroke="#fb7185" stroke-width="1.5"/>
        <ellipse cx="72" cy="24" rx="6" ry="3.5" fill="#fb7185"/>
        <ellipse cx="108" cy="24" rx="6" ry="3.5" fill="#fb7185"/>
        <polygon points="90,162 112,84 102,42 90,54 78,42 68,84" fill="#1e293b" stroke="#fb7185" stroke-width="1.5"/>
        <polygon points="90,122 98,96 90,82 82,96" fill="#f43f5e" stroke="#fecdd3" stroke-width="1.2"/>
        <rect x="52" y="106" width="5" height="28" fill="#fb7185"/>
        <rect x="123" y="106" width="5" height="28" fill="#fb7185"/>
      </svg>`;

    case 'stealth':
      // GHOST RAIDER: Sleek phasing indigo-teal stealth assassin
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 180">
        <defs>
          <linearGradient id="esth" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#312e81"/>
            <stop offset="50%" stop-color="#0f172a"/>
            <stop offset="100%" stop-color="#1e1b4b"/>
          </linearGradient>
        </defs>
        <polygon points="95,164 176,66 130,36 95,78 60,36 14,66" fill="url(#esth)" stroke="#818cf8" stroke-width="2" stroke-dasharray="8 4"/>
        <polygon points="95,148 122,92 95,48 68,92" fill="#090d16" stroke="#22d3ee" stroke-width="1.6"/>
        <polygon points="95,126 104,96 95,82 86,96" fill="#22d3ee" stroke="#ecfeff" stroke-width="1.1"/>
        <ellipse cx="70" cy="40" rx="6" ry="3" fill="#818cf8"/>
        <ellipse cx="120" cy="40" rx="6" ry="3" fill="#818cf8"/>
      </svg>`;

    case 'bomber':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 180">
        <defs>
          <linearGradient id="ebom" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#3b0764"/>
            <stop offset="55%" stop-color="#1e1b4b"/>
            <stop offset="100%" stop-color="#090d16"/>
          </linearGradient>
        </defs>
        <polygon points="100,152 146,118 190,74 166,42 126,64 100,32 74,64 34,42 10,74 54,118" fill="url(#ebom)" stroke="#c084fc" stroke-width="2"/>
        <circle cx="52" cy="86" r="10" fill="#581c87" stroke="#f97316" stroke-width="2"/>
        <circle cx="52" cy="86" r="4.5" fill="#fde047"/>
        <circle cx="148" cy="86" r="10" fill="#581c87" stroke="#f97316" stroke-width="2"/>
        <circle cx="148" cy="86" r="4.5" fill="#fde047"/>
        <polygon points="100,148 122,94 114,48 86,48 78,94" fill="#1e1b4b" stroke="#e879f9" stroke-width="1.5"/>
        <circle cx="100" cy="96" r="9" fill="#f97316" stroke="#fde68a" stroke-width="1.4"/>
      </svg>`;

    case 'destroyer':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 200">
        <defs>
          <linearGradient id="edes" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#475569"/>
            <stop offset="40%" stop-color="#1e293b"/>
            <stop offset="100%" stop-color="#450a0a"/>
          </linearGradient>
        </defs>
        <polygon points="110,180 156,144 198,112 192,48 144,24 110,40 76,24 28,48 22,112 64,144" fill="url(#edes)" stroke="#fb923c" stroke-width="2.2"/>
        <rect x="44" y="96" width="24" height="50" rx="4" fill="#0f172a" stroke="#f97316" stroke-width="1.8"/>
        <rect x="152" y="96" width="24" height="50" rx="4" fill="#0f172a" stroke="#f97316" stroke-width="1.8"/>
        <circle cx="56" cy="146" r="5" fill="#fdba74"/>
        <circle cx="164" cy="146" r="5" fill="#fdba74"/>
        <polygon points="110,168 134,116 128,48 92,48 86,116" fill="#0f172a" stroke="#f43f5e" stroke-width="2"/>
        <circle cx="110" cy="96" r="16" fill="#7f1d1d" stroke="#fb923c" stroke-width="2.4"/>
        <circle cx="110" cy="96" r="8" fill="#fde047"/>
      </svg>`;

    case 'guardian':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 200">
        <defs>
          <linearGradient id="egua" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#312e81"/>
            <stop offset="50%" stop-color="#4c1d95"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
        </defs>
        <path d="M105,172 Q158,150 186,88 Q166,44 128,28 L120,66 Q142,88 105,128 Q68,88 90,66 L82,28 Q44,44 24,88 Q52,150 105,172 Z" fill="url(#egua)" stroke="#38bdf8" stroke-width="2.2"/>
        <circle cx="105" cy="92" r="24" fill="#1e1b4b" stroke="#c084fc" stroke-width="3"/>
        <circle cx="105" cy="92" r="12" fill="#38bdf8"/>
        <circle cx="105" cy="92" r="6" fill="#ffffff"/>
        <circle cx="32" cy="92" r="5" fill="#67e8f9"/>
        <circle cx="178" cy="92" r="5" fill="#67e8f9"/>
      </svg>`;

    case 'eclipseBoss':
      // ECLIPSE SOVEREIGN: Level 10 colossal 3-phase dark-gold & crimson super-dreadnought
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 280">
        <defs>
          <linearGradient id="eclBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#18181b"/>
            <stop offset="50%" stop-color="#09090b"/>
            <stop offset="100%" stop-color="#450a0a"/>
          </linearGradient>
          <radialGradient id="eclCore" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fef3c7"/>
            <stop offset="28%" stop-color="#f59e0b"/>
            <stop offset="65%" stop-color="#e11d48"/>
            <stop offset="100%" stop-color="rgba(225,29,72,0)"/>
          </radialGradient>
        </defs>
        <!-- Outer Eclipse Corona Halo -->
        <circle cx="200" cy="140" r="118" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-dasharray="18 10" opacity="0.65"/>
        <!-- Sovereign Wide Wing Blades -->
        <polygon points="200,260 264,208 352,186 392,118 364,46 286,20 232,68 200,14 168,68 114,20 36,46 8,118 48,186 136,208" fill="url(#eclBody)" stroke="#fbbf24" stroke-width="3.6"/>
        <!-- Gold & Crimson Heavy Battery Spires -->
        <polygon points="48,110 92,88 106,198 66,208" fill="#18181b" stroke="#f43f5e" stroke-width="2.5"/>
        <polygon points="352,110 308,88 294,198 334,208" fill="#18181b" stroke="#f43f5e" stroke-width="2.5"/>
        <circle cx="86" cy="202" r="11" fill="#fbbf24"/>
        <circle cx="314" cy="202" r="11" fill="#fbbf24"/>
        <!-- Inner Sanctum Core -->
        <circle cx="200" cy="140" r="56" fill="url(#eclCore)"/>
        <circle cx="200" cy="140" r="34" fill="#09090b" stroke="#fbbf24" stroke-width="4"/>
        <circle cx="200" cy="140" r="18" fill="#f43f5e"/>
        <circle cx="200" cy="140" r="8" fill="#fef3c7"/>
        <!-- Fore Eclipse Fangs -->
        <polygon points="154,218 176,268 164,208" fill="#27272a" stroke="#fbbf24" stroke-width="2"/>
        <polygon points="246,218 224,268 236,208" fill="#27272a" stroke="#fbbf24" stroke-width="2"/>
      </svg>`;

    case 'boss':
    default:
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260">
        <defs>
          <linearGradient id="eboss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1e1b4b"/>
            <stop offset="45%" stop-color="#0f172a"/>
            <stop offset="100%" stop-color="#450a0a"/>
          </linearGradient>
          <radialGradient id="ebcore" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="35%" stop-color="#f43f5e"/>
            <stop offset="75%" stop-color="#7f1d1d"/>
            <stop offset="100%" stop-color="rgba(244,63,94,0)"/>
          </radialGradient>
        </defs>
        <polygon points="180,238 232,196 304,176 348,118 328,54 252,32 214,68 180,24 146,68 108,32 32,54 12,118 56,176 128,196" fill="url(#eboss)" stroke="#f43f5e" stroke-width="3.2"/>
        <polygon points="58,108 88,92 98,178 68,186" fill="#1e293b" stroke="#fb923c" stroke-width="2.4"/>
        <polygon points="302,108 272,92 262,178 292,186" fill="#1e293b" stroke="#fb923c" stroke-width="2.4"/>
        <circle cx="83" cy="182" r="9" fill="#fb923c"/>
        <circle cx="277" cy="182" r="9" fill="#fb923c"/>
        <path d="M180,44 L236,84 L216,162 L180,206 L144,162 L124,84 Z" fill="#090d16" stroke="#a855f7" stroke-width="2.6"/>
        <circle cx="180" cy="134" r="46" fill="url(#ebcore)"/>
        <circle cx="180" cy="134" r="28" fill="none" stroke="#fda4af" stroke-width="3" stroke-dasharray="12 6"/>
        <circle cx="180" cy="134" r="14" fill="#ffffff"/>
        <polygon points="146,204 166,246 154,200" fill="#334155" stroke="#f43f5e" stroke-width="1.8"/>
        <polygon points="214,204 194,246 206,200" fill="#334155" stroke="#f43f5e" stroke-width="1.8"/>
      </svg>`;
  }
}

export function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
