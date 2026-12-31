import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Hand,
  Lock,
  Mic,
  MousePointerClick,
  Play,
  Rocket,
  RotateCcw,
  Settings as SettingsIcon,
  Shield,
  Sliders,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  PLAYER_SHIP_MODELS,
  getPlayerShipSvg,
  svgToDataUrl,
} from '../art/spacecraftSvg';
import {
  DIFFICULTY_CONFIG,
  LEVELS,
  POWER_ORDER,
  POWERS,
  SENSITIVITY_CONFIG,
  WEAPON_ORDER,
  WEAPONS,
} from '../data/gameData';
import type {
  AudioSettings,
  Difficulty,
  GameSettings,
  LevelResult,
  MicStatus,
  PlayerProgress,
  ScreenState,
  SensitivityPreset,
  TrackingState,
} from '../types/game';

interface MenusProps {
  screen: ScreenState;
  progress: PlayerProgress;
  settings: GameSettings;
  trackingStatus: TrackingState;
  cameraReady: boolean;
  audioStatus: MicStatus;
  lastResult: LevelResult | null;
  upgradeGen: number | null;
  gameOverInfo: { score: number; levelId: number };
  onNavigate: (screen: ScreenState) => void;
  onStartLevel: (levelId: number) => void;
  onResume: () => void;
  onRestartLevel: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onUpdateAudioSettings: (patch: Partial<AudioSettings>) => void;
  onEquipShip: (gen: number) => void;
  onUpgradeWeapon: () => void;
  onUpgradeShield: () => void;
  onResetProgress: () => void;
  onEnableCamera: () => void;
  onProceedAfterUpgrade: () => void;
  onOpenControlsFromPause?: () => void;
  onOpenSettingsFromPause?: () => void;
}

export function Menus({
  screen,
  progress,
  settings,
  trackingStatus,
  cameraReady,
  audioStatus,
  lastResult,
  upgradeGen,
  gameOverInfo,
  onNavigate,
  onStartLevel,
  onResume,
  onRestartLevel,
  onUpdateSettings,
  onUpdateAudioSettings,
  onEquipShip,
  onUpgradeWeapon,
  onUpgradeShield,
  onResetProgress,
  onEnableCamera,
  onProceedAfterUpgrade,
  onOpenControlsFromPause,
  onOpenSettingsFromPause,
}: MenusProps) {
  const [calStep, setCalStep] = useState<'center' | 'left' | 'right' | 'done'>('center');
  const [capturedMin, setCapturedMin] = useState(settings.calibration.minX);
  const [capturedMax, setCapturedMax] = useState(settings.calibration.maxX);

  useEffect(() => {
    if (screen === 'CALIBRATION') {
      setCalStep('center');
      setCapturedMin(settings.calibration.minX);
      setCapturedMax(settings.calibration.maxX);
    }
  }, [screen, settings.calibration.minX, settings.calibration.maxX]);

  const equippedGen = Math.min(progress.equippedShipGen || progress.unlockedShipGen, progress.unlockedShipGen);
  const currentShip = PLAYER_SHIP_MODELS[equippedGen] ?? PLAYER_SHIP_MODELS[1];
  const weaponUpgradeCost = 40 + progress.weaponTier * 45;
  const shieldUpgradeCost = 40 + progress.shieldTier * 45;

  if (screen === 'MAIN_MENU') {
    const hasProgress = progress.completedLevels.length > 0;
    return (
      <main className="fixed inset-0 z-30 flex items-center justify-center p-6 pointer-events-none">
        <div className="pointer-events-auto w-full max-w-md rounded-2xl bg-[#050b18]/86 border border-slate-800/90 backdrop-blur-md p-8 sm:p-9 text-center shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
          <h1
            className="text-4xl sm:text-5xl font-bold tracking-[0.14em] text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            NEBULA
          </h1>
          <div
            className="mt-1 text-xs font-medium tracking-[0.28em] text-sky-300/90 uppercase"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            The Last Frontier
          </div>

          {/* Calm Spacecraft Emblem */}
          <div className="my-6 flex justify-center">
            <img
              src={svgToDataUrl(getPlayerShipSvg(equippedGen, progress.cosmetics))}
              alt={currentShip.name}
              className="w-28 h-28 object-contain drop-shadow-[0_0_24px_rgba(56,189,248,0.28)]"
            />
          </div>

          {/* Exactly Four Clean Primary Options */}
          <div className="flex flex-col gap-2.5 max-w-xs mx-auto">
            <button
              type="button"
              onClick={() => onStartLevel(progress.highestUnlockedLevel)}
              className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-sm cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{hasProgress ? 'Continue' : 'Start Mission'}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('LEVEL_SELECT')}
              className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl bg-slate-900/75 hover:bg-slate-800/90 border border-slate-800 hover:border-sky-400/40 text-sm font-medium text-slate-100 cursor-pointer transition-colors"
            >
              <Rocket className="w-4 h-4 text-sky-300" />
              <span>New Mission</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('ARMORY')}
              className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl bg-slate-900/75 hover:bg-slate-800/90 border border-slate-800 hover:border-sky-400/40 text-sm font-medium text-slate-100 cursor-pointer transition-colors"
            >
              <Sliders className="w-4 h-4 text-sky-300" />
              <span>Hangar</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('SETTINGS')}
              className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl bg-slate-900/55 hover:bg-slate-800/80 border border-slate-800/80 text-sm font-medium text-slate-300 hover:text-white cursor-pointer transition-colors"
            >
              <SettingsIcon className="w-4 h-4" />
              <span>Settings</span>
            </button>
          </div>

          {/* Quiet Secondary Progress Line */}
          <div className="mt-6 pt-4 border-t border-slate-800/70 flex items-center justify-center gap-3 text-xs text-slate-400 font-mono tabular-nums">
            <span>{progress.completedLevels.length}/10 Missions</span>
            <span aria-hidden="true">·</span>
            <span>{currentShip.name}</span>
          </div>
        </div>
      </main>
    );
  }

  if (screen === 'CONTROL_SELECT') {
    return (
      <main className="fixed inset-0 z-30 flex items-center justify-center p-4">
        <section className="w-full max-w-2xl holo-panel rounded-2xl p-6 sm:p-8">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
            <div>
              <h2
                className="text-2xl font-bold tracking-wider text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Control Mode
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Switch anytime without losing your progress.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('MAIN_MENU')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                onUpdateSettings({ controlMode: 'GESTURE' });
                onEnableCamera();
                onNavigate('CALIBRATION');
              }}
              className={`p-5 rounded-xl border text-left transition-all cursor-pointer ${
                settings.controlMode === 'GESTURE'
                  ? 'bg-sky-500/15 border-sky-400'
                  : 'bg-slate-900/65 border-slate-700/80 hover:border-sky-400/50'
              }`}
            >
              <Hand className="w-7 h-7 text-sky-300" />
              <div className="mt-3 text-base font-bold text-white">Hand Gesture Mode</div>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                Left palm slides your ship horizontally like a mouse. Right pinch fires lasers; right open palm raises the shield.
              </p>
              <div className="mt-3 text-[11px] font-semibold text-sky-300">
                Select &amp; Calibrate →
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                onUpdateSettings({ controlMode: 'MOUSE_KEYBOARD' });
                onNavigate('MAIN_MENU');
              }}
              className={`p-5 rounded-xl border text-left transition-all cursor-pointer ${
                settings.controlMode === 'MOUSE_KEYBOARD'
                  ? 'bg-sky-500/15 border-sky-400'
                  : 'bg-slate-900/65 border-slate-700/80 hover:border-sky-400/50'
              }`}
            >
              <MousePointerClick className="w-7 h-7 text-cyan-300" />
              <div className="mt-3 text-base font-bold text-white">Mouse &amp; Keyboard Mode</div>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                Move mouse or A/D/Arrows horizontally. Left click or Space fires. Right click or Q activates shield. E fires specials.
              </p>
              <div className="mt-3 text-[11px] font-semibold text-cyan-300">
                Activate &amp; Return →
              </div>
            </button>
          </div>
        </section>
      </main>
    );
  }

  if (screen === 'CALIBRATION') {
    const rawX = trackingStatus.rawLeftPalmX;
    const captureCenter = () => {
      if (rawX === null) return;
      setCapturedMin(Math.max(0.06, rawX - 0.28));
      setCapturedMax(Math.min(0.94, rawX + 0.28));
      setCalStep('left');
    };
    const captureLeft = () => {
      if (rawX === null) return;
      setCapturedMin(Math.max(0.05, Math.min(rawX, capturedMax - 0.2)));
      setCalStep('right');
    };
    const captureRight = () => {
      if (rawX === null) return;
      const finalMax = Math.min(0.95, Math.max(rawX, capturedMin + 0.2));
      setCapturedMax(finalMax);
      onUpdateSettings({
        controlMode: 'GESTURE',
        calibration: {
          minX: Math.min(capturedMin, finalMax - 0.2),
          maxX: finalMax,
          calibrated: true,
        },
      });
      setCalStep('done');
    };

    const pct = trackingStatus.mappedLeftX !== null ? trackingStatus.mappedLeftX * 100 : 50;

    return (
      <main className="fixed inset-0 z-30 flex items-center justify-center p-4 pointer-events-none">
        <section className="pointer-events-auto w-full max-w-lg holo-panel rounded-2xl p-6 sm:p-7 mb-16">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <div>
              <h2
                className="text-xl font-bold tracking-wider text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Left-Palm Calibration
              </h2>
              <p className="text-xs text-slate-400">
                Move your left palm to steer the ship visibly below.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('MAIN_MENU')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Done</span>
            </button>
          </div>

          {!cameraReady && (
            <div className="mt-4 p-3 rounded-xl bg-amber-950/40 border border-amber-400/35 flex items-center justify-between gap-3">
              <span className="text-xs text-amber-200">Camera not active yet.</span>
              <button
                type="button"
                onClick={onEnableCamera}
                className="px-3 py-1.5 rounded-lg bg-sky-500 text-slate-950 text-xs font-bold cursor-pointer"
              >
                Enable Camera
              </button>
            </div>
          )}

          {/* Horizontal Live Movement Bar */}
          <div className="mt-5">
            <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1.5">
              <span>LEFT EDGE</span>
              <span className={trackingStatus.leftDetected ? 'text-sky-300' : 'text-amber-300'}>
                {trackingStatus.leftDetected ? 'LEFT PALM DETECTED' : 'SHOW LEFT PALM'}
              </span>
              <span>RIGHT EDGE</span>
            </div>
            <div className="relative h-4 rounded-full bg-slate-950 border border-sky-400/30 overflow-hidden">
              <div
                className="absolute top-0 bottom-0 w-4 -ml-2 rounded-full bg-sky-400 shadow-[0_0_14px_rgba(56,189,248,0.8)] transition-all duration-75"
                style={{ left: `${pct}%` }}
              />
            </div>
          </div>

          {/* Step-by-Step Range Capture */}
          <div className="mt-5 p-4 rounded-xl bg-slate-900/70 border border-sky-400/20 text-center space-y-3">
            {calStep === 'center' && (
              <>
                <p className="text-xs text-slate-200">
                  Step 1 of 3: Hold your <strong>left palm</strong> comfortably in the <strong>center</strong>.
                </p>
                <button
                  type="button"
                  disabled={!trackingStatus.leftDetected}
                  onClick={captureCenter}
                  className="px-5 py-2 rounded-lg bg-sky-500 text-slate-950 text-xs font-bold cursor-pointer disabled:bg-slate-800 disabled:text-slate-500"
                >
                  Capture Center
                </button>
              </>
            )}
            {calStep === 'left' && (
              <>
                <p className="text-xs text-slate-200">
                  Step 2 of 3: Move your left palm comfortably to the <strong>left</strong>.
                </p>
                <button
                  type="button"
                  disabled={!trackingStatus.leftDetected}
                  onClick={captureLeft}
                  className="px-5 py-2 rounded-lg bg-sky-500 text-slate-950 text-xs font-bold cursor-pointer disabled:bg-slate-800 disabled:text-slate-500"
                >
                  Set Left Limit
                </button>
              </>
            )}
            {calStep === 'right' && (
              <>
                <p className="text-xs text-slate-200">
                  Step 3 of 3: Move your left palm comfortably to the <strong>right</strong>.
                </p>
                <button
                  type="button"
                  disabled={!trackingStatus.leftDetected}
                  onClick={captureRight}
                  className="px-5 py-2 rounded-lg bg-sky-500 text-slate-950 text-xs font-bold cursor-pointer disabled:bg-slate-800 disabled:text-slate-500"
                >
                  Set Right Limit &amp; Save
                </button>
              </>
            )}
            {calStep === 'done' && (
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-1.5 text-emerald-300 text-sm font-bold">
                  <Check className="w-4 h-4" />
                  <span>Calibration Saved!</span>
                </div>
                <p className="text-xs text-slate-300">
                  Move your left palm left and right to test the ship below.
                </p>
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCalStep('center')}
                    className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    Recalibrate
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartLevel(progress.highestUnlockedLevel)}
                    className="px-5 py-2 rounded-lg bg-sky-500 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    Launch Mission
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sensitivity Presets */}
          <div className="mt-4">
            <div className="text-xs text-slate-400 mb-1.5">Movement Sensitivity</div>
            <div className="grid grid-cols-3 gap-2">
              {(['LOW', 'MEDIUM', 'HIGH'] as SensitivityPreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onUpdateSettings({ sensitivity: p })}
                  className={`py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                    settings.sensitivity === p
                      ? 'bg-sky-500 text-slate-950 border-sky-400'
                      : 'bg-slate-900/70 text-slate-300 border-slate-700 hover:border-sky-400/50'
                  }`}
                >
                  {SENSITIVITY_CONFIG[p].label}
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (screen === 'UPGRADE_SHOWCASE' && upgradeGen) {
    const model = PLAYER_SHIP_MODELS[upgradeGen] ?? PLAYER_SHIP_MODELS[1];
    return (
      <main className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#03050d]/80 backdrop-blur-sm">
        <section className="w-full max-w-lg holo-panel rounded-2xl p-8 text-center">
          <div className="text-xs font-mono tracking-[0.28em] text-cyan-300 uppercase">
            Fleet Evolution Unlocked
          </div>
          <h2
            className="mt-1 text-3xl font-bold tracking-wider text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {model.name}
          </h2>
          <p className="text-xs text-sky-200">{model.role}</p>

          <div className="my-6 flex justify-center">
            <div className="relative p-5 rounded-full bg-sky-500/10 border border-sky-400/35 shadow-[0_0_60px_rgba(56,189,248,0.35)]">
              <img
                src={svgToDataUrl(getPlayerShipSvg(upgradeGen))}
                alt={model.name}
                className="w-40 h-40 drop-shadow-[0_0_24px_rgba(56,189,248,0.6)]"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2 text-xs text-slate-200 mb-6">
            {model.highlights.map((h) => (
              <span
                key={h}
                className="px-2.5 py-1 rounded-md bg-slate-900/80 border border-sky-400/25"
              >
                {h}
              </span>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('ARMORY')}
              className="flex-1 py-3 rounded-xl bg-slate-900/90 border border-sky-400/35 text-sky-100 font-bold text-sm cursor-pointer hover:bg-slate-800/90"
            >
              Open Hangar
            </button>
            <button
              type="button"
              onClick={() => {
                onEquipShip(upgradeGen);
                onProceedAfterUpgrade();
              }}
              className="flex-1 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 font-bold text-sm cursor-pointer shadow-[0_0_24px_rgba(56,189,248,0.45)]"
            >
              Equip &amp; Deploy →
            </button>
          </div>
        </section>
      </main>
    );
  }

  if (screen === 'LEVEL_SELECT') {
    return (
      <main className="fixed inset-0 z-30 flex items-center justify-center p-4">
        <section className="w-full max-w-3xl max-h-[88vh] overflow-y-auto holo-panel rounded-2xl p-6 sm:p-7">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
            <h2
              className="text-2xl font-bold tracking-wider text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Mission Selection
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('MAIN_MENU')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          </div>
          <div className="mt-5 space-y-3">
            {LEVELS.map((lvl) => {
              const unlocked = lvl.id <= progress.highestUnlockedLevel;
              const completed = progress.completedLevels.includes(lvl.id);
              const best = progress.bestScores[lvl.id] ?? 0;
              return (
                <div
                  key={lvl.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border ${
                    unlocked
                      ? 'bg-slate-900/65 border-sky-400/25'
                      : 'bg-slate-950/55 border-slate-800/70 opacity-65'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span
                        className="text-base font-bold text-white"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {lvl.id}. {lvl.name}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {lvl.difficultyLabel}
                      </span>
                      {lvl.hasBoss && (
                        <span className="text-[11px] font-mono text-rose-300">
                          Boss: {lvl.bossName ?? 'Dreadnought'}
                        </span>
                      )}
                      {lvl.hazard === 'ion_anomalies' && (
                        <span className="text-[11px] font-mono text-cyan-300">
                          Ion Rifts
                        </span>
                      )}
                      {lvl.hazard === 'eclipse_storm' && (
                        <span className="text-[11px] font-mono text-amber-300">
                          Eclipse Storm
                        </span>
                      )}
                      {completed && (
                        <span className="text-[11px] font-semibold text-emerald-300">
                          Cleared
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300">{lvl.subtitle}</p>
                    <div className="text-[11px] text-sky-300/90">
                      Rewards: {lvl.rewardText}
                      {best > 0 ? ` · Best: ${best}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onStartLevel(lvl.id)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/45 text-sky-100 disabled:bg-slate-900 disabled:border-slate-800 disabled:text-slate-500"
                  >
                    {unlocked ? (
                      <>
                        <span>Launch</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Locked</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    );
  }

  if (screen === 'ARMORY') {
    return (
      <main className="fixed inset-0 z-30 flex items-center justify-center p-4">
        <section className="w-full max-w-4xl max-h-[88vh] overflow-y-auto holo-panel rounded-2xl p-6 sm:p-7">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
            <div>
              <h2
                className="text-2xl font-bold tracking-wider text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Aether Fleet Hangar
              </h2>
              <p className="text-xs text-slate-400">
                Energy Cores:{' '}
                <strong className="font-mono text-sky-300">{progress.energyCores}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('MAIN_MENU')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          </div>

          {/* 5 Aether Ship Generations Gallery */}
          <h3 className="mt-5 text-xs font-mono tracking-widest text-sky-300 uppercase">
            Aether Fighter Evolution
          </h3>
          <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {[1, 2, 3, 4, 5].map((gen) => {
              const m = PLAYER_SHIP_MODELS[gen];
              const unlocked = gen <= progress.unlockedShipGen;
              return (
                <div
                  key={gen}
                  className={`p-3 rounded-xl border text-center ${
                    unlocked
                      ? 'bg-slate-900/75 border-sky-400/35'
                      : 'bg-slate-950/60 border-slate-800/70 opacity-50'
                  }`}
                >
                  <img
                    src={svgToDataUrl(getPlayerShipSvg(gen))}
                    alt={m.name}
                    className={`w-16 h-16 mx-auto ${unlocked ? '' : 'grayscale'}`}
                  />
                  <div className="mt-2 text-[11px] font-bold text-white">{m.name}</div>
                  <div className="text-[10px] text-slate-400">
                    {unlocked ? m.code : `Clear Lvl ${gen - 1}`}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Core Upgrades */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-slate-900/70 border border-sky-400/20 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-sky-200">
                  <Zap className="w-4 h-4" />
                  <span>Weapon Output Tier {progress.weaponTier}/3</span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">+18% weapon damage per tier.</p>
              </div>
              <button
                type="button"
                disabled={progress.weaponTier >= 3 || progress.energyCores < weaponUpgradeCost}
                onClick={onUpgradeWeapon}
                className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:cursor-not-allowed bg-sky-500 text-slate-950 disabled:bg-slate-800 disabled:text-slate-500"
              >
                {progress.weaponTier >= 3 ? 'MAX' : `${weaponUpgradeCost} Cores`}
              </button>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/70 border border-sky-400/20 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-indigo-200">
                  <Shield className="w-4 h-4" />
                  <span>Hull &amp; Shield Tier {progress.shieldTier}/3</span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">+15 Max Hull &amp; +20 Shield per tier.</p>
              </div>
              <button
                type="button"
                disabled={progress.shieldTier >= 3 || progress.energyCores < shieldUpgradeCost}
                onClick={onUpgradeShield}
                className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:cursor-not-allowed bg-indigo-400 text-slate-950 disabled:bg-slate-800 disabled:text-slate-500"
              >
                {progress.shieldTier >= 3 ? 'MAX' : `${shieldUpgradeCost} Cores`}
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {WEAPON_ORDER.map((wid) => {
              const w = WEAPONS[wid];
              const unlocked = progress.unlockedWeapons.includes(wid);
              return (
                <div key={wid} className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs">
                  <div className="font-bold text-white flex justify-between">
                    <span>{w.name}</span>
                    <span className={unlocked ? 'text-sky-300' : 'text-slate-500'}>
                      {unlocked ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>
                  <p className="text-slate-400 mt-1">{w.description}</p>
                </div>
              );
            })}
            {POWER_ORDER.map((pid) => {
              const p = POWERS[pid];
              const unlocked = progress.unlockedPowers.includes(pid);
              return (
                <div key={pid} className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs">
                  <div className="font-bold text-white flex justify-between">
                    <span>{p.name}</span>
                    <span className={unlocked ? 'text-indigo-300' : 'text-slate-500'}>
                      {unlocked ? `Key ${p.hotkey}` : p.unlockHint}
                    </span>
                  </div>
                  <p className="text-slate-400 mt-1">{p.description}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    );
  }

  if (screen === 'HOW_TO_PLAY') {
    return (
      <main className="fixed inset-0 z-30 flex items-center justify-center p-4">
        <section className="w-full max-w-2xl holo-panel rounded-2xl p-6 sm:p-7">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
            <h2
              className="text-2xl font-bold tracking-wider text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              How to Play
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('MAIN_MENU')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          </div>
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-300">
            <div className="p-4 rounded-xl bg-slate-900/65 border border-sky-400/20 space-y-1.5">
              <div className="font-bold text-sky-300 text-sm">Left Hand — Movement</div>
              <p>
                Slide your left palm left and right like a computer mouse. Your ship matches your palm position with zero drift and freezes instantly if your hand leaves the frame.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/65 border border-amber-400/20 space-y-1.5">
              <div className="font-bold text-amber-300 text-sm">Right Hand — Combat</div>
              <p>
                <strong>Pinch</strong> thumb &amp; index finger to fire continuously. Open your <strong>right palm</strong> to hold the Energy Shield once unlocked.
              </p>
            </div>
          </div>
          <div className="mt-4 p-4 rounded-xl bg-slate-950/65 border border-slate-800 text-xs text-slate-300 space-y-1.5">
            <div>
              <strong className="text-emerald-300">Unified Audio + AI Gesture Commands:</strong>{' '}
              1× Clap = Energy Shield · 2× Clap = Plasma Barrage · 1× Snap = Sonic Shockwave · 2× Snap = Nova Burst. Works via Microphone, Camera AI (both hands clap / thumb-middle snap), or both simultaneously with automatic deduplication so powers fire only once.
            </div>
            <div>
              <strong className="text-white">Fallback Controls:</strong> Click/tap the bottom-left power buttons or press Q (Shield), B (Barrage), E (Shockwave), X (Nova), C (Overdrive). In Mouse &amp; Keyboard mode: Mouse / Arrows / A-D move, Left Click / Space fire, Esc pause.
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (screen === 'SETTINGS') {
    return (
      <main className="fixed inset-0 z-30 flex items-center justify-center p-4">
        <section className="w-full max-w-lg holo-panel rounded-2xl p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <Sliders className="w-5 h-5 text-sky-300" />
              <h2
                className="text-2xl font-bold tracking-wider text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Settings
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('MAIN_MENU')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          </div>

          <div className="space-y-4 text-sm">
            <div>
              <div className="text-xs text-slate-300 mb-1.5">Control Mode</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ controlMode: 'GESTURE' })}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    settings.controlMode === 'GESTURE'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 border border-slate-700'
                  }`}
                >
                  Hand Gestures
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ controlMode: 'MOUSE_KEYBOARD' })}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    settings.controlMode === 'MOUSE_KEYBOARD'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 border border-slate-700'
                  }`}
                >
                  Mouse &amp; Keyboard
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-300 mb-1.5">Movement Sensitivity</div>
              <div className="grid grid-cols-3 gap-2">
                {(['LOW', 'MEDIUM', 'HIGH'] as SensitivityPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onUpdateSettings({ sensitivity: p })}
                    className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                      settings.sensitivity === p
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-900 text-slate-300 border border-slate-700'
                    }`}
                  >
                    {SENSITIVITY_CONFIG[p].label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
                <span className="inline-flex items-center gap-1.5">
                  {settings.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  SFX Volume
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ muted: !settings.muted })}
                  className="text-sky-300 cursor-pointer"
                >
                  {settings.muted ? 'Unmute' : 'Mute'}
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) =>
                  onUpdateSettings({ sfxVolume: parseFloat(e.target.value), muted: false })
                }
                className="w-full accent-sky-400"
              />
            </div>

            <div className="pt-3 border-t border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-300">Microphone Clap &amp; Snap Controls</span>
                <button
                  type="button"
                  onClick={() => onNavigate('AUDIO_CALIBRATION')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-400/35 text-xs font-semibold text-emerald-200 cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Configure Mic</span>
                </button>
              </div>
              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span>AI Hand-Gesture Claps &amp; Snaps</span>
                <input
                  type="checkbox"
                  checked={settings.audio.gestureEnabled}
                  onChange={(e) => onUpdateAudioSettings({ gestureEnabled: e.target.checked })}
                  className="accent-cyan-400 w-4 h-4 cursor-pointer"
                />
              </label>
            </div>

            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-xs text-slate-400">Clear campaign saves</span>
              <button
                type="button"
                onClick={onResetProgress}
                className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-xs font-semibold text-rose-300 cursor-pointer"
              >
                Reset Progress
              </button>
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (screen === 'PAUSED') {
    return (
      <main className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#03050d]/65 backdrop-blur-sm">
        <section className="w-full max-w-xs rounded-2xl bg-[#070f1f]/95 border border-slate-800 p-7 text-center space-y-2.5 shadow-2xl">
          <h2
            className="text-2xl font-bold tracking-[0.2em] text-white mb-3"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            PAUSED
          </h2>
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-sm cursor-pointer"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={onRestartLevel}
            className="w-full py-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-slate-100 font-medium text-sm cursor-pointer"
          >
            Restart Mission
          </button>
          <button
            type="button"
            onClick={() => (onOpenControlsFromPause ? onOpenControlsFromPause() : onNavigate('SETTINGS'))}
            className="w-full py-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-200 font-medium text-sm cursor-pointer"
          >
            Controls
          </button>
          <button
            type="button"
            onClick={() => (onOpenSettingsFromPause ? onOpenSettingsFromPause() : onNavigate('SETTINGS'))}
            className="w-full py-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-200 font-medium text-sm cursor-pointer"
          >
            Settings
          </button>
          <button
            type="button"
            onClick={() => onNavigate('MAIN_MENU')}
            className="w-full py-2.5 rounded-xl bg-transparent hover:bg-slate-900/60 border border-slate-800/80 text-slate-400 hover:text-slate-200 font-medium text-sm cursor-pointer"
          >
            Return to Main Menu
          </button>
        </section>
      </main>
    );
  }

  if (screen === 'LEVEL_COMPLETE' && lastResult) {
    return (
      <main className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#03050d]/70 backdrop-blur-xs">
        <section className="w-full max-w-md holo-panel rounded-2xl p-7 text-center">
          <Trophy className="w-10 h-10 text-amber-300 mx-auto" />
          <div className="mt-2 text-xs font-mono tracking-[0.22em] text-emerald-300 uppercase">
            {lastResult.campaignComplete ? 'Campaign Victory' : 'Mission Complete'}
          </div>
          <h2
            className="mt-1 text-3xl font-bold tracking-wide text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {lastResult.levelName}
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-3 text-left py-4 border-y border-slate-800/80 text-xs font-mono">
            <div>
              <span className="text-slate-400 block">Score</span>
              <span className="text-lg font-bold text-sky-300">{lastResult.score}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Accuracy</span>
              <span className="text-lg font-bold text-emerald-300">{lastResult.accuracy}%</span>
            </div>
            <div>
              <span className="text-slate-400 block">Enemies</span>
              <span className="text-base font-bold text-white">{lastResult.enemiesDestroyed}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Asteroids</span>
              <span className="text-base font-bold text-white">{lastResult.asteroidsDestroyed}</span>
            </div>
          </div>
          <div className="mt-4 text-xs text-sky-200 space-y-1">
            <div>Earned <strong>+{lastResult.coresEarned} Energy Cores</strong></div>
            {lastResult.newlyUnlockedShipGen && (
              <div className="text-cyan-300 font-bold">
                Ship Upgraded: {PLAYER_SHIP_MODELS[lastResult.newlyUnlockedShipGen]?.name}!
              </div>
            )}
          </div>
          <div className="mt-6 flex gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('MAIN_MENU')}
              className="flex-1 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
            >
              Main Menu
            </button>
            <button
              type="button"
              onClick={() =>
                lastResult.newlyUnlockedShipGen
                  ? onNavigate('UPGRADE_SHOWCASE')
                  : lastResult.campaignComplete
                    ? onNavigate('ARMORY')
                    : onStartLevel(Math.min(10, lastResult.levelId + 1))
              }
              className="flex-1 py-2.5 rounded-xl bg-sky-500 text-slate-950 text-xs font-bold cursor-pointer"
            >
              {lastResult.newlyUnlockedShipGen
                ? 'View New Ship →'
                : lastResult.campaignComplete
                  ? 'View Hangar'
                  : 'Next Mission'}
            </button>
          </div>
        </section>
      </main>
    );
  }

  if (screen === 'GAME_OVER') {
    return (
      <main className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#03050d]/70 backdrop-blur-xs">
        <section className="w-full max-w-sm holo-panel rounded-2xl p-7 text-center border-rose-500/35">
          <h2
            className="text-3xl font-bold tracking-wider text-rose-400"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            GAME OVER
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Sector {gameOverInfo.levelId} was lost.
          </p>
          <div className="mt-5 py-4 border-y border-slate-800/80">
            <div className="text-[11px] font-mono text-slate-400">FINAL SCORE</div>
            <div
              className="mt-1 text-4xl font-bold text-sky-300 tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {gameOverInfo.score}
            </div>
          </div>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onRestartLevel}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-sky-500 text-slate-950 font-bold text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restart Sector</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('MAIN_MENU')}
              className="w-full py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 font-semibold text-xs cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </section>
      </main>
    );
  }

  return null;
}
