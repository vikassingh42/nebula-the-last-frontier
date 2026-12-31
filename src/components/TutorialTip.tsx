import { X } from 'lucide-react';

export interface ActiveTutorialTip {
  id: string;
  title: string;
  instruction: string;
  visual: 'move_fire_hand' | 'move_fire_mouse' | 'shield' | 'barrage' | 'shockwave' | 'nova' | 'ship' | 'boss';
}

interface TutorialTipProps {
  tip: ActiveTutorialTip;
  onDismiss: (tipId: string) => void;
  onSkipAll: () => void;
}

function TipVisual({ kind }: { kind: ActiveTutorialTip['visual'] }) {
  switch (kind) {
    case 'move_fire_hand':
      return (
        <svg viewBox="0 0 64 40" className="w-14 h-9 shrink-0" aria-hidden="true">
          <rect x="2" y="2" width="60" height="36" rx="8" fill="#071226" stroke="rgba(103,232,249,0.28)" />
          <path d="M12 22 L28 22 M12 22 L16 18 M12 22 L16 26 M28 22 L24 18 M28 22 L24 26" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="46" cy="20" r="6" fill="none" stroke="#67E8F9" strokeWidth="2" />
          <line x1="46" y1="8" x2="46" y2="12" stroke="#67E8F9" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'move_fire_mouse':
      return (
        <svg viewBox="0 0 64 40" className="w-14 h-9 shrink-0" aria-hidden="true">
          <rect x="2" y="2" width="60" height="36" rx="8" fill="#071226" stroke="rgba(103,232,249,0.28)" />
          <rect x="14" y="10" width="16" height="20" rx="8" fill="none" stroke="#38BDF8" strokeWidth="2" />
          <line x1="22" y1="10" x2="22" y2="18" stroke="#38BDF8" strokeWidth="2" />
          <path d="M38 22 L52 22 M52 22 L47 17 M52 22 L47 27" stroke="#67E8F9" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 44 44" className="w-10 h-10 shrink-0" aria-hidden="true">
          <circle cx="22" cy="22" r="18" fill="rgba(56,189,248,0.12)" stroke="#67E8F9" strokeWidth="2" />
          <path d="M22 10 L32 14 V22 C32 28 27.5 32.5 22 35 C16.5 32.5 12 28 12 22 V14 Z" fill="rgba(56,189,248,0.28)" stroke="#7DD3FC" strokeWidth="1.8" />
        </svg>
      );
    case 'barrage':
      return (
        <svg viewBox="0 0 44 44" className="w-10 h-10 shrink-0" aria-hidden="true">
          <circle cx="22" cy="22" r="18" fill="rgba(129,140,248,0.12)" stroke="rgba(129,140,248,0.5)" strokeWidth="1.5" />
          <path d="M22 33 L12 12 M22 33 L22 9 M22 33 L32 12" stroke="#A5B4FC" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'shockwave':
      return (
        <svg viewBox="0 0 44 44" className="w-10 h-10 shrink-0" aria-hidden="true">
          <circle cx="22" cy="22" r="7" fill="rgba(34,211,238,0.35)" stroke="#67E8F9" strokeWidth="2" />
          <circle cx="22" cy="22" r="14" fill="none" stroke="rgba(103,232,249,0.55)" strokeWidth="1.8" strokeDasharray="4 3" />
        </svg>
      );
    case 'nova':
      return (
        <svg viewBox="0 0 44 44" className="w-10 h-10 shrink-0" aria-hidden="true">
          <circle cx="22" cy="22" r="16" fill="rgba(251,146,60,0.14)" stroke="#FBBF24" strokeWidth="1.8" />
          <path d="M22 8 L25 19 L36 22 L25 25 L22 36 L19 25 L8 22 L19 19 Z" fill="#FDE68A" />
        </svg>
      );
    case 'ship':
      return (
        <svg viewBox="0 0 44 44" className="w-10 h-10 shrink-0" aria-hidden="true">
          <polygon points="22,6 35,34 22,28 9,34" fill="rgba(56,189,248,0.22)" stroke="#7DD3FC" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'boss':
      return (
        <svg viewBox="0 0 44 44" className="w-10 h-10 shrink-0" aria-hidden="true">
          <circle cx="22" cy="22" r="14" fill="rgba(244,63,94,0.16)" stroke="#FB7185" strokeWidth="2" />
          <path d="M22 14 V24 M22 29 V30" stroke="#FECDD3" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
  }
}

export function TutorialTip({ tip, onDismiss, onSkipAll }: TutorialTipProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 left-4 z-30 w-[min(340px,calc(100vw-2rem))] rounded-xl bg-[#070f1f]/92 border border-sky-400/25 backdrop-blur-md p-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
    >
      <div className="flex items-start gap-3">
        <TipVisual kind={tip.visual} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-sky-200 tracking-wide">
              {tip.title}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(tip.id)}
              aria-label="Dismiss tip"
              className="text-slate-400 hover:text-white cursor-pointer p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-300 leading-relaxed">
            {tip.instruction}
          </p>
          <div className="mt-2.5 flex items-center gap-4 text-[11px]">
            <button
              type="button"
              onClick={() => onDismiss(tip.id)}
              className="font-semibold text-sky-300 hover:text-sky-200 cursor-pointer"
            >
              Got it
            </button>
            <button
              type="button"
              onClick={onSkipAll}
              className="text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              Skip tips
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
