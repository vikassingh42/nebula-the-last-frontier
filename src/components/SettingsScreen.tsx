import { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Mic,
  MousePointerClick,
  RotateCcw,
  Sliders,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DIFFICULTY_CONFIG, SENSITIVITY_CONFIG } from '../data/gameData';
import type {
  AudioMonitorState,
  AudioSettings,
  Difficulty,
  GameSettings,
  SensitivityPreset,
} from '../types/game';

interface SettingsScreenProps {
  settings: GameSettings;
  cameraReady: boolean;
  audioMonitor: AudioMonitorState;
  initialSection?: 'controls' | 'general';
  returnLabel?: string;
  onBack: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onUpdateAudioSettings: (patch: Partial<AudioSettings>) => void;
  onOpenHandCalibration: () => void;
  onOpenAudioTest: () => void;
  onResetTutorials: () => void;
  onResetProgress: () => void;
}

export function SettingsScreen({
  settings,
  cameraReady,
  audioMonitor,
  initialSection = 'controls',
  returnLabel = 'Back',
  onBack,
  onUpdateSettings,
  onUpdateAudioSettings,
  onOpenHandCalibration,
  onOpenAudioTest,
  onResetTutorials,
  onResetProgress,
}: SettingsScreenProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const micConnected =
    audioMonitor.status === 'CONNECTED' &&
    audioMonitor.streamActive &&
    settings.audio.enabled &&
    !settings.audio.skipped;

  const micStatusLabel = micConnected
    ? 'Connected'
    : audioMonitor.policyBlocked
      ? 'Unavailable here (hand gestures active)'
      : !settings.audio.enabled || settings.audio.skipped
        ? 'Off'
        : 'Not Connected';

  return (
    <main className="fixed inset-0 z-40 bg-[#03060f]/95 backdrop-blur-sm overflow-y-auto">
      <div className="max-w-2xl mx-auto px-5 py-6 sm:py-8 space-y-6">
        {/* Clean Header */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-sky-300" />
            <h1
              className="text-2xl font-bold tracking-wider text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {initialSection === 'controls' ? 'Controls & Settings' : 'Settings'}
            </h1>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 hover:border-sky-400/50 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{returnLabel}</span>
          </button>
        </div>

        {/* UNIFIED CONTROLS SECTION — 3 Simple Categories */}
        <section className="space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-300/90">
            Controls
          </h2>

          {/* 1. Camera and Hand Controls */}
          <div className="rounded-xl bg-[#070f1f]/90 border border-slate-800/90 p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Camera className="w-5 h-5 text-sky-300 mt-0.5 shrink-0" />
                <div>
                  <h3 className="text-sm font-semibold text-white">Camera and Hand Controls</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Move your left hand to steer. Pinch your right hand to fire.
                  </p>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer shrink-0">
                <span>{settings.controlMode === 'GESTURE' ? 'On' : 'Off'}</span>
                <input
                  type="checkbox"
                  checked={settings.controlMode === 'GESTURE'}
                  onChange={(e) =>
                    onUpdateSettings({
                      controlMode: e.target.checked ? 'GESTURE' : 'MOUSE_KEYBOARD',
                    })
                  }
                  className="accent-sky-400 w-4 h-4 cursor-pointer"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-800/70">
              <div className="flex items-center gap-4">
                {/* Small clean visual demonstration of recognized gestures */}
                <svg
                  viewBox="0 0 92 42"
                  className="w-23 h-10.5 rounded-lg bg-[#040914] border border-slate-800 shrink-0"
                  aria-label="Hand gesture guide"
                >
                  <path
                    d="M14 21 H34 M14 21 L19 16 M14 21 L19 26 M34 21 L29 16 M34 21 L29 26"
                    stroke="#38BDF8"
                    strokeWidth="2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <line x1="46" y1="8" x2="46" y2="34" stroke="#1E293B" strokeWidth="1.5" />
                  <circle cx="66" cy="22" r="5" fill="none" stroke="#67E8F9" strokeWidth="2" />
                  <line x1="66" y1="10" x2="66" y2="15" stroke="#67E8F9" strokeWidth="2" strokeLinecap="round" />
                  <line x1="76" y1="13" x2="73" y2="17" stroke="#67E8F9" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
                <div className="text-xs">
                  <div className="text-slate-400">Camera status</div>
                  <div
                    className={`font-semibold ${
                      cameraReady ? 'text-emerald-300' : 'text-slate-300'
                    }`}
                  >
                    {cameraReady ? 'Connected' : 'Not Connected'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenHandCalibration}
                className="px-4 py-2 rounded-lg bg-sky-500/18 hover:bg-sky-500/30 border border-sky-400/40 text-xs font-semibold text-sky-100 cursor-pointer"
              >
                Calibrate
              </button>
            </div>
          </div>

          {/* 2. Audio Commands */}
          <div className="rounded-xl bg-[#070f1f]/90 border border-slate-800/90 p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Mic className="w-5 h-5 text-emerald-300 mt-0.5 shrink-0" />
                <div>
                  <h3 className="text-sm font-semibold text-white">Audio Commands</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Trigger special abilities with simple claps or finger snaps.
                  </p>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer shrink-0">
                <span>{settings.audio.enabled && !settings.audio.skipped ? 'On' : 'Off'}</span>
                <input
                  type="checkbox"
                  checked={settings.audio.enabled && !settings.audio.skipped}
                  onChange={(e) =>
                    onUpdateAudioSettings({
                      enabled: e.target.checked,
                      skipped: !e.target.checked,
                    })
                  }
                  className="accent-emerald-400 w-4 h-4 cursor-pointer"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/70">
              <div className="text-xs">
                <div className="text-slate-400">Microphone status</div>
                <div
                  className={`font-semibold ${
                    micConnected ? 'text-emerald-300' : 'text-slate-300'
                  }`}
                >
                  {micStatusLabel}
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenAudioTest}
                className="px-4 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-xs font-semibold text-emerald-100 cursor-pointer"
              >
                Test Microphone
              </button>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-2 text-xs text-slate-300">
              <div>
                <span className="text-slate-400">One clap:</span> Energy Shield
              </div>
              <div>
                <span className="text-slate-400">Two claps:</span> Plasma Barrage
              </div>
              <div>
                <span className="text-slate-400">One snap:</span> Sonic Shockwave
              </div>
              <div>
                <span className="text-slate-400">Two snaps:</span> Nova Burst
              </div>
            </div>
          </div>

          {/* 3. Alternative Controls */}
          <div className="rounded-xl bg-[#070f1f]/90 border border-slate-800/90 p-5 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <MousePointerClick className="w-5 h-5 text-cyan-300 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-white">Mouse and Keyboard</h3>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  Use this alternative anytime if your camera or microphone is unavailable. Move with your mouse or arrow keys, click or press Space to fire, and click icons for abilities.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  controlMode:
                    settings.controlMode === 'MOUSE_KEYBOARD' ? 'GESTURE' : 'MOUSE_KEYBOARD',
                })
              }
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold shrink-0 cursor-pointer border ${
                settings.controlMode === 'MOUSE_KEYBOARD'
                  ? 'bg-sky-400 text-slate-950 border-sky-300'
                  : 'bg-slate-900/70 text-slate-200 border-slate-700 hover:border-sky-400/50'
              }`}
            >
              {settings.controlMode === 'MOUSE_KEYBOARD' ? 'Active' : 'Use'}
            </button>
          </div>
        </section>

        {/* General Audio & Display */}
        <section className="rounded-xl bg-[#070f1f]/90 border border-slate-800/90 p-5 space-y-5">
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-300/90">
            Game Preferences
          </h2>

          <div>
            <div className="text-xs text-slate-300 mb-2">Difficulty</div>
            <div className="grid grid-cols-3 gap-2">
              {(['EASY', 'NORMAL', 'HARD'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onUpdateSettings({ difficulty: d })}
                  className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                    settings.difficulty === d
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-slate-950/60 text-slate-300 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {DIFFICULTY_CONFIG[d].label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                Sound Effects
              </span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ muted: !settings.muted })}
                className="text-sky-300 hover:text-sky-200 cursor-pointer"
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
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-800/70">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <HelpCircle className="w-4 h-4 text-sky-300" />
              <span>In-game tips</span>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={onResetTutorials}
                className="text-xs text-sky-300 hover:text-sky-200 cursor-pointer"
              >
                Replay tips
              </button>
              <input
                type="checkbox"
                checked={settings.showTutorials}
                onChange={(e) => onUpdateSettings({ showTutorials: e.target.checked })}
                className="accent-sky-400 w-4 h-4 cursor-pointer"
              />
            </div>
          </div>
        </section>

        {/* Optional Collapsed Advanced Settings */}
        <section className="rounded-xl bg-[#070f1f]/70 border border-slate-800/80 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="w-full flex items-center justify-between px-5 py-3.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            <span>Advanced Settings</span>
            {showAdvanced ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {showAdvanced && (
            <div className="px-5 pb-5 pt-2 border-t border-slate-800/70 space-y-4">
              <div>
                <div className="text-xs text-slate-300 mb-2">Hand Movement Sensitivity</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['LOW', 'MEDIUM', 'HIGH'] as SensitivityPreset[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => onUpdateSettings({ sensitivity: p })}
                      className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                        settings.sensitivity === p
                          ? 'bg-sky-400 text-slate-950 border-sky-300'
                          : 'bg-slate-950/60 text-slate-300 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {SENSITIVITY_CONFIG[p].label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer pt-2 border-t border-slate-800/60">
                <span>Camera-based clap &amp; snap detection</span>
                <input
                  type="checkbox"
                  checked={settings.audio.gestureEnabled}
                  onChange={(e) => onUpdateAudioSettings({ gestureEnabled: e.target.checked })}
                  className="accent-sky-400 w-4 h-4 cursor-pointer"
                />
              </label>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
                <span className="text-xs text-slate-400">Detailed mic setup &amp; diagnostics</span>
                <button
                  type="button"
                  onClick={onOpenAudioTest}
                  className="text-xs font-semibold text-sky-300 hover:text-sky-200 cursor-pointer"
                >
                  Open audio tuning
                </button>
              </div>

              <div className="pt-3 border-t border-slate-800/60">
                {!confirmReset ? (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">Reset all campaign progress</span>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/35 text-xs font-semibold text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Progress</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-rose-950/35 border border-rose-500/35">
                    <span className="text-xs text-rose-200">
                      This clears unlocked ships, upgrades, and scores. Continue?
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-3 py-1 rounded-md border border-slate-700 text-xs text-slate-200 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onResetProgress();
                          setConfirmReset(false);
                        }}
                        className="px-3 py-1 rounded-md bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        Confirm Reset
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
