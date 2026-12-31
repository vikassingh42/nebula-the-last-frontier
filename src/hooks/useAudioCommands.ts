import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AudioCommandSlot,
  AudioDetectedKind,
  AudioMonitorState,
  AudioSettings,
  MicDiagnostics,
  MicErrorCode,
  MicStatus,
} from '../types/game';
import { soundEngine } from '../utils/sound';

interface UseAudioCommandsOptions {
  audioSettings: AudioSettings;
  onCommand: (slot: AudioCommandSlot, kind: AudioDetectedKind) => void;
  onNoiseCalibrated?: (patch: Partial<AudioSettings>) => void;
  onPreviewBlocked?: (reason: string) => void;
}

const REFRACTORY_MS = 185;

const MIC_BLOCKED_MESSAGE =
  "Microphone access is blocked. Allow microphone access in your browser's site settings, reload the game and try again.";

function detectEmbeddedFrame(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function detectPolicyAllowsMic(): boolean | null {
  if (typeof document === 'undefined') return null;
  try {
    const doc = document as Document & {
      permissionsPolicy?: { allowsFeature?: (name: string) => boolean };
      featurePolicy?: { allowsFeature?: (name: string) => boolean };
    };
    if (typeof doc.permissionsPolicy?.allowsFeature === 'function') {
      return doc.permissionsPolicy.allowsFeature('microphone');
    }
    if (typeof doc.featurePolicy?.allowsFeature === 'function') {
      return doc.featurePolicy.allowsFeature('microphone');
    }
  } catch {
    return null;
  }
  return null;
}

function isLocalhostHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

function buildDiagnostics(
  lastErrorName: string | null = null,
  permissionState: MicDiagnostics['permissionState'] = 'unknown'
): MicDiagnostics {
  const hasMediaDevices = typeof navigator !== 'undefined' && !!navigator.mediaDevices;
  const hasGetUserMedia =
    hasMediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function';
  return {
    isSecureContext: typeof window !== 'undefined' ? window.isSecureContext : false,
    hasMediaDevices,
    hasGetUserMedia,
    isEmbedded: detectEmbeddedFrame(),
    policyAllowsMic: detectPolicyAllowsMic(),
    permissionState,
    lastErrorName,
  };
}

function createInitialMonitor(noiseFloor: number): AudioMonitorState {
  const diagnostics = buildDiagnostics();
  return {
    status: 'NOT_REQUESTED',
    streamActive: false,
    isEmbedded: diagnostics.isEmbedded,
    policyBlocked: diagnostics.policyAllowsMic === false,
    errorCode: null,
    diagnostics,
    level: 0,
    rms: 0,
    noiseFloor,
    midEnergy: 0,
    highEnergy: 0,
    quietProgress: 0,
    lastEvent: null,
    lastSlot: null,
    lastEventAt: 0,
    lastImpulseKind: null,
    lastImpulseAt: 0,
    lastPeakBelowThresholdAt: 0,
    errorMessage: null,
  };
}

function hasLiveAudioTrack(stream: MediaStream | null): boolean {
  if (!stream) return false;
  return stream.getAudioTracks().some((t) => t.readyState === 'live' && t.enabled);
}

export function useAudioCommands({
  audioSettings,
  onCommand,
  onNoiseCalibrated,
  onPreviewBlocked,
}: UseAudioCommandsOptions) {
  const [monitorState, setMonitorState] = useState<AudioMonitorState>(() =>
    createInitialMonitor(audioSettings.noiseFloor)
  );
  const [isCalibratingQuiet, setIsCalibratingQuiet] = useState(false);

  const settingsRef = useRef(audioSettings);
  const onCommandRef = useRef(onCommand);
  const onNoiseCalibratedRef = useRef(onNoiseCalibrated);
  const onPreviewBlockedRef = useRef(onPreviewBlocked);
  const calibrationModeRef = useRef(false);
  const mountedRef = useRef(true);
  const requestInFlightRef = useRef(false);
  const requestEpochRef = useRef(0);

  useEffect(() => {
    settingsRef.current = audioSettings;
  }, [audioSettings]);

  useEffect(() => {
    onCommandRef.current = onCommand;
  }, [onCommand]);

  useEffect(() => {
    onNoiseCalibratedRef.current = onNoiseCalibrated;
  }, [onNoiseCalibrated]);

  useEffect(() => {
    onPreviewBlockedRef.current = onPreviewBlocked;
  }, [onPreviewBlocked]);

  // Read Permissions API state purely for diagnostic telemetry (never gates getUserMedia!)
  useEffect(() => {
    let active = true;
    const inspectPermission = async () => {
      if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
        if (!active) return;
        setMonitorState((prev) => ({
          ...prev,
          diagnostics: { ...prev.diagnostics, permissionState: 'unsupported' },
        }));
        return;
      }
      try {
        const res = await navigator.permissions.query({
          name: 'microphone' as PermissionName,
        });
        if (!active) return;
        setMonitorState((prev) => ({
          ...prev,
          diagnostics: { ...prev.diagnostics, permissionState: res.state },
        }));
      } catch {
        if (!active) return;
        setMonitorState((prev) => ({
          ...prev,
          diagnostics: { ...prev.diagnostics, permissionState: 'unsupported' },
        }));
      }
    };
    void inspectPermission();
    return () => {
      active = false;
    };
  }, []);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastUiPushRef = useRef(0);

  const adaptiveFloorRef = useRef(audioSettings.noiseFloor);
  const prevRmsRef = useRef(0);
  const lastTriggerRef = useRef(0);
  const lastBelowPeakRef = useRef(0);
  const pendingClapTimerRef = useRef<number | null>(null);
  const pendingSnapTimerRef = useRef<number | null>(null);
  const quietSamplesRef = useRef<number[] | null>(null);
  const quietStartTimeRef = useRef(0);
  const quietEndTimeRef = useRef(0);

  const clearPendingTimers = useCallback(() => {
    if (pendingClapTimerRef.current !== null) {
      window.clearTimeout(pendingClapTimerRef.current);
      pendingClapTimerRef.current = null;
    }
    if (pendingSnapTimerRef.current !== null) {
      window.clearTimeout(pendingSnapTimerRef.current);
      pendingSnapTimerRef.current = null;
    }
  }, []);

  const releaseMediaNodes = useCallback(() => {
    clearPendingTimers();
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      sourceRef.current = null;
    }
    analyserRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.onended = null;
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      const ctxToClose = audioCtxRef.current;
      audioCtxRef.current = null;
      void ctxToClose.close().catch(() => {});
    }
    quietSamplesRef.current = null;
  }, [clearPendingTimers]);

  const stopAudioPipeline = useCallback(
    (
      nextStatus: MicStatus,
      errorMessage: string | null = null,
      errorCode: MicErrorCode = null
    ) => {
      requestEpochRef.current += 1;
      requestInFlightRef.current = false;
      releaseMediaNodes();
      if (!mountedRef.current) return;
      setIsCalibratingQuiet(false);
      setMonitorState((prev) => ({
        ...prev,
        status: nextStatus,
        streamActive: false,
        errorCode,
        level: 0,
        rms: 0,
        midEnergy: 0,
        highEnergy: 0,
        quietProgress: 0,
        errorMessage,
      }));
    },
    [releaseMediaNodes]
  );

  const dispatchSlot = useCallback((slot: AudioCommandSlot, kind: AudioDetectedKind) => {
    const now = performance.now();
    if (!mountedRef.current) return;
    setMonitorState((prev) => ({
      ...prev,
      lastEvent: kind,
      lastSlot: slot,
      lastEventAt: now,
    }));
    onCommandRef.current(slot, kind);
  }, []);

  const getAnalyserData = useCallback((timeOut: Float32Array, freqOut: Uint8Array): boolean => {
    const analyser = analyserRef.current;
    const stream = streamRef.current;
    if (!analyser || !hasLiveAudioTrack(stream)) return false;
    analyser.getFloatTimeDomainData(timeOut as Float32Array<ArrayBuffer>);
    analyser.getByteFrequencyData(freqOut as Uint8Array<ArrayBuffer>);
    return true;
  }, []);

  const resumeAudio = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  }, []);

  const startLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const analyser = analyserRef.current;
    const ctx = audioCtxRef.current;
    if (!analyser || !ctx) return;

    const timeData = new Float32Array(analyser.fftSize);
    const freqData = new Uint8Array(analyser.frequencyBinCount);
    const hzPerBin = ctx.sampleRate / analyser.fftSize;
    const midStart = Math.max(1, Math.floor(420 / hzPerBin));
    const midEnd = Math.min(freqData.length - 1, Math.ceil(1950 / hzPerBin));
    const highStart = Math.min(freqData.length - 1, Math.floor(2000 / hzPerBin));
    const highEnd = Math.min(freqData.length - 1, Math.ceil(6800 / hzPerBin));

    const tick = (nowMs: number) => {
      if (!mountedRef.current || !analyserRef.current || !audioCtxRef.current) {
        return;
      }

      if (!hasLiveAudioTrack(streamRef.current)) {
        stopAudioPipeline(
          'UNAVAILABLE',
          'Microphone stream ended. Reconnect your device and click Retry, or use AI hand-gesture clap/snap detection.',
          'DISCONNECTED'
        );
        return;
      }

      analyser.getFloatTimeDomainData(timeData);
      analyser.getByteFrequencyData(freqData);

      let sumSq = 0;
      let peak = 0;
      for (let i = 0; i < timeData.length; i++) {
        const s = timeData[i];
        const abs = Math.abs(s);
        sumSq += s * s;
        if (abs > peak) peak = abs;
      }
      const rms = Math.sqrt(sumSq / timeData.length);

      let midSum = 0;
      let midCount = 0;
      for (let i = midStart; i <= midEnd; i++) {
        midSum += freqData[i];
        midCount++;
      }
      let highSum = 0;
      let highCount = 0;
      for (let i = highStart; i <= highEnd; i++) {
        highSum += freqData[i];
        highCount++;
      }
      const midAvg = midCount > 0 ? midSum / midCount / 255 : 0;
      const highAvg = highCount > 0 ? highSum / highCount / 255 : 0;

      // 3-second ambient quiet calibration capture
      let quietProgress = 0;
      if (quietSamplesRef.current !== null) {
        quietSamplesRef.current.push(rms);
        const total = Math.max(1, quietEndTimeRef.current - quietStartTimeRef.current);
        quietProgress = Math.max(0, Math.min(1, (nowMs - quietStartTimeRef.current) / total));
        if (nowMs >= quietEndTimeRef.current) {
          const samples = quietSamplesRef.current.slice().sort((a, b) => a - b);
          quietSamplesRef.current = null;
          setIsCalibratingQuiet(false);
          quietProgress = 1;
          if (samples.length > 0) {
            const p75 = samples[Math.floor(samples.length * 0.75)] ?? 0.018;
            const noiseFloor = Math.max(0.008, Math.min(0.095, p75));
            const clapThreshold = Math.max(0.082, Math.min(0.32, noiseFloor * 3.8 + 0.052));
            const snapThreshold = Math.max(0.065, Math.min(0.28, noiseFloor * 3.0 + 0.04));
            adaptiveFloorRef.current = noiseFloor;
            onNoiseCalibratedRef.current?.({
              noiseFloor,
              clapThreshold,
              snapThreshold,
              calibrated: true,
            });
          }
        }
      }

      const cfg = settingsRef.current;
      const sensitivity = Math.max(0.5, Math.min(2.0, cfg.sensitivity || 1.0));
      const invSens = 1 / sensitivity;
      const floor = adaptiveFloorRef.current;

      const clapMin = Math.max(floor * 2.5 + 0.032, cfg.clapThreshold * invSens);
      const snapMin = Math.max(floor * 2.2 + 0.025, cfg.snapThreshold * invSens);
      const transient = rms - prevRmsRef.current;
      const sharpPeak = peak > Math.max(clapMin * 1.32, snapMin * 1.32);

      const suppressed = !calibrationModeRef.current && nowMs < soundEngine.getSfxSuppressedUntil();
      const canTrigger =
        quietSamplesRef.current === null &&
        !suppressed &&
        nowMs - lastTriggerRef.current >= REFRACTORY_MS;

      if (canTrigger && sharpPeak && transient > 0.024) {
        const isHighDominant = highAvg > midAvg * 1.15 && highAvg > 0.125;
        const looksLikeSnap = cfg.snapsEnabled && isHighDominant && rms >= snapMin;
        const looksLikeClap =
          cfg.clapsEnabled && rms >= clapMin && (midAvg > 0.11 || peak > clapMin * 1.7);

        if (looksLikeSnap || looksLikeClap) {
          lastTriggerRef.current = nowMs;
          const kind: AudioDetectedKind = looksLikeSnap ? 'SNAP' : 'CLAP';
          const doubleWin = Math.max(260, Math.min(640, cfg.doubleWindowMs || 420));

          if (kind === 'CLAP') {
            if (pendingClapTimerRef.current !== null) {
              window.clearTimeout(pendingClapTimerRef.current);
              pendingClapTimerRef.current = null;
              setMonitorState((prev) => ({
                ...prev,
                lastImpulseKind: 'CLAP',
                lastImpulseAt: nowMs,
              }));
              dispatchSlot('doubleClap', 'CLAP');
            } else {
              if (pendingSnapTimerRef.current !== null) {
                window.clearTimeout(pendingSnapTimerRef.current);
                pendingSnapTimerRef.current = null;
              }
              setMonitorState((prev) => ({
                ...prev,
                lastEvent: 'CLAP',
                lastImpulseKind: 'CLAP',
                lastImpulseAt: nowMs,
                lastEventAt: nowMs,
              }));
              pendingClapTimerRef.current = window.setTimeout(() => {
                pendingClapTimerRef.current = null;
                dispatchSlot('singleClap', 'CLAP');
              }, doubleWin);
            }
          } else {
            if (pendingSnapTimerRef.current !== null) {
              window.clearTimeout(pendingSnapTimerRef.current);
              pendingSnapTimerRef.current = null;
              setMonitorState((prev) => ({
                ...prev,
                lastImpulseKind: 'SNAP',
                lastImpulseAt: nowMs,
              }));
              dispatchSlot('doubleSnap', 'SNAP');
            } else {
              if (pendingClapTimerRef.current !== null) {
                window.clearTimeout(pendingClapTimerRef.current);
                pendingClapTimerRef.current = null;
              }
              setMonitorState((prev) => ({
                ...prev,
                lastEvent: 'SNAP',
                lastImpulseKind: 'SNAP',
                lastImpulseAt: nowMs,
                lastEventAt: nowMs,
              }));
              pendingSnapTimerRef.current = window.setTimeout(() => {
                pendingSnapTimerRef.current = null;
                dispatchSlot('singleSnap', 'SNAP');
              }, doubleWin);
            }
          }
        } else if (transient > 0.024 && rms > floor * 2.1 && rms < Math.min(clapMin, snapMin)) {
          lastBelowPeakRef.current = nowMs;
        }
      } else if (
        canTrigger &&
        quietSamplesRef.current === null &&
        transient > 0.026 &&
        rms > floor * 2.2 &&
        rms < Math.min(clapMin, snapMin)
      ) {
        lastBelowPeakRef.current = nowMs;
      } else if (rms < floor * 2.2) {
        adaptiveFloorRef.current = floor * 0.992 + rms * 0.008;
      }

      prevRmsRef.current = rms * 0.55 + prevRmsRef.current * 0.45;

      if (nowMs - lastUiPushRef.current > 50) {
        lastUiPushRef.current = nowMs;
        const normalized = Math.max(0, Math.min(1, rms * 4.2));
        setMonitorState((prev) => ({
          ...prev,
          level: normalized,
          rms,
          noiseFloor: adaptiveFloorRef.current,
          midEnergy: midAvg,
          highEnergy: highAvg,
          quietProgress,
          lastPeakBelowThresholdAt: lastBelowPeakRef.current,
        }));
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [dispatchSlot, stopAudioPipeline]);

  /**
   * Always invoked directly inside a user button click handler.
   * Calls navigator.mediaDevices.getUserMedia({ audio: true }) synchronously
   * without awaiting permissions.query or any state change.
   * Never redirects externally; triggers AI gesture fallback cleanly if Preview blocks mic.
   */
  const enableMic = useCallback(async (): Promise<boolean> => {
    const diag = buildDiagnostics(null, monitorState.diagnostics.permissionState);
    const isEmbedded = diag.isEmbedded;
    const policyBlocked = diag.policyAllowsMic === false;

    if (requestInFlightRef.current) {
      return false;
    }

    if (
      hasLiveAudioTrack(streamRef.current) &&
      audioCtxRef.current &&
      audioCtxRef.current.state !== 'closed'
    ) {
      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => {});
      }
      setMonitorState((prev) => ({
        ...prev,
        status: 'CONNECTED',
        streamActive: true,
        isEmbedded,
        policyBlocked: false,
        diagnostics: diag,
        errorCode: null,
        errorMessage: null,
      }));
      if (rafRef.current === null) {
        startLoop();
      }
      return true;
    }

    if (!diag.isSecureContext && !isLocalhostHost()) {
      setMonitorState((prev) => ({
        ...prev,
        status: 'ERROR',
        streamActive: false,
        isEmbedded,
        policyBlocked,
        diagnostics: diag,
        errorCode: 'INSECURE_CONTEXT',
        errorMessage:
          'Microphone access requires HTTPS (or localhost). AI hand-gesture clap & snap recognition stays available in-game.',
      }));
      return false;
    }

    if (!diag.hasMediaDevices || !diag.hasGetUserMedia) {
      setMonitorState((prev) => ({
        ...prev,
        status: 'UNAVAILABLE',
        streamActive: false,
        isEmbedded,
        policyBlocked,
        diagnostics: diag,
        errorCode: 'UNSUPPORTED',
        errorMessage:
          'Microphone API (navigator.mediaDevices.getUserMedia) is unavailable in this browser. AI hand-gesture clap & snap recognition stays available.',
      }));
      return false;
    }

    if (policyBlocked) {
      const msg = isEmbedded
        ? 'Embedded Preview Permissions Policy explicitly blocks microphone access (allowsFeature("microphone") === false). AI hand-gesture clap & snap recognition has been enabled automatically so you can play right here inside Preview.'
        : "This page's Permissions Policy blocks microphone access. AI hand-gesture clap & snap recognition has been enabled automatically.";
      setMonitorState((prev) => ({
        ...prev,
        status: 'DENIED',
        streamActive: false,
        isEmbedded,
        policyBlocked: true,
        diagnostics: diag,
        errorCode: 'POLICY_BLOCKED',
        errorMessage: msg,
      }));
      onPreviewBlockedRef.current?.('Permissions Policy blocks microphone');
      return false;
    }

    const epoch = ++requestEpochRef.current;
    requestInFlightRef.current = true;
    setMonitorState((prev) => ({
      ...prev,
      status: 'REQUESTING',
      streamActive: false,
      isEmbedded,
      policyBlocked: false,
      diagnostics: diag,
      errorCode: null,
      errorMessage: null,
    }));

    // Call getUserMedia directly inside the user gesture before any await
    let streamPromise: Promise<MediaStream>;
    try {
      streamPromise = navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (syncErr) {
      requestInFlightRef.current = false;
      const errName = syncErr instanceof Error ? syncErr.name : 'SyncError';
      const mapped = mapMediaError(errName, isEmbedded);
      if (mountedRef.current) {
        setMonitorState((prev) => ({
          ...prev,
          status: mapped.status,
          streamActive: false,
          isEmbedded,
          diagnostics: { ...diag, lastErrorName: errName },
          errorCode: mapped.code,
          errorMessage: mapped.message,
        }));
        if (isEmbedded && (mapped.code === 'NOT_ALLOWED' || mapped.code === 'SECURITY')) {
          onPreviewBlockedRef.current?.(errName);
        }
      }
      return false;
    }

    try {
      const stream = await streamPromise;

      if (!mountedRef.current || epoch !== requestEpochRef.current) {
        stream.getTracks().forEach((t) => {
          try {
            t.stop();
          } catch {
            // Ignore
          }
        });
        return false;
      }

      if (!hasLiveAudioTrack(stream)) {
        stream.getTracks().forEach((t) => t.stop());
        requestInFlightRef.current = false;
        setMonitorState((prev) => ({
          ...prev,
          status: 'UNAVAILABLE',
          streamActive: false,
          isEmbedded,
          diagnostics: { ...diag, lastErrorName: 'NoLiveAudioTrack' },
          errorCode: 'NOT_FOUND',
          errorMessage:
            'No live microphone audio track was returned. Verify your microphone is connected, or use AI hand-gesture clap/snap detection.',
        }));
        return false;
      }

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) {
        stream.getTracks().forEach((t) => t.stop());
        requestInFlightRef.current = false;
        setMonitorState((prev) => ({
          ...prev,
          status: 'UNAVAILABLE',
          streamActive: false,
          isEmbedded,
          diagnostics: { ...diag, lastErrorName: 'NoAudioContext' },
          errorCode: 'UNSUPPORTED',
          errorMessage: 'Web Audio API is unavailable in this browser.',
        }));
        return false;
      }

      releaseMediaNodes();

      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.16;
      // Intentionally do NOT connect to ctx.destination to avoid feedback
      source.connect(analyser);

      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }

      if (!mountedRef.current || epoch !== requestEpochRef.current) {
        try {
          source.disconnect();
        } catch {
          // Ignore
        }
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close().catch(() => {});
        return false;
      }

      stream.getTracks().forEach((track) => {
        track.onended = () => {
          stopAudioPipeline(
            'UNAVAILABLE',
            'Microphone disconnected. Reconnect your device or continue with AI hand-gesture clap/snap detection.',
            'DISCONNECTED'
          );
        };
      });

      streamRef.current = stream;
      audioCtxRef.current = ctx;
      sourceRef.current = source;
      analyserRef.current = analyser;
      adaptiveFloorRef.current = settingsRef.current.noiseFloor;
      prevRmsRef.current = 0;
      requestInFlightRef.current = false;

      setMonitorState((prev) => ({
        ...prev,
        status: 'CONNECTED',
        streamActive: true,
        isEmbedded,
        policyBlocked: false,
        diagnostics: { ...diag, permissionState: 'granted', lastErrorName: null },
        errorCode: null,
        errorMessage: null,
      }));
      startLoop();
      return true;
    } catch (err) {
      if (!mountedRef.current || epoch !== requestEpochRef.current) {
        return false;
      }
      requestInFlightRef.current = false;
      const name = err instanceof Error ? err.name : 'UnknownError';
      const mapped = mapMediaError(name, isEmbedded);
      setMonitorState((prev) => ({
        ...prev,
        status: mapped.status,
        streamActive: false,
        isEmbedded,
        policyBlocked: mapped.code === 'SECURITY' && isEmbedded,
        diagnostics: { ...diag, lastErrorName: name },
        errorCode: mapped.code,
        errorMessage: mapped.message,
      }));
      if (isEmbedded && (mapped.code === 'NOT_ALLOWED' || mapped.code === 'SECURITY')) {
        onPreviewBlockedRef.current?.(name);
      }
      return false;
    }
  }, [monitorState.diagnostics.permissionState, releaseMediaNodes, startLoop, stopAudioPipeline]);

  const disableMic = useCallback(() => {
    stopAudioPipeline('NOT_REQUESTED', null, null);
  }, [stopAudioPipeline]);

  const calibrateQuietSample = useCallback(
    (durationMs = 3000) => {
      resumeAudio();
      if (!analyserRef.current || !hasLiveAudioTrack(streamRef.current)) return;
      clearPendingTimers();
      const now = performance.now();
      quietSamplesRef.current = [];
      quietStartTimeRef.current = now;
      quietEndTimeRef.current = now + durationMs;
      setIsCalibratingQuiet(true);
      setMonitorState((prev) => ({ ...prev, quietProgress: 0 }));
    },
    [clearPendingTimers, resumeAudio]
  );

  const setCalibrationMode = useCallback((active: boolean) => {
    calibrationModeRef.current = active;
  }, []);

  useEffect(() => {
    if ((!audioSettings.enabled || audioSettings.skipped) && !requestInFlightRef.current) {
      if (streamRef.current || audioCtxRef.current) {
        stopAudioPipeline('NOT_REQUESTED', null, null);
      }
    }
  }, [audioSettings.enabled, audioSettings.skipped, stopAudioPipeline]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestEpochRef.current += 1;
      requestInFlightRef.current = false;
      releaseMediaNodes();
    };
  }, [releaseMediaNodes]);

  return {
    monitorState,
    isCalibratingQuiet,
    enableMic,
    disableMic,
    resumeAudio,
    calibrateQuietSample,
    setCalibrationMode,
    getAnalyserData,
  };
}

function mapMediaError(
  name: string,
  isEmbedded: boolean
): { status: MicStatus; code: MicErrorCode; message: string } {
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return {
      status: 'DENIED',
      code: 'NOT_ALLOWED',
      message: isEmbedded
        ? `${MIC_BLOCKED_MESSAGE} Inside this embedded Preview, AI hand-gesture clap & snap recognition has been enabled automatically so you can keep playing without leaving.`
        : MIC_BLOCKED_MESSAGE,
    };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return {
      status: 'UNAVAILABLE',
      code: 'NOT_FOUND',
      message:
        'No microphone was detected on this device. Connect a microphone or rely on AI hand-gesture clap & snap recognition.',
    };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return {
      status: 'UNAVAILABLE',
      code: 'NOT_READABLE',
      message:
        'Your microphone is currently unavailable or used by another app. Close the other app and click Retry, or use AI hand-gesture recognition.',
    };
  }
  if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError') {
    return {
      status: 'ERROR',
      code: 'OVERCONSTRAINED',
      message:
        'Your microphone does not support the requested audio settings. Try another device and click Retry.',
    };
  }
  if (name === 'SecurityError') {
    return {
      status: 'DENIED',
      code: 'SECURITY',
      message: isEmbedded
        ? 'Microphone access is restricted by this embedded Preview iframe Permissions Policy. AI hand-gesture clap & snap recognition has been enabled automatically.'
        : 'Microphone access was blocked by browser security or Permissions Policy.',
    };
  }
  return {
    status: 'ERROR',
    code: 'UNKNOWN',
    message:
      'Unable to open the microphone stream. Click Retry or continue with AI hand-gesture clap & snap recognition.',
  };
}
