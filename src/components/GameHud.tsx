import {
  Crosshair,
  Flame,
  Mic,
  Pause,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Waves,
  Zap,
} from 'lucide-react';
import {
  POWER_ORDER,
  POWERS,
  WEAPON_ORDER,
  WEAPONS,
  getLevelById,
} from '../data/gameData';
import type {
  AudioMonitorState,
  AudioSettings,
  HudSnapshot,
  PlayerProgress,
  PowerId,
  RecognitionSource,
  WeaponId,
} from '../types/game';

interface GameHudProps {
  hud: HudSnapshot;
  progress: PlayerProgress;
  audioSettings: AudioSettings;
  audioMonitor: AudioMonitorState;
  recognitionSourceLabel: string;
  lastCommandSource?: RecognitionSource | null;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onSelectWeapon: (weapon: WeaponId) => void;
  onTriggerPower: (power: PowerId) => void;
  onOpenAudioCalibration: () => void;
}

const PLAIN_POWER_DESC: Record<PowerId, string> = {
  shield: 'Protects your ship',
  plasmaBarrage: 'Fires a powerful volley',
  overdrive: 'Boosts fire rate',
  missiles: 'Homing plasma rockets',
  shockwave: 'Clears nearby threats',
  nova: 'Powerful area attack',
};

function PowerIcon({ id }: { id: PowerId }) {
  switch (id) {
    case 'missiles':
      return <Crosshair className="w-4 h-4" />;
    case 'plasmaBarrage':
      return <Flame className="w-4 h-4" />;
    case 'shockwave':
      return <Waves className="w-4 h-4" />;
    case 'overdrive':
      return <Zap className="w-4 h-4" />;
    case 'nova':
      return <Sparkles className="w-4 h-4" />;
    case 'shield':
      return <Shield className="w-4 h-4" />;
  }
}

export function GameHud({
  hud,
  progress,
  recognitionSourceLabel,
  lastCommandSource,
  muted,
  onToggleMute,
  onPause,
  onSelectWeapon,
  onTriggerPower,
  onOpenAudioCalibration,
}: GameHudProps) {
  const level = getLevelById(hud.levelId);
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const shieldPct = Math.max(0, Math.min(100, (hud.shield / hud.maxShield) * 100));
  const energyPct = Math.max(0, Math.min(100, (hud.energy / hud.maxEnergy) * 100));

  const unlockedPowers = POWER_ORDER.filter((pid) => progress.unlockedPowers.includes(pid));
  const unlockedWeapons = WEAPON_ORDER.filter((wid) => progress.unlockedWeapons.includes(wid));

  const plainSource =
    recognitionSourceLabel === 'AUDIO + GESTURE'
      ? 'Hands + Audio'
      : recognitionSourceLabel === 'AUDIO'
        ? 'Audio Active'
        : recognitionSourceLabel === 'HAND GESTURE'
          ? 'Hand Gestures'
          : 'Controls';

  return (
    <>
      {/* Quiet Top Status Bar */}
      <header className="pointer-events-none fixed top-0 inset-x-0 z-20 flex items-start justify-between gap-4 px-5 pt-3.5 pb-6 bg-gradient-to-b from-[#03050d]/85 via-[#03050d]/40 to-transparent">
        {/* Left: Armour, Shield, and Energy (only if abilities unlocked) */}
        <div className="w-44 sm:w-56 space-y-1.5">
          <div>
            <div className="flex justify-between text-[11px] text-slate-300 mb-0.5">
              <span>Armour</span>
              <span className="font-mono tabular-nums text-slate-200">{hud.hp}</span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-900/90 overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  hpPct < 30 ? 'bg-rose-400' : 'bg-emerald-400'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          <div className={unlockedPowers.length > 0 ? 'grid grid-cols-2 gap-2.5' : ''}>
            <div>
              <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
                <span>Shield</span>
                <span className="font-mono tabular-nums">{Math.round(shieldPct)}%</span>
              </div>
              <div className="h-1 rounded-full bg-slate-900/90 overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    hud.shieldActive ? 'bg-cyan-300' : 'bg-sky-400'
                  }`}
                  style={{ width: `${shieldPct}%` }}
                />
              </div>
            </div>

            {unlockedPowers.length > 0 && (
              <div>
                <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
                  <span>Energy</span>
                  <span className="font-mono tabular-nums">{Math.round(energyPct)}%</span>
                </div>
                <div className="h-1 rounded-full bg-slate-900/90 overflow-hidden">
                  <div
                    className="h-full bg-sky-300/80 transition-all duration-150"
                    style={{ width: `${energyPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center: Level & Mission Progress */}
        <div className="hidden md:flex flex-col items-center text-center">
          <div
            className="text-xs font-semibold tracking-[0.18em] text-slate-200 uppercase"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Level {level.id} · {level.name}
          </div>
          <div className="mt-1 flex items-center gap-2.5 text-[11px] font-mono tabular-nums text-slate-400">
            <span>
              Asteroids {Math.min(hud.asteroidsDestroyed, hud.targetAsteroids)}/{hud.targetAsteroids}
            </span>
            {hud.targetEnemies > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Enemies {Math.min(hud.enemiesDestroyed, hud.targetEnemies)}/{hud.targetEnemies}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right: Score, Mute, Pause */}
        <div className="pointer-events-auto flex items-center gap-2.5 shrink-0">
          <div className="text-right mr-1">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Score</div>
            <div
              className="text-xl font-bold text-white tabular-nums leading-none"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {hud.score}
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className="w-9 h-9 rounded-lg border border-slate-700/70 bg-[#070f1f]/75 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="w-9 h-9 rounded-lg border border-slate-700/70 bg-[#070f1f]/75 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Quiet Sensor Status Chip (opens Controls/Audio) */}
      <button
        type="button"
        onClick={onOpenAudioCalibration}
        className="fixed top-18 left-5 z-20 hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#070f1f]/65 border border-slate-800/80 text-[11px] text-slate-400 hover:text-sky-200 hover:border-sky-400/35 cursor-pointer"
      >
        <Mic className="w-3 h-3" />
        <span>
          {lastCommandSource
            ? lastCommandSource === 'GESTURE'
              ? 'Gesture Detected'
              : 'Audio Detected'
            : plainSource}
        </span>
      </button>

      {/* Boss Health Bar — ONLY visible during boss encounters */}
      {hud.boss && (
        <div className="pointer-events-none fixed top-16 inset-x-0 z-20 flex justify-center px-4">
          <div className="w-full max-w-md rounded-xl bg-[#070f1f]/88 border border-rose-500/35 px-4 py-2.5 backdrop-blur-sm">
            <div className="flex items-center justify-between text-xs font-semibold tracking-wider mb-1">
              <span className="text-rose-200" style={{ fontFamily: 'var(--font-display)' }}>
                {hud.boss.name}
              </span>
              <span className="font-mono tabular-nums text-slate-300">
                {Math.round((hud.boss.hp / hud.boss.maxHp) * 100)}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-950 overflow-hidden">
              <div
                className="h-full bg-rose-400 transition-all duration-100"
                style={{ width: `${Math.max(0, Math.min(100, (hud.boss.hp / hud.boss.maxHp) * 100))}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Boss Warning Banner (only brief intro) */}
      {hud.bossIntroActive && (
        <div className="pointer-events-none fixed inset-x-0 top-1/4 z-30 flex justify-center px-4">
          <div className="px-7 py-3 rounded-xl bg-[#180812]/88 border border-rose-400/45 text-center backdrop-blur-sm">
            <div className="text-[11px] tracking-[0.26em] text-rose-300 uppercase">
              Boss Approaching
            </div>
            <div
              className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-wider text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {hud.boss?.name ?? 'VOID TITAN'}
            </div>
          </div>
        </div>
      )}

      {/* Subtle Bottom-Left Unlocked Abilities & Weapons (locked items stay hidden!) */}
      {(unlockedPowers.length > 0 || unlockedWeapons.length > 1) && (
        <div className="fixed bottom-4 left-4 z-20 flex flex-col gap-2 max-w-[calc(100vw-220px)]">
          {unlockedPowers.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {unlockedPowers.map((pid) => {
                const def = POWERS[pid];
                const cd = hud.cooldowns[pid];
                const active =
                  (pid === 'shield' && hud.shieldActive) ||
                  (pid === 'overdrive' && hud.overdriveActive);
                const ready =
                  cd <= 0 &&
                  (pid === 'missiles' ? hud.missileAmmo > 0 : hud.energy >= def.energyCost);

                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => onTriggerPower(pid)}
                    title={`${def.name}: ${PLAIN_POWER_DESC[pid]}`}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-500/25 border-sky-300 text-white'
                        : ready
                          ? 'bg-[#071122]/88 border-sky-400/35 text-slate-100 hover:border-sky-300'
                          : 'bg-[#050a14]/75 border-slate-800 text-slate-400'
                    }`}
                  >
                    <PowerIcon id={pid} />
                    <div className="hidden sm:block leading-tight">
                      <div className="text-xs font-semibold">{def.shortName}</div>
                      <div className="text-[10px] text-slate-400">
                        {cd > 0
                          ? `Ready in ${Math.ceil(cd)}s`
                          : pid === 'missiles'
                            ? `${hud.missileAmmo} left`
                            : PLAIN_POWER_DESC[pid]}
                      </div>
                    </div>
                    <span className="sm:hidden font-mono text-[10px]">
                      {cd > 0 ? `${Math.ceil(cd)}s` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {unlockedWeapons.length > 1 && (
            <div className="flex items-center gap-1.5">
              {unlockedWeapons.map((wid) => {
                const def = WEAPONS[wid];
                const selected = hud.activeWeapon === wid;
                return (
                  <button
                    key={wid}
                    type="button"
                    onClick={() => onSelectWeapon(wid)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer ${
                      selected
                        ? 'bg-sky-500/20 border-sky-300/70 text-white'
                        : 'bg-[#070f1f]/70 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {def.shortName}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </>
  );
}
