import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FilesetResolver,
  HandLandmarker,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import { SENSITIVITY_CONFIG } from '../data/gameData';
import type {
  AudioCommandSlot,
  CameraStatus,
  GameSettings,
  TrackingState,
} from '../types/game';

const HAND_CONNECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];

const INITIAL_TRACKING: TrackingState = {
  leftDetected: false,
  rawLeftPalmX: null,
  mappedLeftX: null,
  rightDetected: false,
  rightPinching: false,
  rightOpenPalm: false,
  handsCount: 0,
  visualClapAt: 0,
  visualSnapAt: 0,
  visualLastKind: null,
  palmDistance: null,
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function dist2D(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function getPalmCenter(lm: NormalizedLandmark[]): { x: number; y: number } {
  return {
    x: (lm[0].x + lm[5].x + lm[9].x + lm[17].x) * 0.25,
    y: (lm[0].y + lm[5].y + lm[9].y + lm[17].y) * 0.25,
  };
}

function getPalmScale(lm: NormalizedLandmark[]): number {
  if (!lm[0] || !lm[9]) return 0.1;
  return Math.max(dist2D(lm[0], lm[9]), 0.045);
}

function isFingerExtended(
  lm: NormalizedLandmark[],
  tipIdx: number,
  pipIdx: number
): boolean {
  const wrist = lm[0];
  const tip = lm[tipIdx];
  const pip = lm[pipIdx];
  if (!wrist || !tip || !pip) return false;
  return dist2D(tip, wrist) > dist2D(pip, wrist) * 1.1;
}

/**
 * Resolve a MediaPipe asset path against Vite's configured base URL so assets
 * load cleanly at both "/" (local/preview) and "/nebula-the-last-frontier/" (GitHub Pages).
 */
function resolveMediaPipeAssetUrl(relativePath: string): string {
  const rawBase = import.meta.env.BASE_URL || '/';
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const cleanPath = relativePath.replace(/^\/+/, '');
  if (typeof window === 'undefined') {
    return `${normalizedBase}${cleanPath}`;
  }
  const baseUrl = normalizedBase.startsWith('/')
    ? new URL(normalizedBase, window.location.origin)
    : new URL(normalizedBase, window.location.href);
  return new URL(cleanPath, baseUrl).toString().replace(/\/+$/, '');
}

async function verifyAssetExists(url: string, label: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch(url, { method: 'HEAD', cache: 'no-cache' });
  } catch (err) {
    throw new Error(`Network error while loading ${label} from ${url}: ${String(err)}`);
  }
  if (res.status === 405) return; // Server disallows HEAD; let real loader fetch it.
  if (!res.ok) {
    throw new Error(`Failed to load ${label} (HTTP ${res.status}) at ${url}`);
  }
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    throw new Error(`Invalid ${label} response (received HTML instead of asset) at ${url}`);
  }
}

async function fetchModelBytes(url: string): Promise<Uint8Array> {
  let res: Response;
  try {
    res = await fetch(url);
  } catch (err) {
    throw new Error(`Network error while loading hand tracking model from ${url}: ${String(err)}`);
  }
  if (!res.ok) {
    throw new Error(`Failed to load hand tracking model (HTTP ${res.status}) at ${url}`);
  }
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    throw new Error(`Invalid hand tracking model response (received HTML instead of binary) at ${url}`);
  }
  const buffer = await res.arrayBuffer();
  if (buffer.byteLength === 0) {
    throw new Error(`Hand tracking model file is empty at ${url}`);
  }
  return new Uint8Array(buffer);
}

/**
 * Filter out MediaPipe WASM informational logs (e.g. "INFO: Created TensorFlow Lite XNNPACK delegate for CPU.")
 * that Emscripten emits via console.error by default, preventing false-positive runtime errors.
 */
async function withBenignMediaPipeLogFilter<T>(fn: () => Promise<T>): Promise<T> {
  const origError = console.error;
  console.error = (...args: unknown[]) => {
    const msg = String(args[0] ?? '');
    if (
      msg.includes('Created TensorFlow Lite XNNPACK delegate') ||
      msg.startsWith('INFO:') ||
      msg.includes('gl_context') ||
      msg.includes('OpenGL error checking')
    ) {
      return;
    }
    origError.apply(console, args);
  };
  try {
    return await fn();
  } finally {
    console.error = origError;
  }
}

export type VisualGestureCallback = (
  slot: AudioCommandSlot,
  kind: 'CLAP' | 'SNAP',
  confidence: number
) => void;

export interface UseTrackingReturn {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  previewCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  trackingRef: React.RefObject<TrackingState>;
  trackingStatus: TrackingState;
  cameraStatus: CameraStatus;
  errorMessage: string | null;
  enableCamera: () => Promise<void>;
}

const CLAP_REFRACTORY_MS = 240;
const SNAP_REFRACTORY_MS = 240;

export function useTracking(
  settings: GameSettings,
  onVisualGesture?: VisualGestureCallback
): UseTrackingReturn {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const lastTimestampRef = useRef<number>(0);
  const lastUiSyncRef = useRef<number>(0);
  const initializingRef = useRef<boolean>(false);

  const settingsRef = useRef<GameSettings>(settings);
  const onVisualGestureRef = useRef<VisualGestureCallback | undefined>(onVisualGesture);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);
  useEffect(() => {
    onVisualGestureRef.current = onVisualGesture;
  }, [onVisualGesture]);

  // Persistent last-known good horizontal position so ship freezes on loss and never jumps
  const smoothedLeftXRef = useRef<number | null>(null);
  const rightPrevPinchRef = useRef<boolean>(false);

  // Temporal state for Visual Clap Detection (reuses the single camera pipeline!)
  const clapStateRef = useRef({
    prevDist: null as number | null,
    prevTime: 0,
    peakDistRecent: 0,
    inContact: false,
    contactAt: 0,
    lastClosingSpeed: 0,
    lastClapAt: 0,
    pendingTimer: null as number | null,
    visualClapAt: 0,
  });

  // Temporal state for Visual Finger-Snap / Thumb-Middle Tap Detection
  const snapStateRef = useRef({
    prevMidRatio: null as number | null,
    prevTime: 0,
    wasContact: false,
    contactAt: 0,
    lastSnapAt: 0,
    pendingTimer: null as number | null,
    visualSnapAt: 0,
  });

  const trackingRef = useRef<TrackingState>({ ...INITIAL_TRACKING });
  const [trackingStatus, setTrackingStatus] = useState<TrackingState>({
    ...INITIAL_TRACKING,
  });
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const clearGestureTimers = useCallback(() => {
    if (clapStateRef.current.pendingTimer !== null) {
      window.clearTimeout(clapStateRef.current.pendingTimer);
      clapStateRef.current.pendingTimer = null;
    }
    if (snapStateRef.current.pendingTimer !== null) {
      window.clearTimeout(snapStateRef.current.pendingTimer);
      snapStateRef.current.pendingTimer = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    clearGestureTimers();
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, [clearGestureTimers]);

  const drawPreview = useCallback(
    (
      video: HTMLVideoElement,
      hands: NormalizedLandmark[][],
      roles: Array<'Left' | 'Right'>,
      rightPinching: boolean,
      rightOpenPalm: boolean,
      calMinX: number,
      calMaxX: number,
      nowMs: number
    ) => {
      const canvas = previewCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;

      // Mirror video for intuitive selfie control
      ctx.save();
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, w, h);
      ctx.restore();

      ctx.fillStyle = 'rgba(3, 6, 18, 0.25)';
      ctx.fillRect(0, 0, w, h);

      // Draw active left-palm tracking zone bounds
      const x1 = clamp(calMinX * w, 0, w);
      const x2 = clamp(calMaxX * w, 0, w);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.fillRect(x1, 0, Math.max(0, x2 - x1), h);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x1, 0);
      ctx.lineTo(x1, h);
      ctx.moveTo(x2, 0);
      ctx.lineTo(x2, h);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw hand skeletons
      hands.forEach((landmarks, idx) => {
        const isLeft = roles[idx] === 'Left';
        const color = isLeft
          ? '#38BDF8'
          : rightPinching
            ? '#34D399'
            : rightOpenPalm
              ? '#818CF8'
              : '#F59E0B';

        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (const [aIdx, bIdx] of HAND_CONNECTIONS) {
          const a = landmarks[aIdx];
          const b = landmarks[bIdx];
          if (!a || !b) continue;
          ctx.moveTo((1 - a.x) * w, a.y * h);
          ctx.lineTo((1 - b.x) * w, b.y * h);
        }
        ctx.stroke();

        // Highlight palm center for left hand
        if (isLeft && landmarks[0] && landmarks[5] && landmarks[9] && landmarks[17]) {
          const pc = getPalmCenter(landmarks);
          const cx = (1 - pc.x) * w;
          const cy = pc.y * h;
          ctx.fillStyle = '#E0F2FE';
          ctx.beginPath();
          ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, 9, 0, Math.PI * 2);
          ctx.stroke();
        } else if (!isLeft && landmarks[4] && landmarks[8]) {
          // Highlight thumb/index pinch points + middle snap tip
          const tx = (1 - landmarks[4].x) * w;
          const ty = landmarks[4].y * h;
          const ix = (1 - landmarks[8].x) * w;
          const iy = landmarks[8].y * h;
          ctx.fillStyle = rightPinching ? '#6EE7B7' : '#FDE68A';
          ctx.beginPath();
          ctx.arc(tx, ty, 3.8, 0, Math.PI * 2);
          ctx.arc(ix, iy, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = color;
          ctx.lineWidth = rightPinching ? 2.6 : 1.2;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(ix, iy);
          ctx.stroke();
          if (landmarks[12]) {
            const mx = (1 - landmarks[12].x) * w;
            const my = landmarks[12].y * h;
            ctx.fillStyle = '#C084FC';
            ctx.beginPath();
            ctx.arc(mx, my, 3.0, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        const wrist = landmarks[0];
        if (wrist) {
          const lx = clamp((1 - wrist.x) * w, 32, w - 32);
          const ly = clamp(wrist.y * h - 8, 12, h - 6);
          ctx.font = '700 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          const tag = isLeft
            ? 'L · MOVE'
            : rightPinching
              ? 'R · FIRE'
              : rightOpenPalm
                ? 'R · SHIELD'
                : 'R · READY';
          ctx.fillStyle = '#03050d';
          ctx.fillText(tag, lx + 1, ly + 1);
          ctx.fillStyle = color;
          ctx.fillText(tag, lx, ly);
        }
      });

      // Visual gesture detection flash ring overlay on preview canvas
      const clapAge = nowMs - clapStateRef.current.visualClapAt;
      const snapAge = nowMs - snapStateRef.current.visualSnapAt;
      if (clapAge >= 0 && clapAge < 520) {
        const p = clapAge / 520;
        ctx.strokeStyle = `rgba(34, 211, 238, ${1 - p})`;
        ctx.lineWidth = 3 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, 16 + p * 74, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(165, 243, 252, ${1 - p * 0.6})`;
        ctx.fillText('CLAP DETECTED', w * 0.5, 20);
      } else if (snapAge >= 0 && snapAge < 520) {
        const p = snapAge / 520;
        ctx.strokeStyle = `rgba(192, 132, 252, ${1 - p})`;
        ctx.lineWidth = 3 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, 12 + p * 60, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(233, 213, 255, ${1 - p * 0.6})`;
        ctx.fillText('SNAP DETECTED', w * 0.5, 20);
      }
    },
    []
  );

  const registerVisualClapPulse = useCallback((nowMs: number, confidence: number) => {
    const cs = clapStateRef.current;
    const cfg = settingsRef.current.audio;
    if (!cfg.gestureEnabled || !cfg.clapsEnabled) return;
    const doubleWin = Math.max(280, Math.min(640, cfg.doubleWindowMs || 420));

    cs.visualClapAt = nowMs;
    if (cs.pendingTimer !== null) {
      window.clearTimeout(cs.pendingTimer);
      cs.pendingTimer = null;
      if (snapStateRef.current.pendingTimer !== null) {
        window.clearTimeout(snapStateRef.current.pendingTimer);
        snapStateRef.current.pendingTimer = null;
      }
      onVisualGestureRef.current?.('doubleClap', 'CLAP', Math.min(1, confidence + 0.08));
    } else {
      cs.pendingTimer = window.setTimeout(() => {
        cs.pendingTimer = null;
        onVisualGestureRef.current?.('singleClap', 'CLAP', confidence);
      }, doubleWin);
    }
  }, []);

  const registerVisualSnapPulse = useCallback((nowMs: number, confidence: number) => {
    const ss = snapStateRef.current;
    const cfg = settingsRef.current.audio;
    if (!cfg.gestureEnabled || !cfg.snapsEnabled) return;
    const doubleWin = Math.max(280, Math.min(640, cfg.doubleWindowMs || 420));

    ss.visualSnapAt = nowMs;
    if (ss.pendingTimer !== null) {
      window.clearTimeout(ss.pendingTimer);
      ss.pendingTimer = null;
      if (clapStateRef.current.pendingTimer !== null) {
        window.clearTimeout(clapStateRef.current.pendingTimer);
        clapStateRef.current.pendingTimer = null;
      }
      onVisualGestureRef.current?.('doubleSnap', 'SNAP', Math.min(1, confidence + 0.08));
    } else {
      ss.pendingTimer = window.setTimeout(() => {
        ss.pendingTimer = null;
        onVisualGestureRef.current?.('singleSnap', 'SNAP', confidence);
      }, doubleWin);
    }
  }, []);

  const processLoop = useCallback(() => {
    const video = videoRef.current;
    const handModel = handLandmarkerRef.current;

    if (video && handModel && video.readyState >= 2 && video.videoWidth > 0) {
      const currentTime = video.currentTime;
      if (currentTime !== lastVideoTimeRef.current) {
        lastVideoTimeRef.current = currentTime;
        const nowMs = Math.max(lastTimestampRef.current + 1, performance.now());
        lastTimestampRef.current = nowMs;

        const cfg = settingsRef.current;
        const sens = SENSITIVITY_CONFIG[cfg.sensitivity];
        const calMin = cfg.calibration.minX;
        const calMax = Math.max(calMin + 0.16, cfg.calibration.maxX);

        let landmarksList: NormalizedLandmark[][] = [];
        const assignedRoles: Array<'Left' | 'Right'> = [];
        let leftLm: NormalizedLandmark[] | null = null;
        let rightLm: NormalizedLandmark[] | null = null;

        try {
          const handRes = handModel.detectForVideo(video, nowMs);
          landmarksList = handRes.landmarks ?? [];
          const handedness = handRes.handedness ?? [];

          landmarksList.forEach((_, idx) => {
            const cat = handedness[idx]?.[0]?.categoryName;
            assignedRoles.push(cat === 'Left' ? 'Left' : 'Right');
          });

          // Ensure simultaneous two-hand detection never puts both hands on the same role
          if (landmarksList.length === 2 && assignedRoles[0] === assignedRoles[1]) {
            const x0 = 1 - (landmarksList[0][0]?.x ?? 0.5);
            const x1 = 1 - (landmarksList[1][0]?.x ?? 0.5);
            if (x0 <= x1) {
              assignedRoles[0] = 'Left';
              assignedRoles[1] = 'Right';
            } else {
              assignedRoles[0] = 'Right';
              assignedRoles[1] = 'Left';
            }
          }

          assignedRoles.forEach((role, idx) => {
            if (role === 'Left' && !leftLm) leftLm = landmarksList[idx];
            if (role === 'Right' && !rightLm) rightLm = landmarksList[idx];
          });
        } catch {
          // Ignore transient frame failure
        }

        // LEFT HAND — Absolute palm center X mapping (mouse-like, zero drift, freeze on loss)
        let rawLeftPalmX: number | null = null;
        let mappedLeftX: number | null = smoothedLeftXRef.current;

        if (leftLm) {
          const lm = leftLm as NormalizedLandmark[];
          const rawX = (lm[0].x + lm[5].x + lm[9].x + lm[13].x + lm[17].x) / 5;
          const mirroredX = 1 - rawX;
          rawLeftPalmX = mirroredX;

          const center = (calMin + calMax) * 0.5;
          const halfSpan = Math.max(0.1, (calMax - calMin) * 0.5 * sens.spanScale);
          const norm = clamp((mirroredX - (center - halfSpan)) / (halfSpan * 2), 0, 1);

          if (smoothedLeftXRef.current === null) {
            smoothedLeftXRef.current = norm;
          } else {
            const delta = norm - smoothedLeftXRef.current;
            if (Math.abs(delta) > sens.deadZone) {
              smoothedLeftXRef.current += delta * sens.smoothAlpha;
            }
          }
          mappedLeftX = smoothedLeftXRef.current;
        }

        // RIGHT HAND — Pinch (primary laser) & Open Palm (energy shield while held)
        let rightPinching = false;
        let rightOpenPalm = false;

        if (rightLm) {
          const lm = rightLm as NormalizedLandmark[];
          const wrist = lm[0];
          const midMcp = lm[9];
          const thumbTip = lm[4];
          const indexTip = lm[8];

          if (wrist && midMcp && thumbTip && indexTip) {
            const palmScale = getPalmScale(lm);
            const pinchRatio = dist2D(thumbTip, indexTip) / palmScale;
            const threshold = rightPrevPinchRef.current ? 0.45 : 0.36;
            rightPinching = pinchRatio < threshold;
            rightPrevPinchRef.current = rightPinching;

            const idxExt = isFingerExtended(lm, 8, 6);
            const midExt = isFingerExtended(lm, 12, 10);
            const ringExt = isFingerExtended(lm, 16, 14);
            const pinkyExt = isFingerExtended(lm, 20, 18);
            rightOpenPalm = !rightPinching && idxExt && midExt && ringExt && pinkyExt;
          }
        } else {
          rightPrevPinchRef.current = false;
        }

        // ============ VISUAL CLAP DETECTION (Two-Hand Palm Velocity + Contact + Separation) ============
        let normPalmDist: number | null = null;
        const cs = clapStateRef.current;
        if (leftLm && rightLm) {
          const lLm = leftLm as NormalizedLandmark[];
          const rLm = rightLm as NormalizedLandmark[];
          const lc = getPalmCenter(lLm);
          const rc = getPalmCenter(rLm);
          const avgPalmScale = (getPalmScale(lLm) + getPalmScale(rLm)) * 0.5;
          normPalmDist = Math.hypot(lc.x - rc.x, lc.y - rc.y) / Math.max(0.05, avgPalmScale);

          const dtSec = cs.prevTime > 0 ? clamp((nowMs - cs.prevTime) / 1000, 0.012, 0.25) : 0.033;
          if (normPalmDist > cs.peakDistRecent) {
            cs.peakDistRecent = normPalmDist;
          } else {
            // Gently decay peak window so ordinary static close hands never trigger
            cs.peakDistRecent = cs.peakDistRecent * 0.96 + normPalmDist * 0.04;
          }

          if (cs.prevDist !== null) {
            const closingSpeed = (cs.prevDist - normPalmDist) / dtSec; // positive = approaching
            if (closingSpeed > cs.lastClosingSpeed) {
              cs.lastClosingSpeed = closingSpeed;
            } else {
              cs.lastClosingSpeed *= 0.85;
            }

            // Detect rapid closing toward proximity threshold
            const closeThreshold = 1.15;
            const startedWide = cs.peakDistRecent > 1.75;
            const fastApproach = cs.lastClosingSpeed > 3.2;

            if (!cs.inContact && normPalmDist < closeThreshold && startedWide && fastApproach) {
              cs.inContact = true;
              cs.contactAt = nowMs;
            } else if (cs.inContact) {
              const heldMs = nowMs - cs.contactAt;
              const separated = normPalmDist > 1.4;
              // Fire once palms rebound apart (or brisk contact exceeds 160ms with quick close)
              if (
                (separated || heldMs > 160) &&
                nowMs - cs.lastClapAt >= CLAP_REFRACTORY_MS
              ) {
                const confidence = clamp(
                  0.64 + Math.min(0.32, (cs.lastClosingSpeed - 3.0) * 0.06),
                  0.65,
                  0.96
                );
                cs.inContact = false;
                cs.peakDistRecent = normPalmDist;
                cs.lastClosingSpeed = 0;
                cs.lastClapAt = nowMs;
                registerVisualClapPulse(nowMs, confidence);
              } else if (heldMs > 650) {
                // Ordinary lingering hand-holding resets without triggering
                cs.inContact = false;
                cs.lastClosingSpeed = 0;
              }
            }
          }

          cs.prevDist = normPalmDist;
          cs.prevTime = nowMs;
        } else {
          // Reset cleanly when fewer than 2 hands visible
          cs.prevDist = null;
          cs.inContact = false;
          cs.lastClosingSpeed = 0;
          cs.peakDistRecent = Math.max(0, cs.peakDistRecent - 0.12);
        }

        // ============ VISUAL FINGER-SNAP DETECTION (Thumb + Middle Rapid Release) ============
        // Also supports quick thumb-to-middle tap-and-open alternative gesture!
        // Explicitly guarded so steady thumb-index pinch firing never falsely triggers a snap.
        const ss = snapStateRef.current;
        const snapHand = (rightLm ?? leftLm) as NormalizedLandmark[] | null;
        if (snapHand && snapHand[4] && snapHand[12] && snapHand[8]) {
          const palmScale = getPalmScale(snapHand);
          const midRatio = dist2D(snapHand[4], snapHand[12]) / palmScale;
          const idxRatio = dist2D(snapHand[4], snapHand[8]) / palmScale;
          const dtSec = ss.prevTime > 0 ? clamp((nowMs - ss.prevTime) / 1000, 0.012, 0.25) : 0.033;

          // Ignore when right hand is actively pinch-firing thumb+index steadily
          const isSteadyFirePinch = rightLm !== null && rightPinching && idxRatio < 0.34;

          if (!isSteadyFirePinch && ss.prevMidRatio !== null) {
            const releaseVel = (midRatio - ss.prevMidRatio) / dtSec; // positive = fingers separating rapidly

            if (!ss.wasContact && midRatio < 0.38) {
              ss.wasContact = true;
              ss.contactAt = nowMs;
            } else if (ss.wasContact) {
              const contactAge = nowMs - ss.contactAt;
              if (
                contactAge <= 460 &&
                midRatio > 0.66 &&
                releaseVel > 2.25 &&
                nowMs - ss.lastSnapAt >= SNAP_REFRACTORY_MS
              ) {
                const confidence = clamp(0.66 + Math.min(0.3, (releaseVel - 2.25) * 0.08), 0.66, 0.95);
                ss.wasContact = false;
                ss.lastSnapAt = nowMs;
                registerVisualSnapPulse(nowMs, confidence);
              } else if (contactAge > 550) {
                // Static held pose expires without misfiring
                ss.wasContact = false;
              }
            }
          } else if (isSteadyFirePinch) {
            ss.wasContact = false;
          }

          ss.prevMidRatio = midRatio;
          ss.prevTime = nowMs;
        } else {
          ss.prevMidRatio = null;
          ss.wasContact = false;
        }

        const nextState: TrackingState = {
          leftDetected: leftLm !== null,
          rawLeftPalmX,
          mappedLeftX,
          rightDetected: rightLm !== null,
          rightPinching,
          rightOpenPalm,
          handsCount: landmarksList.length,
          visualClapAt: cs.visualClapAt,
          visualSnapAt: ss.visualSnapAt,
          visualLastKind:
            cs.visualClapAt > ss.visualSnapAt
              ? cs.visualClapAt > 0
                ? 'CLAP'
                : null
              : ss.visualSnapAt > 0
                ? 'SNAP'
                : null,
          palmDistance: normPalmDist,
        };

        trackingRef.current = nextState;

        drawPreview(
          video,
          landmarksList,
          assignedRoles,
          rightPinching,
          rightOpenPalm,
          calMin,
          calMax,
          nowMs
        );

        if (nowMs - lastUiSyncRef.current > 70) {
          lastUiSyncRef.current = nowMs;
          setTrackingStatus(nextState);
        }
      }
    }

    rafIdRef.current = requestAnimationFrame(processLoop);
  }, [drawPreview, registerVisualClapPulse, registerVisualSnapPulse]);

  const enableCamera = useCallback(async () => {
    if (initializingRef.current || cameraStatus === 'initializing' || cameraStatus === 'ready') {
      return;
    }

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setCameraStatus('unavailable');
      setErrorMessage('Camera requires HTTPS or localhost. Switch to Mouse & Keyboard mode.');
      return;
    }

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      setCameraStatus('unavailable');
      setErrorMessage('Camera API unavailable in this browser. Switch to Mouse & Keyboard mode.');
      return;
    }

    if (typeof WebAssembly === 'undefined') {
      setCameraStatus('error');
      setErrorMessage('WebAssembly is not supported in this browser. Switch to Mouse & Keyboard mode.');
      return;
    }

    initializingRef.current = true;
    setCameraStatus('initializing');
    setErrorMessage(null);

    let phase: 'camera' | 'wasm' | 'model' | 'init' = 'camera';

    try {
      // Request camera immediately inside the user click handler to preserve browser permission activation
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      });
      streamRef.current = stream;

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }

      if (!handLandmarkerRef.current) {
        const wasmDirUrl = resolveMediaPipeAssetUrl('mediapipe/wasm');
        const modelUrl = resolveMediaPipeAssetUrl('mediapipe/hand_landmarker.task');

        phase = 'wasm';
        await verifyAssetExists(`${wasmDirUrl}/vision_wasm_internal.js`, 'MediaPipe WASM loader');
        await verifyAssetExists(`${wasmDirUrl}/vision_wasm_internal.wasm`, 'MediaPipe WASM binary');

        phase = 'model';
        const modelBytes = await fetchModelBytes(modelUrl);

        phase = 'init';
        handLandmarkerRef.current = await withBenignMediaPipeLogFilter(async () => {
          const vision = await FilesetResolver.forVisionTasks(wasmDirUrl);
          return HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetBuffer: modelBytes,
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numHands: 2,
            minHandDetectionConfidence: 0.5,
            minHandPresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          });
        });
      }

      setCameraStatus('ready');
      lastVideoTimeRef.current = -1;
      rafIdRef.current = requestAnimationFrame(processLoop);
    } catch (err) {
      stopCamera();
      handLandmarkerRef.current?.close();
      handLandmarkerRef.current = null;
      const domErr = err as DOMException | Error | undefined;
      const detail = domErr instanceof Error ? domErr.message : String(err);
      console.error(`[NEBULA Hand Tracking] Failed during ${phase}:`, err);

      if (domErr?.name === 'NotAllowedError' || domErr?.name === 'PermissionDeniedError') {
        setCameraStatus('denied');
        setErrorMessage('Camera access denied. Mouse & Keyboard mode is ready.');
      } else if (domErr?.name === 'NotFoundError' || domErr?.name === 'DevicesNotFoundError') {
        setCameraStatus('unavailable');
        setErrorMessage('No webcam found. Mouse & Keyboard mode is ready.');
      } else if (domErr?.name === 'NotReadableError' || domErr?.name === 'TrackStartError') {
        setCameraStatus('error');
        setErrorMessage('Camera is already in use by another app.');
      } else if (phase === 'wasm') {
        setCameraStatus('error');
        setErrorMessage(`Could not load hand-tracking WASM assets. ${detail}`);
      } else if (phase === 'model') {
        setCameraStatus('error');
        setErrorMessage(`Could not load hand-tracking model file. ${detail}`);
      } else {
        setCameraStatus('error');
        setErrorMessage(`Hand tracker failed to start. ${detail}`);
      }
    } finally {
      initializingRef.current = false;
    }
  }, [cameraStatus, processLoop, stopCamera]);

  useEffect(() => {
    return () => {
      stopCamera();
      handLandmarkerRef.current?.close();
      handLandmarkerRef.current = null;
    };
  }, [stopCamera]);

  return {
    videoRef,
    previewCanvasRef,
    trackingRef,
    trackingStatus,
    cameraStatus,
    errorMessage,
    enableCamera,
  };
}
