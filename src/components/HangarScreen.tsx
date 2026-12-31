import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Lock,
  Palette,
  Play,
  RotateCw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  PLAYER_SHIP_MODELS,
  getHullFilterCss,
  getPlayerShipSvg,
  resolveCosmeticEngineColor,
  svgToDataUrl,
} from '../art/spacecraftSvg';
import {
  ENGINE_GLOW_OPTIONS,
  HULL_FINISH_OPTIONS,
  TRAIL_EFFECT_OPTIONS,
  UPGRADE_META,
  WEAPON_COLOR_OPTIONS,
  WING_LIGHT_OPTIONS,
  getUpgradeCost,
} from '../data/gameData';
import type { PlayerProgress, ShipCosmetics, ShipUpgrades } from '../types/game';

interface HangarScreenProps {
  progress: PlayerProgress;
  onEquipShip: (gen: number) => void;
  onUpgradeStat: (key: keyof ShipUpgrades) => void;
  onUpdateCosmetics: (patch: Partial<ShipCosmetics>) => void;
  onLaunchMission: () => void;
  onBack: () => void;
}

const PLAIN_UPGRADE_COPY: Record<keyof ShipUpgrades, { title: string; copy: string }> = {
  engine: { title: 'Engines', copy: 'Faster movement' },
  armour: { title: 'Armour', copy: 'More protection' },
  shield: { title: 'Shields', copy: 'Stronger energy shield' },
  weapon: { title: 'Weapons', copy: 'More firepower' },
  ability: { title: 'Abilities', copy: 'Faster ability recharge' },
};

type DrawerMode = 'closed' | 'upgrades' | 'cosmetics';

export function HangarScreen({
  progress,
  onEquipShip,
  onUpgradeStat,
  onUpdateCosmetics,
  onLaunchMission,
  onBack,
}: HangarScreenProps) {
  const [selectedGen, setSelectedGen] = useState<number>(progress.equippedShipGen || 1);
  const [drawer, setDrawer] = useState<DrawerMode>('closed');
  const [spinning, setSpinning] = useState(true);

  const selectedModel = PLAYER_SHIP_MODELS[selectedGen] ?? PLAYER_SHIP_MODELS[1];
  const isUnlocked = selectedGen <= progress.unlockedShipGen;
  const isEquipped = selectedGen === progress.equippedShipGen;

  const previewSrc = useMemo(
    () => svgToDataUrl(getPlayerShipSvg(selectedGen, progress.cosmetics)),
    [selectedGen, progress.cosmetics]
  );

  const engineGlowHex = resolveCosmeticEngineColor(selectedGen, progress.cosmetics);
  const hullFilter = getHullFilterCss(progress.cosmetics);

  // Three simple, readable bars combining ship stats and upgrades
  const speedVal = Math.min(100, selectedModel.stats.speed + progress.shipUpgrades.engine * 5);
  const armourVal = Math.min(
    100,
    Math.round(
      (selectedModel.stats.armour + selectedModel.stats.shield) * 0.5 +
        (progress.shipUpgrades.armour + progress.shipUpgrades.shield) * 2.5
    )
  );
  const firepowerVal = Math.min(100, selectedModel.stats.weapon + progress.shipUpgrades.weapon * 5);

  const affordableUpgrade = UPGRADE_META.find((u) => {
    const tier = progress.shipUpgrades[u.key];
    return tier < 3 && progress.energyCores >= getUpgradeCost(u.key, tier);
  });

  return (
    <div className="fixed inset-0 z-40 bg-[#03060f] text-slate-100 flex flex-col overflow-hidden">
      {/* Calm radial ambient light */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${selectedModel.accent}18, rgba(3,6,15,0.98) 58%)`,
        }}
      />

      {/* Quiet Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-5 sm:px-8 h-14 border-b border-slate-800/75 bg-[#040916]/85 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="text-xs text-slate-400">
          Energy Cores:{' '}
          <span className="font-mono tabular-nums text-sky-300 font-semibold">
            {progress.energyCores}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawer((d) => (d === 'upgrades' ? 'closed' : 'upgrades'))}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
              drawer === 'upgrades'
                ? 'border-sky-400/50 bg-sky-500/15 text-white'
                : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-600'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Upgrades</span>
          </button>
          <button
            type="button"
            onClick={() => setDrawer((d) => (d === 'cosmetics' ? 'closed' : 'cosmetics'))}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
              drawer === 'cosmetics'
                ? 'border-sky-400/50 bg-sky-500/15 text-white'
                : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-600'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Customise</span>
          </button>
        </div>
      </header>

      {/* Main Showcase Stage */}
      <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center px-6 py-4 gap-5 overflow-y-auto">
        <div className="text-center space-y-1">
          <h1
            className="text-2xl sm:text-4xl font-bold tracking-wider text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {selectedModel.name}
          </h1>
          <div className="text-xs text-slate-400">
            {isEquipped ? (
              <span className="text-emerald-300 font-medium">Currently Equipped</span>
            ) : isUnlocked ? (
              <span>Unlocked</span>
            ) : (
              <span>Complete Level {selectedGen - 1} to unlock</span>
            )}
          </div>
        </div>

        {/* Large Spacecraft Preview */}
        <div className="relative w-56 h-56 sm:w-72 sm:h-72 flex items-center justify-center shrink-0">
          <div
            className="absolute inset-6 rounded-full border border-slate-700/45"
          />
          <div
            className="absolute w-44 h-44 rounded-full blur-3xl opacity-25"
            style={{ backgroundColor: isUnlocked ? engineGlowHex : '#334155' }}
          />
          <div
            className="relative z-10"
            style={{
              animation: spinning ? 'hangar-orbit 10s ease-in-out infinite' : 'none',
            }}
          >
            <img
              src={previewSrc}
              alt={selectedModel.name}
              style={{
                filter: isUnlocked ? hullFilter : 'grayscale(1) brightness(0.42)',
              }}
              className="w-48 h-48 sm:w-60 sm:h-60 object-contain drop-shadow-[0_14px_30px_rgba(0,0,0,0.7)]"
            />
          </div>
          <button
            type="button"
            onClick={() => setSpinning((v) => !v)}
            aria-label={spinning ? 'Pause rotation' : 'Rotate ship'}
            className="absolute top-1 right-1 p-2 rounded-lg text-slate-400 hover:text-white cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        {/* Three Simple Performance Indicators */}
        <div className="w-full max-w-sm space-y-2.5">
          {[
            { label: 'Speed', value: speedVal, color: 'bg-sky-400' },
            { label: 'Armour', value: armourVal, color: 'bg-emerald-400' },
            { label: 'Firepower', value: firepowerVal, color: 'bg-cyan-300' },
          ].map((stat) => (
            <div key={stat.label} className="grid grid-cols-[78px_1fr_32px] items-center gap-3 text-xs">
              <span className="text-slate-300">{stat.label}</span>
              <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${stat.color}`}
                  style={{ width: `${stat.value}%` }}
                />
              </div>
              <span className="font-mono tabular-nums text-slate-400 text-right">{stat.value}</span>
            </div>
          ))}
        </div>

        {/* Primary Action: Equip (or Launch if already equipped) + Optional Upgrade Button */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {isUnlocked ? (
            isEquipped ? (
              <button
                type="button"
                onClick={onLaunchMission}
                className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-sm cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Launch Mission</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onEquipShip(selectedGen)}
                className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-sm cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Equip</span>
              </button>
            )
          ) : (
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-400 px-4 py-2.5 rounded-xl border border-slate-800">
              <Lock className="w-3.5 h-3.5" />
              <span>Locked</span>
            </div>
          )}

          {affordableUpgrade && (
            <button
              type="button"
              onClick={() => setDrawer('upgrades')}
              className="px-5 py-2.5 rounded-xl border border-sky-400/40 bg-sky-500/12 hover:bg-sky-500/22 text-sky-200 font-semibold text-sm cursor-pointer"
            >
              Upgrade Available
            </button>
          )}
        </div>

        <style>{`
          @keyframes hangar-orbit {
            0% { transform: perspective(700px) rotateY(-22deg) translateY(0px); }
            50% { transform: perspective(700px) rotateY(22deg) translateY(-5px); }
            100% { transform: perspective(700px) rotateY(-22deg) translateY(0px); }
          }
        `}</style>
      </main>

      {/* Clean Horizontal 10-Spacecraft Selection Strip */}
      <footer className="relative z-10 border-t border-slate-800/80 bg-[#040916]/90 px-4 sm:px-6 py-3 shrink-0">
        <div className="max-w-5xl mx-auto flex items-center gap-2 overflow-x-auto pb-0.5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((gen) => {
            const m = PLAYER_SHIP_MODELS[gen];
            const unlocked = gen <= progress.unlockedShipGen;
            const selected = gen === selectedGen;
            const equipped = gen === progress.equippedShipGen;
            return (
              <button
                key={gen}
                type="button"
                onClick={() => setSelectedGen(gen)}
                className={`relative shrink-0 w-24 sm:w-28 rounded-xl p-2 border transition-colors cursor-pointer text-center ${
                  selected
                    ? 'bg-sky-500/16 border-sky-400/70'
                    : 'bg-slate-950/55 border-slate-800/80 hover:border-slate-600'
                }`}
              >
                {equipped && (
                  <Check className="w-3.5 h-3.5 text-emerald-300 absolute top-1.5 right-1.5" />
                )}
                {!unlocked && (
                  <Lock className="w-3 h-3 text-slate-500 absolute top-1.5 right-1.5" />
                )}
                <img
                  src={svgToDataUrl(getPlayerShipSvg(gen, progress.cosmetics))}
                  alt={m.name}
                  className={`w-10 h-10 mx-auto object-contain ${unlocked ? '' : 'grayscale opacity-45'}`}
                />
                <div className="mt-1 text-[10px] font-semibold text-slate-200 truncate">
                  {m.name.replace('AETHER ', '').replace(' MK-', ' ')}
                </div>
              </button>
            );
          })}
        </div>
      </footer>

      {/* Optional Slide-Over Drawer for Upgrades & Customisation */}
      {drawer !== 'closed' && (
        <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-sm bg-[#060d1c]/98 border-l border-slate-800 flex flex-col shadow-2xl">
          <div className="flex items-center justify-between px-5 h-14 border-b border-slate-800/80 shrink-0">
            <h2 className="text-sm font-semibold text-white">
              {drawer === 'upgrades' ? 'Fleet Upgrades' : 'Customise Appearance'}
            </h2>
            <button
              type="button"
              onClick={() => setDrawer('closed')}
              aria-label="Close panel"
              className="text-slate-400 hover:text-white cursor-pointer p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {drawer === 'upgrades' && (
              <>
                <div className="text-xs text-slate-400 flex justify-between pb-3 border-b border-slate-800/70">
                  <span>Available Cores</span>
                  <span className="font-mono text-sky-300 font-semibold">{progress.energyCores}</span>
                </div>
                <div className="space-y-4">
                  {UPGRADE_META.map((u) => {
                    const tier = progress.shipUpgrades[u.key];
                    const maxed = tier >= 3;
                    const cost = getUpgradeCost(u.key, tier);
                    const canAfford = !maxed && progress.energyCores >= cost;
                    const plain = PLAIN_UPGRADE_COPY[u.key];
                    return (
                      <div key={u.key} className="pb-4 border-b border-slate-800/60 space-y-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-sm font-medium text-white">{plain.title}</div>
                            <div className="text-xs text-slate-400">{plain.copy}</div>
                          </div>
                          <span className="font-mono text-xs text-slate-400">{tier}/3</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex-1 flex gap-1">
                            {[0, 1, 2].map((i) => (
                              <div
                                key={i}
                                className={`h-1.5 flex-1 rounded-full ${
                                  i < tier ? 'bg-sky-400' : 'bg-slate-800'
                                }`}
                              />
                            ))}
                          </div>
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onUpgradeStat(u.key)}
                            className="px-3 py-1 rounded-md text-xs font-semibold cursor-pointer disabled:cursor-not-allowed bg-sky-400 hover:bg-sky-300 text-slate-950 disabled:bg-slate-800 disabled:text-slate-500"
                          >
                            {maxed ? 'Max' : `${cost} Cores`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-400">
                  Upgrades apply to every ship you unlock.
                </p>
              </>
            )}

            {drawer === 'cosmetics' && (
              <div className="space-y-5 text-xs">
                <div>
                  <div className="text-slate-300 font-medium mb-2">Engine Glow</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {ENGINE_GLOW_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateCosmetics({ engineGlow: opt.id })}
                        className={`px-2 py-2 rounded-lg border flex items-center gap-1.5 cursor-pointer ${
                          progress.cosmetics.engineGlow === opt.id
                            ? 'border-sky-400 bg-sky-500/15 text-white'
                            : 'border-slate-800 bg-slate-950/60 text-slate-300'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: opt.hex ?? selectedModel.engineColor }}
                        />
                        <span className="truncate">{opt.label.split(' ').pop()}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-slate-300 font-medium mb-2">Weapon Colour</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {WEAPON_COLOR_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateCosmetics({ weaponColor: opt.id })}
                        className={`px-2 py-2 rounded-lg border flex items-center gap-1.5 cursor-pointer ${
                          progress.cosmetics.weaponColor === opt.id
                            ? 'border-sky-400 bg-sky-500/15 text-white'
                            : 'border-slate-800 bg-slate-950/60 text-slate-300'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: opt.hex ?? '#38BDF8' }}
                        />
                        <span className="truncate">{opt.label.split(' ').pop()}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-slate-300 font-medium mb-2">Hull Finish</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {HULL_FINISH_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateCosmetics({ hullFinish: opt.id })}
                        className={`px-2.5 py-2 rounded-lg border flex items-center gap-2 cursor-pointer ${
                          progress.cosmetics.hullFinish === opt.id
                            ? 'border-sky-400 bg-sky-500/15 text-white'
                            : 'border-slate-800 bg-slate-950/60 text-slate-300'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-sm border border-slate-500/60 shrink-0"
                          style={{ backgroundColor: opt.swatch }}
                        />
                        <span className="truncate">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-slate-300 font-medium mb-2">Wing Lighting</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {WING_LIGHT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateCosmetics({ wingLighting: opt.id })}
                        className={`px-2 py-2 rounded-lg border truncate cursor-pointer ${
                          progress.cosmetics.wingLighting === opt.id
                            ? 'border-sky-400 bg-sky-500/15 text-white'
                            : 'border-slate-800 bg-slate-950/60 text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-slate-300 font-medium mb-2">Engine Trail</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {TRAIL_EFFECT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateCosmetics({ trailEffect: opt.id })}
                        className={`px-2.5 py-2 rounded-lg border truncate cursor-pointer ${
                          progress.cosmetics.trailEffect === opt.id
                            ? 'border-sky-400 bg-sky-500/15 text-white'
                            : 'border-slate-800 bg-slate-950/60 text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
