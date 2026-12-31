import { useCallback, useRef, useState } from 'react';
import type { AudioCommandSlot, AudioDetectedKind, RecognitionSource } from '../types/game';

interface UseUnifiedCommandsOptions {
  minGestureConfidence?: number;
  dedupWindowMs?: number;
  onDispatch: (slot: AudioCommandSlot, kind: AudioDetectedKind, source: RecognitionSource) => void;
}

const DEFAULT_MIN_CONFIDENCE = 0.62;
const DEFAULT_DEDUP_MS = 650;

export function useUnifiedCommands({
  minGestureConfidence = DEFAULT_MIN_CONFIDENCE,
  dedupWindowMs = DEFAULT_DEDUP_MS,
  onDispatch,
}: UseUnifiedCommandsOptions) {
  const [lastTrigger, setLastTrigger] = useState<{
    slot: AudioCommandSlot;
    source: RecognitionSource;
    at: number;
  } | null>(null);

  const onDispatchRef = useRef(onDispatch);
  onDispatchRef.current = onDispatch;

  // Track last activation per command family so simultaneous AUDIO + GESTURE hits fire ONLY ONCE
  const familyHistoryRef = useRef<{
    clap: { at: number; slot: AudioCommandSlot; source: RecognitionSource } | null;
    snap: { at: number; slot: AudioCommandSlot; source: RecognitionSource } | null;
  }>({
    clap: null,
    snap: null,
  });

  const ingestCommand = useCallback(
    (
      slot: AudioCommandSlot,
      kind: AudioDetectedKind,
      source: RecognitionSource,
      confidence = 1.0
    ): boolean => {
      if (source === 'GESTURE' && confidence < minGestureConfidence) {
        return false;
      }

      const now = performance.now();
      const family: 'clap' | 'snap' =
        slot === 'singleClap' || slot === 'doubleClap' ? 'clap' : 'snap';
      const prev = familyHistoryRef.current[family];

      // Deduplicate within window: if audio and camera detect the same clap/snap, fire ONCE
      if (prev && now - prev.at < dedupWindowMs) {
        return false;
      }

      familyHistoryRef.current[family] = { at: now, slot, source };
      setLastTrigger({ slot, source, at: now });
      onDispatchRef.current(slot, kind, source);
      return true;
    },
    [dedupWindowMs, minGestureConfidence]
  );

  return {
    ingestCommand,
    lastTrigger,
  };
}
