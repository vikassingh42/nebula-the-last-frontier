import { Camera, CameraOff } from 'lucide-react';
import type { CameraStatus, ControlMode, TrackingState } from '../types/game';

interface WebcamPanelProps {
  previewCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  cameraStatus: CameraStatus;
  errorMessage: string | null;
  trackingStatus: TrackingState;
  controlMode: ControlMode;
  gestureCommandsEnabled?: boolean;
  forceShow?: boolean;
  onEnableCamera: () => void;
  onOpenCalibration: () => void;
  compact?: boolean;
}

export function WebcamPanel({
  previewCanvasRef,
  cameraStatus,
  errorMessage,
  trackingStatus,
  controlMode,
  forceShow = false,
  onEnableCamera,
  onOpenCalibration,
  compact = false,
}: WebcamPanelProps) {
  // Keep canvas completely unobstructed when player is using Mouse & Keyboard
  if (controlMode !== 'GESTURE' && !forceShow) {
    return null;
  }

  return (
    <aside
      className={`fixed bottom-4 right-4 z-20 rounded-xl bg-[#070f1f]/88 border border-slate-800/90 overflow-hidden backdrop-blur-sm ${
        compact ? 'w-44 sm:w-48' : 'w-52 sm:w-56'
      }`}
      aria-label="Camera preview"
    >
      <div className="relative w-full aspect-[4/3] bg-[#03050d]">
        <canvas
          ref={previewCanvasRef}
          width={240}
          height={180}
          className={`w-full h-full block object-cover ${
            cameraStatus === 'ready' ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {cameraStatus === 'ready' && (
          <button
            type="button"
            onClick={onOpenCalibration}
            className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-md bg-[#040a1a]/80 border border-slate-700 text-[10px] font-medium text-slate-200 hover:border-sky-400/60 cursor-pointer"
          >
            Calibrate
          </button>
        )}

        {cameraStatus !== 'ready' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-2.5 text-center gap-1.5">
            {cameraStatus === 'initializing' ? (
              <>
                <Camera className="w-4 h-4 text-sky-400" />
                <p className="text-[11px] text-slate-300">Connecting camera…</p>
              </>
            ) : cameraStatus === 'idle' ? (
              <>
                <Camera className="w-4 h-4 text-sky-400" />
                <button
                  type="button"
                  onClick={onEnableCamera}
                  className="px-2.5 py-1 rounded-md bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200 text-[11px] font-medium cursor-pointer"
                >
                  Enable Camera
                </button>
              </>
            ) : (
              <>
                <CameraOff className="w-4 h-4 text-slate-400" />
                <p className="text-[10px] leading-snug text-slate-400 line-clamp-3">
                  {errorMessage ?? 'Camera not connected'}
                </p>
                <button
                  type="button"
                  onClick={onEnableCamera}
                  className="px-2.5 py-1 rounded-md bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200 text-[10px] font-medium cursor-pointer"
                >
                  Retry
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <div className="px-2.5 py-1.5 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
        <span className="text-slate-400">Camera</span>
        <span
          className={`font-medium ${
            cameraStatus === 'ready'
              ? trackingStatus.leftDetected || trackingStatus.rightDetected
                ? 'text-emerald-300'
                : 'text-sky-300'
              : 'text-slate-400'
          }`}
        >
          {cameraStatus === 'ready' ? 'Connected' : 'Not Connected'}
        </span>
      </div>
    </aside>
  );
}
