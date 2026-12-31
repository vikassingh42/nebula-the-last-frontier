import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Flame,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  Volume2,
  Waves,
} from 'lucide-react';
import type {
  AudioCommandSlot,
  AudioMonitorState,
  AudioSettings,
} from '../types/game';

export interface AudioCalibrationScreenProps {
  audioSettings: AudioSettings;
  audioMonitor: AudioMonitorState;
  isCalibratingQuiet: boolean;
  pendingMission: number | null;
  getAnalyserData: (timeOut: Float32Array, freqOut: Uint8Array) => boolean;
  onUpdateAudioSettings: (patch: Partial<AudioSettings>) => void;
  onEnableMic: () => Promise<boolean>;
  onDisableMic: () => void;
  onResumeAudio: () => void;
  onCalibrateQuiet: (durationMs?: number) => void;
  onSaveSettings: () => void;
  onStartMission: () => void;
  onSkipAudio: () => void;
  onExit: () => void;
}

type WizardStep = 1 | 2 | 3 | 4 | 5 | 6 | 7;
type CommandTestState = 'pending' | 'passed' | 'unreliable' | 'disabled' | 'skipped';

const STEP_META: Array<{ id: WizardStep; title: string; subtitle: string }> = [
  { id: 1, title: 'Microphone Connection', subtitle: 'Grant access & verify input' },
  { id: 2, title: 'Background Noise', subtitle: '3-second room baseline scan' },
  { id: 3, title: 'Single Clap Test', subtitle: 'Energy Shield trigger' },
  { id: 4, title: 'Double Clap Test', subtitle: 'Plasma Barrage burst' },
  { id: 5, title: 'Single Snap Test', subtitle: 'Sonic Shockwave pulse' },
  { id: 6, title: 'Double Snap Test', subtitle: 'Nova Burst ultimate' },
  { id: 7, title: 'Control Summary', subtitle: 'Review & launch mission' },
];

const COMMAND_ROWS: Array<{
  slot: AudioCommandSlot;
  gesture: string;
  ability: string;
  keyFallback: string;
  kind: 'clap' | 'snap';
}> = [
  {
    slot: 'singleClap',
    gesture: 'Single Clap',
    ability: 'Energy Shield',
    keyFallback: 'Q / Shield Button',
    kind: 'clap',
  },
  {
    slot: 'doubleClap',
    gesture: 'Double Clap',
    ability: 'Plasma Barrage',
    keyFallback: 'B / Barrage Button',
    kind: 'clap',
  },
  {
    slot: 'singleSnap',
    gesture: 'Single Snap',
    ability: 'Sonic Shockwave',
    keyFallback: 'E / Shockwave Button',
    kind: 'snap',
  },
  {
    slot: 'doubleSnap',
    gesture: 'Double Snap',
    ability: 'Nova Burst',
    keyFallback: 'X / Nova Button',
    kind: 'snap',
  },
];

function AbilityIcon({ slot }: { slot: AudioCommandSlot }) {
  switch (slot) {
    case 'singleClap':
      return <Shield className="w-4 h-4 text-sky-300" />;
    case 'doubleClap':
      return <Flame className="w-4 h-4 text-purple-300" />;
    case 'singleSnap':
      return <Waves className="w-4 h-4 text-cyan-300" />;
    case 'doubleSnap':
      return <Sparkles className="w-4 h-4 text-rose-300" />;
  }
}

export function AudioCalibrationScreen({
  audioSettings,
  audioMonitor,
  isCalibratingQuiet,
  pendingMission,
  getAnalyserData,
  onUpdateAudioSettings,
  onEnableMic,
  onDisableMic,
  onResumeAudio,
  onCalibrateQuiet,
  onSaveSettings,
  onStartMission,
  onSkipAudio,
  onExit,
}: AudioCalibrationScreenProps) {
  const [step, setStep] = useState<WizardStep>(1);
  const [testMode, setTestMode] = useState(false);
  const [noiseDone, setNoiseDone] = useState(audioSettings.calibrated);
  const [saveFeedback, setSaveFeedback] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [attemptWarning, setAttemptWarning] = useState<string | null>(null);
  const [singleFiredOnDouble, setSingleFiredOnDouble] = useState(false);
  const [doublePulseCount, setDoublePulseCount] = useState(0);
  const [testHighlightSlot, setTestHighlightSlot] = useState<AudioCommandSlot | null>(null);
  const [commandStatus, setCommandStatus] = useState<Record<AudioCommandSlot, CommandTestState>>(() => ({
    singleClap: !audioSettings.clapsEnabled
      ? 'disabled'
      : audioSettings.calibratedSteps?.singleClap ?? 'pending',
    doubleClap: !audioSettings.clapsEnabled
      ? 'disabled'
      : audioSettings.calibratedSteps?.doubleClap ?? 'pending',
    singleSnap: !audioSettings.snapsEnabled
      ? 'disabled'
      : audioSettings.calibratedSteps?.singleSnap ?? 'pending',
    doubleSnap: !audioSettings.snapsEnabled
      ? 'disabled'
      : audioSettings.calibratedSteps?.doubleSnap ?? 'pending',
  }));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const monitorRef = useRef(audioMonitor);
  const settingsRef = useRef(audioSettings);
  const lastHandledEventAtRef = useRef(audioMonitor.lastEventAt);
  const lastHandledImpulseAtRef = useRef(audioMonitor.lastImpulseAt);
  const lastHandledBelowRef = useRef(audioMonitor.lastPeakBelowThresholdAt);
  const noiseScanStartedRef = useRef(false);

  useEffect(() => {
    monitorRef.current = audioMonitor;
  }, [audioMonitor]);

  useEffect(() => {
    settingsRef.current = audioSettings;
  }, [audioSettings]);

  // Sync disabled state immediately when toggles change
  useEffect(() => {
    setCommandStatus((prev) => ({
      singleClap: !audioSettings.clapsEnabled
        ? 'disabled'
        : prev.singleClap === 'disabled'
          ? 'pending'
          : prev.singleClap,
      doubleClap: !audioSettings.clapsEnabled
        ? 'disabled'
        : prev.doubleClap === 'disabled'
          ? 'pending'
          : prev.doubleClap,
      singleSnap: !audioSettings.snapsEnabled
        ? 'disabled'
        : prev.singleSnap === 'disabled'
          ? 'pending'
          : prev.singleSnap,
      doubleSnap: !audioSettings.snapsEnabled
        ? 'disabled'
        : prev.doubleSnap === 'disabled'
          ? 'pending'
          : prev.doubleSnap,
    }));
  }, [audioSettings.clapsEnabled, audioSettings.snapsEnabled]);

  // Track completion of 3-second noise baseline scan
  useEffect(() => {
    if (isCalibratingQuiet) {
      noiseScanStartedRef.current = true;
    } else if (noiseScanStartedRef.current && audioMonitor.quietProgress >= 0.99) {
      noiseScanStartedRef.current = false;
      setNoiseDone(true);
    }
  }, [isCalibratingQuiet, audioMonitor.quietProgress]);

  // Persist passed/unreliable step statuses whenever they change
  const updateCommandState = (slot: AudioCommandSlot, nextState: CommandTestState) => {
    setCommandStatus((prev) => ({ ...prev, [slot]: nextState }));
    if (nextState === 'passed' || nextState === 'unreliable' || nextState === 'skipped') {
      onUpdateAudioSettings({
        calibratedSteps: {
          ...audioSettings.calibratedSteps,
          [slot]: nextState,
        },
      });
    }
  };

  // Detect live impulses during double-clap / double-snap tests
  useEffect(() => {
    if (audioMonitor.lastImpulseAt <= lastHandledImpulseAtRef.current) return;
    lastHandledImpulseAtRef.current = audioMonitor.lastImpulseAt;
    if (testMode) return;

    if (step === 4 && audioMonitor.lastImpulseKind === 'CLAP') {
      setDoublePulseCount((c) => Math.min(2, c + 1));
      setAttemptWarning(null);
    } else if (step === 6 && audioMonitor.lastImpulseKind === 'SNAP') {
      setDoublePulseCount((c) => Math.min(2, c + 1));
      setAttemptWarning(null);
    }
  }, [audioMonitor.lastImpulseAt, audioMonitor.lastImpulseKind, step, testMode]);

  // Handle sub-threshold sound coaching
  useEffect(() => {
    if (audioMonitor.lastPeakBelowThresholdAt <= lastHandledBelowRef.current) return;
    lastHandledBelowRef.current = audioMonitor.lastPeakBelowThresholdAt;
    if (testMode) return;
    if (step === 3 || step === 4 || step === 5 || step === 6) {
      setAttemptWarning(
        'Sound detected below trigger threshold. Clap/snap louder or raise the Microphone Sensitivity slider.'
      );
    }
  }, [audioMonitor.lastPeakBelowThresholdAt, step, testMode]);

  // Handle confirmed audio command slots for active wizard step & live Test Mode
  useEffect(() => {
    if (audioMonitor.lastEventAt <= lastHandledEventAtRef.current) return;
    if (!audioMonitor.lastSlot) return;
    lastHandledEventAtRef.current = audioMonitor.lastEventAt;
    const slot = audioMonitor.lastSlot;

    if (testMode) {
      setTestHighlightSlot(slot);
      window.setTimeout(() => {
        setTestHighlightSlot((cur) => (cur === slot ? null : cur));
      }, 1100);
      return;
    }

    if (step === 3) {
      if (slot === 'singleClap') {
        updateCommandState('singleClap', 'passed');
        setAttemptWarning(null);
      } else if (slot === 'doubleClap') {
        setAttemptWarning('Double clap detected. Try one single firm clap for this test.');
      }
    } else if (step === 4) {
      if (slot === 'doubleClap') {
        updateCommandState('doubleClap', 'passed');
        setSingleFiredOnDouble(false);
        setDoublePulseCount(2);
        setAttemptWarning(null);
      } else if (slot === 'singleClap') {
        setSingleFiredOnDouble(true);
        setDoublePulseCount(0);
        setAttemptWarning(
          'Only a single clap registered. Clap twice slightly faster inside the double-tap window.'
        );
      }
    } else if (step === 5) {
      if (slot === 'singleSnap') {
        updateCommandState('singleSnap', 'passed');
        setAttemptWarning(null);
      } else if (slot === 'doubleSnap') {
        setAttemptWarning('Double snap detected. Try one crisp snap for this test.');
      }
    } else if (step === 6) {
      if (slot === 'doubleSnap') {
        updateCommandState('doubleSnap', 'passed');
        setSingleFiredOnDouble(false);
        setDoublePulseCount(2);
        setAttemptWarning(null);
      } else if (slot === 'singleSnap') {
        setSingleFiredOnDouble(true);
        setDoublePulseCount(0);
        setAttemptWarning(
          'Only a single snap registered. Perform two crisp snaps closer together, or increase sensitivity.'
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioMonitor.lastEventAt, audioMonitor.lastSlot, step, testMode]);

  // Reset transient per-step diagnostics when changing step
  useEffect(() => {
    setAttemptWarning(null);
    setSingleFiredOnDouble(false);
    setDoublePulseCount(0);
  }, [step]);

  // Dedicated 60fps Holographic Oscilloscope + Spectrum Visualizer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const timeData = new Float32Array(512);
    const freqData = new Uint8Array(256);
    let rafId = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (nowMs: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w <= 0 || h <= 0) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const mon = monitorRef.current;
      const cfg = settingsRef.current;
      const hasLive = getAnalyserData(timeData, freqData);
      const t = nowMs / 1000;

      ctx.clearRect(0, 0, w, h);

      // Subtle cockpit reticle grid
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < w; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 36; gy < h; gy += 36) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      const midY = h * 0.48;
      const level = hasLive ? mon.level : 0.04;

      // Holographic concentric mic ring behind center
      const liveConnected = hasLive && mon.status === 'CONNECTED' && mon.streamActive;
      const cx = w * 0.5;
      const ringBase = Math.min(w, h) * 0.28;
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const radius = ringBase + rIdx * 18 + level * (24 + rIdx * 10);
        ctx.strokeStyle =
          liveConnected
            ? `rgba(34, 211, 238, ${0.24 - rIdx * 0.06})`
            : 'rgba(100, 116, 139, 0.16)';
        ctx.lineWidth = rIdx === 0 ? 1.8 : 1;
        ctx.beginPath();
        ctx.arc(cx, midY, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Trigger threshold dashed line (tracks live sensitivity slider)
      const invSens = 1 / Math.max(0.5, cfg.sensitivity);
      const activeRmsThresh = Math.max(mon.noiseFloor * 2.5 + 0.032, cfg.clapThreshold * invSens);
      const normThresh = Math.min(0.92, Math.max(0.12, activeRmsThresh * 3.1));
      const threshYTop = midY - normThresh * (h * 0.36);
      const threshYBot = midY + normThresh * (h * 0.36);

      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.52)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, threshYTop);
      ctx.lineTo(w, threshYTop);
      ctx.moveTo(0, threshYBot);
      ctx.lineTo(w, threshYBot);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(252, 211, 77, 0.78)';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`THRESHOLD`, w - 10, threshYTop - 5);

      // Frequency spectrum bars across the bottom floor
      const bars = 48;
      const barW = w / bars;
      for (let i = 0; i < bars; i++) {
        const bin = Math.min(freqData.length - 1, Math.floor((i / bars) * 96));
        const mag = hasLive
          ? freqData[bin] / 255
          : 0.04 + Math.sin(t * 2.2 + i * 0.25) * 0.025;
        const barH = Math.max(3, mag * h * 0.3);
        const isSnapBand = i > bars * 0.34;
        ctx.fillStyle = hasLive
          ? isSnapBand
            ? `rgba(129, 140, 248, ${0.22 + mag * 0.5})`
            : `rgba(34, 211, 238, ${0.22 + mag * 0.55})`
          : 'rgba(51, 65, 85, 0.35)';
        ctx.fillRect(i * barW + 2, h - barH, Math.max(2, barW - 4), barH);
      }

      // Live glowing oscilloscope waveform
      const recentHit = nowMs - mon.lastEventAt < 420;
      ctx.save();
      ctx.lineWidth = recentHit ? 2.8 : 2;
      ctx.strokeStyle =
        liveConnected
          ? recentHit
            ? '#67E8F9'
            : '#22D3EE'
          : 'rgba(148, 163, 184, 0.45)';
      ctx.shadowColor = liveConnected ? '#22D3EE' : 'transparent';
      ctx.shadowBlur = recentHit ? 18 : 8;
      ctx.beginPath();

      for (let i = 0; i < 160; i++) {
        const x = (i / 159) * w;
        const idx = Math.floor((i / 159) * (timeData.length - 1));
        const sample = hasLive
          ? timeData[idx]
          : Math.sin(t * 2.8 + i * 0.09) * 0.035;
        const y = midY + sample * (h * 0.72);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // Axis center line
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(w, midY);
      ctx.stroke();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [getAnalyserData]);

  const isListening = audioMonitor.status === 'CONNECTED' && audioMonitor.streamActive;
  const isRequesting = audioMonitor.status === 'REQUESTING';
  const showEmbedHelp =
    audioMonitor.policyBlocked ||
    (audioMonitor.isEmbedded &&
      (audioMonitor.status === 'DENIED' ||
        audioMonitor.errorCode === 'SECURITY' ||
        audioMonitor.errorCode === 'NOT_ALLOWED'));
  const standaloneUrl = typeof window !== 'undefined' ? window.location.href : '';

  const handleCopyStandaloneUrl = async () => {
    if (!standaloneUrl) return;
    try {
      await navigator.clipboard.writeText(standaloneUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted iframe
    }
  };

  const micStatusLabel = (() => {
    switch (audioMonitor.status) {
      case 'CONNECTED':
        return audioMonitor.streamActive ? 'CONNECTED · Microphone Live' : 'NOT_REQUESTED';
      case 'REQUESTING':
        return 'REQUESTING · Waiting for Permission...';
      case 'DENIED':
        return 'DENIED · Permission Blocked';
      case 'UNAVAILABLE':
        return 'UNAVAILABLE · No Active Mic';
      case 'ERROR':
        return 'ERROR · Stream Failed';
      case 'NOT_REQUESTED':
      default:
        return 'NOT_REQUESTED · Offline';
    }
  })();

  const micStatusTone =
    audioMonitor.status === 'CONNECTED' && audioMonitor.streamActive
      ? 'text-emerald-300 font-semibold'
      : audioMonitor.status === 'REQUESTING'
        ? 'text-cyan-300 font-semibold'
        : audioMonitor.status === 'DENIED' || audioMonitor.status === 'ERROR'
          ? 'text-rose-300 font-semibold'
          : audioMonitor.status === 'UNAVAILABLE'
            ? 'text-amber-300 font-semibold'
            : 'text-slate-400';

  const effectiveClapThreshold = Math.max(
    audioMonitor.noiseFloor * 2.5 + 0.032,
    audioSettings.clapThreshold / Math.max(0.5, audioSettings.sensitivity)
  );
  const effectiveSnapThreshold = Math.max(
    audioMonitor.noiseFloor * 2.2 + 0.025,
    audioSettings.snapThreshold / Math.max(0.5, audioSettings.sensitivity)
  );

  const unreliableOrUntested = useMemo(() => {
    return COMMAND_ROWS.filter((row) => {
      if (row.kind === 'clap' && !audioSettings.clapsEnabled) return false;
      if (row.kind === 'snap' && !audioSettings.snapsEnabled) return false;
      const st = commandStatus[row.slot];
      return st !== 'passed';
    });
  }, [audioSettings.clapsEnabled, audioSettings.snapsEnabled, commandStatus]);

  const handleSave = () => {
    onUpdateAudioSettings({
      calibrated: noiseDone || Object.values(commandStatus).some((s) => s === 'passed'),
    });
    onSaveSettings();
    setSaveFeedback(true);
    window.setTimeout(() => setSaveFeedback(false), 1800);
  };

  const handleRecalibrateAll = () => {
    setTestMode(false);
    setNoiseDone(false);
    setAttemptWarning(null);
    setDoublePulseCount(0);
    setSingleFiredOnDouble(false);
    setCommandStatus({
      singleClap: audioSettings.clapsEnabled ? 'pending' : 'disabled',
      doubleClap: audioSettings.clapsEnabled ? 'pending' : 'disabled',
      singleSnap: audioSettings.snapsEnabled ? 'pending' : 'disabled',
      doubleSnap: audioSettings.snapsEnabled ? 'pending' : 'disabled',
    });
    onUpdateAudioSettings({ calibrated: false, calibratedSteps: {} });
    setStep(isListening ? 2 : 1);
  };

  const handleDisableSnapsAndSkip = () => {
    onUpdateAudioSettings({
      snapsEnabled: false,
      commands: {
        ...audioSettings.commands,
        singleSnap: { ...audioSettings.commands.singleSnap, enabled: false },
        doubleSnap: { ...audioSettings.commands.doubleSnap, enabled: false },
      },
    });
    if (step === 5 || step === 6) setStep(7);
  };

  const renderStepGlyph = (s: WizardStep) => {
    const isActive = step === s;
    const isDone =
      (s === 1 && isListening) ||
      (s === 2 && noiseDone) ||
      (s === 3 && commandStatus.singleClap === 'passed') ||
      (s === 4 && commandStatus.doubleClap === 'passed') ||
      (s === 5 && (commandStatus.singleSnap === 'passed' || !audioSettings.snapsEnabled)) ||
      (s === 6 && (commandStatus.doubleSnap === 'passed' || !audioSettings.snapsEnabled));

    if (isDone && !isActive) {
      return <span className="text-emerald-300 font-mono text-xs">✓</span>;
    }
    if (isActive) {
      return <span className="text-cyan-300 font-mono text-xs">●</span>;
    }
    return <span className="text-slate-600 font-mono text-xs">0{s}</span>;
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#02050d] text-slate-100 flex flex-col overflow-hidden">
      {/* Subtle holographic radial bridge backdrop */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 24%, rgba(6, 182, 212, 0.14), rgba(2, 5, 13, 0.96) 58%), linear-gradient(180deg, rgba(8, 22, 46, 0.55), #02050d)',
        }}
      />

      {/* Top Control-Room Ribbon (Clean 3-Zone Contract) */}
      <header className="relative z-10 flex items-center justify-between gap-8 px-5 sm:px-8 h-14 border-b border-cyan-500/20 bg-[#040a18]/90 shrink-0">
        <div
          className="text-base sm:text-lg font-bold tracking-[0.22em] text-cyan-200 whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          NEBULA
        </div>
        <div className="hidden md:flex items-center gap-3 text-xs text-slate-400 whitespace-nowrap">
          <span className="text-cyan-300 font-medium">Audio Calibration Control Room</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            Step {step} / 7
          </span>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-700 hover:border-cyan-400/50 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Menu</span>
        </button>
      </header>

      {/* Asymmetric Split Control-Room Body */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden grid grid-cols-1 lg:grid-cols-[260px_1fr_320px]">
        {/* LEFT COLUMN: 7-Step Calibration Sequence Rail */}
        <aside className="border-b lg:border-b-0 lg:border-r border-slate-800/80 bg-[#040916]/75 p-4 lg:p-5 lg:overflow-y-auto">
          <h2 className="text-xs font-semibold tracking-wider text-slate-400 uppercase mb-3">
            Calibration Sequence
          </h2>
          <nav className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1.5">
            {STEP_META.map((item) => {
              const active = step === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTestMode(false);
                    setStep(item.id);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-cyan-500/14 border-cyan-400/55 text-white'
                      : 'bg-transparent border-transparent hover:bg-slate-900/70 hover:border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-5 shrink-0">{renderStepGlyph(item.id)}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{item.title}</div>
                      <div className="text-[11px] text-slate-400 truncate hidden lg:block">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Local privacy guarantee note */}
          <div className="hidden lg:block mt-6 pt-4 border-t border-slate-800/80 text-[11px] text-slate-400 leading-relaxed">
            Processed 100% locally via Web Audio API. Microphone audio never leaves your browser and is released immediately when disabled or closed.
          </div>
        </aside>

        {/* CENTER COLUMN: Live Holographic Visualizer + Active Step Panel */}
        <main className="flex flex-col min-w-0 p-4 sm:p-6 lg:overflow-y-auto gap-5">
          {/* Live Oscilloscope & Spectrum Visualizer */}
          <div className="relative h-56 sm:h-64 rounded-xl border border-cyan-500/25 bg-[#030712]/90 overflow-hidden shrink-0">
            <canvas
              ref={canvasRef}
              className="block w-full h-full"
              aria-label="Live microphone waveform visualizer"
            />
            {/* Floating top-left mic indicator */}
            <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 text-xs font-mono">
              {isListening ? (
                <Mic className="w-4 h-4 text-cyan-300" />
              ) : (
                <MicOff className="w-4 h-4 text-slate-500" />
              )}
              <span className={micStatusTone}>{micStatusLabel}</span>
            </div>
            {/* Live Peak/Level readout */}
            <div className="pointer-events-none absolute top-3 right-3 font-mono tabular-nums text-xs text-slate-300">
              <span>{Math.round(audioMonitor.level * 100)}%</span>
              <span className="text-slate-500 ml-1">INPUT</span>
            </div>
            {/* Bottom legend */}
            <div className="pointer-events-none absolute bottom-2 left-3 flex items-center gap-4 text-[10px] font-mono text-slate-400">
              <span className="text-cyan-300/90">Mid Band · Claps</span>
              <span className="text-indigo-300/90">High Band · Snaps</span>
            </div>
          </div>

          {/* Interactive Test Commands Mode OR Active 7-Step Flow */}
          {testMode ? (
            <section className="rounded-xl border border-cyan-400/35 bg-[#061024]/85 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1
                    className="text-xl sm:text-2xl font-bold tracking-wide text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Live Command Test Console
                  </h1>
                  <p className="text-sm text-slate-300 mt-1">
                    Clap or snap freely to verify each ability lights up cleanly without false triggers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTestMode(false)}
                  className="px-4 py-2 rounded-lg border border-slate-700 hover:border-cyan-400/50 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  Return to Calibration
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {COMMAND_ROWS.map((row) => {
                  const enabled =
                    row.kind === 'clap' ? audioSettings.clapsEnabled : audioSettings.snapsEnabled;
                  const lit = testHighlightSlot === row.slot;
                  return (
                    <div
                      key={row.slot}
                      className={`p-4 rounded-xl border transition-all duration-150 flex items-center justify-between gap-3 ${
                        !enabled
                          ? 'bg-slate-950/50 border-slate-800/70 opacity-50'
                          : lit
                            ? 'bg-cyan-500/22 border-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.28)]'
                            : 'bg-slate-950/70 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <AbilityIcon slot={row.slot} />
                        <div>
                          <div className="text-sm font-bold text-white">{row.gesture}</div>
                          <div className="text-xs text-slate-400">{row.ability}</div>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-semibold text-cyan-200">
                        {!enabled ? 'Disabled' : lit ? 'TRIGGERED' : 'Listening'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : (
            <section className="rounded-xl border border-slate-800/90 bg-[#060f22]/85 p-5 sm:p-6 space-y-5">
              {/* STEP 1 – MICROPHONE CONNECTION */}
              {step === 1 && (
                <>
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-cyan-300">Step 1 of 7</div>
                    <h1
                      className="text-2xl sm:text-3xl font-bold tracking-wide text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Microphone Connection
                    </h1>
                    <p className="text-sm text-slate-300 max-w-xl">
                      Connect your laptop or headset microphone so NEBULA can detect claps and finger snaps locally during combat.
                    </p>
                  </div>

                  {audioMonitor.errorMessage && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-rose-500/45 bg-rose-950/35 text-xs text-rose-100 leading-relaxed">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
                      <div className="space-y-1">
                        <div className="font-mono font-bold text-[10px] tracking-wider text-rose-300">
                          STATUS: {audioMonitor.status}
                          {audioMonitor.errorCode ? ` · ${audioMonitor.errorCode}` : ''}
                        </div>
                        <div>{audioMonitor.errorMessage}</div>
                      </div>
                    </div>
                  )}

                  {showEmbedHelp && standaloneUrl && (
                    <div className="p-4 rounded-xl border border-amber-400/45 bg-amber-950/30 space-y-3 text-xs text-amber-100 leading-relaxed">
                      <div className="font-semibold text-amber-200">
                        Embedded Preview Restriction Detected — AI Hand-Gesture Fallback Active
                      </div>
                      <p>
                        This embedded Preview iframe restricts microphone access via its Permissions Policy. The game stays fully playable right here using <strong>AI camera clap &amp; snap detection</strong> (plus HUD buttons/keys). Opening the standalone HTTPS link below is optional if you want live microphone audio too.
                      </p>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <a
                          href={standaloneUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-amber-400/50 hover:bg-amber-400/15 text-amber-100 font-semibold text-xs"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Optional: Open Standalone Tab</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleCopyStandaloneUrl()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-400/35 hover:border-amber-300 text-amber-100 font-semibold text-xs cursor-pointer"
                        >
                          {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedUrl ? 'Link Copied' : 'Copy Link'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Real-Time Environment Diagnostics */}
                  <div className="pt-3 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 text-[11px] font-mono tabular-nums text-slate-400">
                    <div>
                      Secure Context:{' '}
                      <span className={audioMonitor.diagnostics.isSecureContext ? 'text-emerald-300' : 'text-rose-300'}>
                        {audioMonitor.diagnostics.isSecureContext ? 'YES' : 'NO'}
                      </span>
                    </div>
                    <div>
                      MediaDevices:{' '}
                      <span className={audioMonitor.diagnostics.hasGetUserMedia ? 'text-emerald-300' : 'text-rose-300'}>
                        {audioMonitor.diagnostics.hasGetUserMedia ? 'READY' : 'MISSING'}
                      </span>
                    </div>
                    <div>
                      Iframe:{' '}
                      <span className={audioMonitor.diagnostics.isEmbedded ? 'text-amber-300' : 'text-emerald-300'}>
                        {audioMonitor.diagnostics.isEmbedded ? 'EMBEDDED' : 'TOP-LEVEL'}
                      </span>
                    </div>
                    <div>
                      Policy:{' '}
                      <span
                        className={
                          audioMonitor.diagnostics.policyAllowsMic === false
                            ? 'text-rose-300'
                            : audioMonitor.diagnostics.policyAllowsMic === true
                              ? 'text-emerald-300'
                              : 'text-slate-300'
                        }
                      >
                        {audioMonitor.diagnostics.policyAllowsMic === false
                          ? 'BLOCKED'
                          : audioMonitor.diagnostics.policyAllowsMic === true
                            ? 'ALLOWED'
                            : 'UNKNOWN'}
                      </span>
                    </div>
                    <div>
                      Permission:{' '}
                      <span className="text-slate-200 uppercase">
                        {audioMonitor.diagnostics.permissionState}
                      </span>
                    </div>
                    <div>
                      Last Error:{' '}
                      <span className={audioMonitor.diagnostics.lastErrorName ? 'text-rose-300' : 'text-slate-300'}>
                        {audioMonitor.diagnostics.lastErrorName ?? 'None'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {!isListening ? (
                      <button
                        type="button"
                        disabled={isRequesting || audioMonitor.policyBlocked}
                        onClick={() => {
                          void onEnableMic();
                        }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-bold text-sm cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Mic className="w-4 h-4" />
                        <span>
                          {audioMonitor.policyBlocked
                            ? 'Blocked by Preview Frame'
                            : isRequesting
                              ? 'Requesting Microphone...'
                              : audioMonitor.status === 'DENIED' ||
                                  audioMonitor.status === 'UNAVAILABLE' ||
                                  audioMonitor.status === 'ERROR'
                                ? 'RETRY'
                                : 'ENABLE MICROPHONE'}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onResumeAudio();
                          setStep(2);
                        }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm cursor-pointer"
                      >
                        <span>Continue to Noise Scan</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={onSkipAudio}
                      className="px-4 py-2.5 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-semibold text-slate-300 cursor-pointer"
                    >
                      Skip Audio Controls
                    </button>
                  </div>

                  {isListening ? (
                    <div className="inline-flex items-center gap-2 text-xs font-mono text-emerald-300">
                      <Check className="w-4 h-4" />
                      <span>Microphone Connected — live audio stream confirmed. Speak or clap to watch the waveform react.</span>
                    </div>
                  ) : audioMonitor.status === 'NOT_REQUESTED' ? (
                    <div className="text-xs font-mono text-slate-400">
                      Permission state: NOT_REQUESTED. Click ENABLE MICROPHONE to trigger the browser prompt.
                    </div>
                  ) : null}
                </>
              )}

              {/* STEP 2 – BACKGROUND NOISE (3 SECONDS) */}
              {step === 2 && (
                <>
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-cyan-300">Step 2 of 7</div>
                    <h1
                      className="text-2xl sm:text-3xl font-bold tracking-wide text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Background Noise Scan
                    </h1>
                    <p className="text-sm text-slate-300 max-w-xl">
                      Stay quiet for 3 seconds while we measure your room&apos;s ambient noise baseline and tune clap and snap thresholds automatically.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-mono tabular-nums">
                      <span className="text-slate-400">
                        {isCalibratingQuiet
                          ? 'Sampling ambient noise...'
                          : noiseDone
                            ? 'Baseline calibrated'
                            : 'Ready to scan'}
                      </span>
                      <span className="text-cyan-300">
                        {isCalibratingQuiet
                          ? `${Math.round(audioMonitor.quietProgress * 100)}%`
                          : `Floor ${(audioMonitor.noiseFloor * 100).toFixed(1)}%`}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-100"
                        style={{
                          width: `${
                            isCalibratingQuiet
                              ? Math.round(audioMonitor.quietProgress * 100)
                              : noiseDone
                                ? 100
                                : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 py-3 border-y border-slate-800/80 font-mono tabular-nums text-xs">
                    <div>
                      <div className="text-slate-400 text-[10px]">NOISE FLOOR</div>
                      <div className="text-base font-bold text-white mt-0.5">
                        {(audioSettings.noiseFloor * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-[10px]">CLAP TRIGGER</div>
                      <div className="text-base font-bold text-cyan-300 mt-0.5">
                        {(effectiveClapThreshold * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-[10px]">SNAP TRIGGER</div>
                      <div className="text-base font-bold text-indigo-300 mt-0.5">
                        {(effectiveSnapThreshold * 100).toFixed(1)}%
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {!isListening ? (
                      <button
                        type="button"
                        disabled={isRequesting || audioMonitor.policyBlocked}
                        onClick={() => {
                          void onEnableMic();
                        }}
                        className="px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-bold text-sm cursor-pointer disabled:cursor-not-allowed"
                      >
                        {audioMonitor.policyBlocked
                          ? 'Blocked by Preview Frame'
                          : isRequesting
                            ? 'Requesting...'
                            : 'ENABLE MICROPHONE'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isCalibratingQuiet}
                        onClick={() => {
                          onResumeAudio();
                          onCalibrateQuiet(3000);
                        }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-100 font-semibold text-sm cursor-pointer disabled:opacity-50"
                      >
                        <Volume2 className="w-4 h-4" />
                        <span>
                          {isCalibratingQuiet
                            ? 'Listening (Stay Quiet)...'
                            : noiseDone
                              ? 'Rescan Noise (3s)'
                              : 'Start 3-Second Scan'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setStep(audioSettings.clapsEnabled ? 3 : audioSettings.snapsEnabled ? 5 : 7)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm cursor-pointer"
                    >
                      <span>Next Step</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}

              {/* STEP 3 – SINGLE CLAP TEST */}
              {step === 3 && (
                <>
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-cyan-300">Step 3 of 7 · Energy Shield</div>
                    <h1
                      className="text-2xl sm:text-3xl font-bold tracking-wide text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Single Clap Test
                    </h1>
                    <p className="text-sm text-slate-300 max-w-xl">
                      Clap your hands <strong>once</strong> firmly in front of your microphone to confirm Energy Shield activation.
                    </p>
                  </div>

                  {commandStatus.singleClap === 'passed' ? (
                    <div className="flex items-center gap-2.5 p-3.5 rounded-lg border border-emerald-400/45 bg-emerald-950/35 text-sm font-semibold text-emerald-200">
                      <Check className="w-5 h-5 text-emerald-300" />
                      <span>Single clap detected — Energy Shield trigger ready.</span>
                    </div>
                  ) : attemptWarning ? (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-amber-400/40 bg-amber-950/30 text-xs text-amber-200">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
                      <span>{attemptWarning}</span>
                    </div>
                  ) : (
                    <div className="text-xs font-mono text-slate-400">
                      Waiting for one clear clap...
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        updateCommandState('singleClap', 'pending');
                        setAttemptWarning(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 hover:border-cyan-400/50 text-xs font-semibold text-slate-200 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Retry</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (commandStatus.singleClap !== 'passed') {
                          updateCommandState('singleClap', 'unreliable');
                        }
                        setStep(4);
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm cursor-pointer"
                    >
                      <span>{commandStatus.singleClap === 'passed' ? 'Continue to Double Clap' : 'Mark Unreliable & Continue'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}

              {/* STEP 4 – DOUBLE CLAP TEST */}
              {step === 4 && (
                <>
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-cyan-300">Step 4 of 7 · Plasma Barrage</div>
                    <h1
                      className="text-2xl sm:text-3xl font-bold tracking-wide text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Double Clap Test
                    </h1>
                    <p className="text-sm text-slate-300 max-w-xl">
                      Clap <strong>twice quickly</strong> within {audioSettings.doubleWindowMs}ms. We confirm both claps register as one Double Clap command while suppressing Single Clap.
                    </p>
                  </div>

                  {/* Live 2-impulse tracker */}
                  <div className="flex items-center gap-3 font-mono text-xs">
                    <span
                      className={`px-3 py-1.5 rounded-lg border ${
                        doublePulseCount >= 1
                          ? 'border-cyan-300 bg-cyan-500/20 text-white'
                          : 'border-slate-800 bg-slate-950/60 text-slate-500'
                      }`}
                    >
                      Clap 1 {doublePulseCount >= 1 ? '✓' : '·'}
                    </span>
                    <span
                      className={`px-3 py-1.5 rounded-lg border ${
                        doublePulseCount >= 2 || commandStatus.doubleClap === 'passed'
                          ? 'border-purple-300 bg-purple-500/22 text-white'
                          : 'border-slate-800 bg-slate-950/60 text-slate-500'
                      }`}
                    >
                      Clap 2 {doublePulseCount >= 2 || commandStatus.doubleClap === 'passed' ? '✓' : '·'}
                    </span>
                  </div>

                  {commandStatus.doubleClap === 'passed' ? (
                    <div className="flex items-center gap-2.5 p-3.5 rounded-lg border border-emerald-400/45 bg-emerald-950/35 text-sm font-semibold text-emerald-200">
                      <Check className="w-5 h-5 text-emerald-300" />
                      <span>Double clap recognized — Single Clap suppressed cleanly.</span>
                    </div>
                  ) : singleFiredOnDouble ? (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-amber-400/40 bg-amber-950/30 text-xs text-amber-200">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
                      <span>{attemptWarning}</span>
                    </div>
                  ) : attemptWarning ? (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-amber-400/40 bg-amber-950/30 text-xs text-amber-200">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
                      <span>{attemptWarning}</span>
                    </div>
                  ) : (
                    <div className="text-xs font-mono text-slate-400">
                      Waiting for two quick claps...
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        updateCommandState('doubleClap', 'pending');
                        setDoublePulseCount(0);
                        setSingleFiredOnDouble(false);
                        setAttemptWarning(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 hover:border-cyan-400/50 text-xs font-semibold text-slate-200 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Retry</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (commandStatus.doubleClap !== 'passed') {
                          updateCommandState('doubleClap', 'unreliable');
                        }
                        setStep(audioSettings.snapsEnabled ? 5 : 7);
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm cursor-pointer"
                    >
                      <span>{commandStatus.doubleClap === 'passed' ? 'Continue to Snap Tests' : 'Mark Unreliable & Continue'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}

              {/* STEP 5 – SINGLE SNAP TEST */}
              {step === 5 && (
                <>
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-indigo-300">Step 5 of 7 · Sonic Shockwave</div>
                    <h1
                      className="text-2xl sm:text-3xl font-bold tracking-wide text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Single Snap Test
                    </h1>
                    <p className="text-sm text-slate-300 max-w-xl">
                      Perform <strong>one crisp finger snap</strong> near your microphone to confirm Sonic Shockwave detection. If your mic misses snaps, you can disable snap controls anytime.
                    </p>
                  </div>

                  {!audioSettings.snapsEnabled ? (
                    <div className="p-3.5 rounded-lg border border-slate-700 bg-slate-900/60 text-xs text-slate-300">
                      Snap controls are currently disabled. You can re-enable them in the right panel or continue to the summary.
                    </div>
                  ) : commandStatus.singleSnap === 'passed' ? (
                    <div className="flex items-center gap-2.5 p-3.5 rounded-lg border border-emerald-400/45 bg-emerald-950/35 text-sm font-semibold text-emerald-200">
                      <Check className="w-5 h-5 text-emerald-300" />
                      <span>Single finger snap detected — Sonic Shockwave ready.</span>
                    </div>
                  ) : attemptWarning ? (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-amber-400/40 bg-amber-950/30 text-xs text-amber-200">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
                      <span>{attemptWarning}</span>
                    </div>
                  ) : (
                    <div className="text-xs font-mono text-slate-400">
                      Waiting for one crisp finger snap...
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        updateCommandState('singleSnap', 'pending');
                        setAttemptWarning(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 hover:border-cyan-400/50 text-xs font-semibold text-slate-200 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Retry</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDisableSnapsAndSkip}
                      className="px-4 py-2 rounded-lg border border-slate-700 hover:border-amber-400/50 text-xs font-semibold text-amber-200 cursor-pointer"
                    >
                      Disable Snap Controls
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (audioSettings.snapsEnabled && commandStatus.singleSnap !== 'passed') {
                          updateCommandState('singleSnap', 'unreliable');
                        }
                        setStep(audioSettings.snapsEnabled ? 6 : 7);
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm cursor-pointer"
                    >
                      <span>{commandStatus.singleSnap === 'passed' ? 'Continue to Double Snap' : 'Skip to Next Step'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}

              {/* STEP 6 – DOUBLE SNAP TEST */}
              {step === 6 && (
                <>
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-indigo-300">Step 6 of 7 · Nova Burst</div>
                    <h1
                      className="text-2xl sm:text-3xl font-bold tracking-wide text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Double Snap Test
                    </h1>
                    <p className="text-sm text-slate-300 max-w-xl">
                      Perform <strong>two crisp finger snaps</strong> within {audioSettings.doubleWindowMs}ms to verify Nova Burst without accidentally firing Sonic Shockwave.
                    </p>
                  </div>

                  <div className="flex items-center gap-3 font-mono text-xs">
                    <span
                      className={`px-3 py-1.5 rounded-lg border ${
                        doublePulseCount >= 1
                          ? 'border-indigo-300 bg-indigo-500/20 text-white'
                          : 'border-slate-800 bg-slate-950/60 text-slate-500'
                      }`}
                    >
                      Snap 1 {doublePulseCount >= 1 ? '✓' : '·'}
                    </span>
                    <span
                      className={`px-3 py-1.5 rounded-lg border ${
                        doublePulseCount >= 2 || commandStatus.doubleSnap === 'passed'
                          ? 'border-rose-300 bg-rose-500/20 text-white'
                          : 'border-slate-800 bg-slate-950/60 text-slate-500'
                      }`}
                    >
                      Snap 2 {doublePulseCount >= 2 || commandStatus.doubleSnap === 'passed' ? '✓' : '·'}
                    </span>
                  </div>

                  {commandStatus.doubleSnap === 'passed' ? (
                    <div className="flex items-center gap-2.5 p-3.5 rounded-lg border border-emerald-400/45 bg-emerald-950/35 text-sm font-semibold text-emerald-200">
                      <Check className="w-5 h-5 text-emerald-300" />
                      <span>Double snap recognized — Nova Burst ready.</span>
                    </div>
                  ) : attemptWarning ? (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-amber-400/40 bg-amber-950/30 text-xs text-amber-200">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
                      <span>{attemptWarning}</span>
                    </div>
                  ) : (
                    <div className="text-xs font-mono text-slate-400">
                      Waiting for two crisp finger snaps...
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        updateCommandState('doubleSnap', 'pending');
                        setDoublePulseCount(0);
                        setSingleFiredOnDouble(false);
                        setAttemptWarning(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 hover:border-cyan-400/50 text-xs font-semibold text-slate-200 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Retry</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDisableSnapsAndSkip}
                      className="px-4 py-2 rounded-lg border border-slate-700 hover:border-amber-400/50 text-xs font-semibold text-amber-200 cursor-pointer"
                    >
                      Disable Snap Controls
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (audioSettings.snapsEnabled && commandStatus.doubleSnap !== 'passed') {
                          updateCommandState('doubleSnap', 'unreliable');
                        }
                        setStep(7);
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm cursor-pointer"
                    >
                      <span>View Control Summary</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}

              {/* STEP 7 – FINAL CONTROL SUMMARY */}
              {step === 7 && (
                <>
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-cyan-300">Step 7 of 7</div>
                    <h1
                      className="text-2xl sm:text-3xl font-bold tracking-wide text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Final Control Summary
                    </h1>
                    <p className="text-sm text-slate-300">
                      Review your calibrated acoustic triggers before launching into combat.
                    </p>
                  </div>

                  <div className="divide-y divide-slate-800/80 border-y border-slate-800/80">
                    {COMMAND_ROWS.map((row) => {
                      const st = commandStatus[row.slot];
                      const active =
                        row.kind === 'clap' ? audioSettings.clapsEnabled : audioSettings.snapsEnabled;
                      const label = !active
                        ? 'Disabled'
                        : st === 'passed'
                          ? 'Verified'
                          : st === 'unreliable'
                            ? 'Unreliable'
                            : 'Untested';
                      const tone = !active
                        ? 'text-slate-500'
                        : st === 'passed'
                          ? 'text-emerald-300'
                          : 'text-amber-300';
                      return (
                        <div
                          key={row.slot}
                          className="flex flex-wrap items-center justify-between gap-3 py-3"
                        >
                          <div className="flex items-center gap-3">
                            <AbilityIcon slot={row.slot} />
                            <div className="text-sm">
                              <span className="font-semibold text-white">{row.gesture}</span>
                              <span className="text-slate-500 mx-2">=</span>
                              <span className="text-cyan-200">{row.ability}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 text-xs font-mono">
                            <span className="text-slate-500 hidden sm:inline">
                              Fallback: {row.keyFallback}
                            </span>
                            <span className={`font-bold ${tone}`}>
                              {st === 'passed' && active ? '✓ ' : !active ? '— ' : '▲ '}
                              {label}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {unreliableOrUntested.length > 0 && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-amber-400/40 bg-amber-950/30 text-xs text-amber-100 leading-relaxed">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
                      <div>
                        <strong>Heads up:</strong> {unreliableOrUntested.map((r) => r.gesture).join(', ')}{' '}
                        {unreliableOrUntested.length === 1 ? 'was' : 'were'} not verified reliably. You can raise sensitivity and retest, disable snaps if needed, or trigger those abilities reliably with the on-screen HUD buttons / keyboard keys (Q, B, E, X).
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          )}
        </main>

        {/* RIGHT COLUMN: Tuning Console & Primary Mission Entry */}
        <aside className="border-t lg:border-t-0 lg:border-l border-slate-800/80 bg-[#040a18]/85 p-5 flex flex-col gap-5 lg:overflow-y-auto">
          <div>
            <h2 className="text-xs font-semibold tracking-wider text-slate-400 uppercase mb-3">
              Acoustic Tuning
            </h2>

            {/* Sensitivity Slider */}
            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-xs">
                <span className="text-slate-200 font-medium">Microphone Sensitivity</span>
                <span className="font-mono tabular-nums text-cyan-300">
                  {audioSettings.sensitivity.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.05}
                value={audioSettings.sensitivity}
                onChange={(e) =>
                  onUpdateAudioSettings({ sensitivity: parseFloat(e.target.value) })
                }
                className="w-full accent-cyan-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500">
                <span>Less Sensitive</span>
                <span>More Sensitive</span>
              </div>
            </div>

            {/* Double-Tap Window Slider */}
            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-xs">
                <span className="text-slate-200 font-medium">Double-Tap Window</span>
                <span className="font-mono tabular-nums text-cyan-300">
                  {audioSettings.doubleWindowMs} ms
                </span>
              </div>
              <input
                type="range"
                min={280}
                max={580}
                step={20}
                value={audioSettings.doubleWindowMs}
                onChange={(e) =>
                  onUpdateAudioSettings({ doubleWindowMs: parseInt(e.target.value, 10) })
                }
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* Enable / Disable Independent Sensors & Commands */}
            <div className="space-y-2.5 pt-3 border-t border-slate-800/80">
              <label className="flex items-center justify-between gap-2 text-xs text-slate-200 cursor-pointer">
                <span>AI Hand-Gesture Claps &amp; Snaps</span>
                <input
                  type="checkbox"
                  checked={audioSettings.gestureEnabled}
                  onChange={(e) =>
                    onUpdateAudioSettings({ gestureEnabled: e.target.checked })
                  }
                  className="w-4 h-4 accent-emerald-400 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between gap-2 text-xs text-slate-200 cursor-pointer">
                <span>Clap Controls (Shield &amp; Barrage)</span>
                <input
                  type="checkbox"
                  checked={audioSettings.clapsEnabled}
                  onChange={(e) =>
                    onUpdateAudioSettings({ clapsEnabled: e.target.checked })
                  }
                  className="w-4 h-4 accent-cyan-400 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between gap-2 text-xs text-slate-200 cursor-pointer">
                <span>Snap Controls (Shockwave &amp; Nova)</span>
                <input
                  type="checkbox"
                  checked={audioSettings.snapsEnabled}
                  onChange={(e) =>
                    onUpdateAudioSettings({ snapsEnabled: e.target.checked })
                  }
                  className="w-4 h-4 accent-indigo-400 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Utility Actions */}
          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => {
                if (!isListening && !audioMonitor.policyBlocked) {
                  void onEnableMic();
                } else {
                  onResumeAudio();
                }
                setTestMode((v) => !v);
              }}
              className={`col-span-2 inline-flex items-center justify-center gap-2 py-2.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                testMode
                  ? 'bg-cyan-500/20 border-cyan-300 text-white'
                  : 'bg-slate-900/70 border-slate-700 hover:border-cyan-400/50 text-slate-200'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{testMode ? 'Exit Test Commands' : 'Test Commands'}</span>
            </button>
            <button
              type="button"
              onClick={handleRecalibrateAll}
              className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-slate-700 hover:border-cyan-400/40 text-xs font-semibold text-slate-300 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Recalibrate</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-slate-700 hover:border-emerald-400/50 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              {saveFeedback ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span className="text-emerald-300">Saved</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Settings</span>
                </>
              )}
            </button>
          </div>

          {/* Release Mic Button if Active */}
          {isListening && (
            <button
              type="button"
              onClick={() => {
                onUpdateAudioSettings({ enabled: false });
                onDisableMic();
              }}
              className="text-[11px] font-medium text-slate-400 hover:text-rose-300 text-left cursor-pointer"
            >
              Disable audio controls &amp; release microphone
            </button>
          )}

          {/* Prominent START MISSION CTA pinned cleanly to bottom */}
          <div className="mt-auto pt-4 border-t border-slate-800/80 space-y-2.5">
            <button
              type="button"
              onClick={() => {
                handleSave();
                onStartMission();
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-cyan-300 hover:to-sky-400 text-slate-950 font-bold text-sm tracking-wide shadow-[0_0_26px_rgba(34,211,238,0.35)] cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {pendingMission !== null ? `Start Mission (Level ${pendingMission})` : 'Start Mission'}
              </span>
            </button>

            <button
              type="button"
              onClick={onSkipAudio}
              className="w-full py-2 text-xs font-medium text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              Skip audio controls &amp; use buttons/keys
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
