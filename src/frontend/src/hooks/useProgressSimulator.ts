import { useCallback, useEffect, useRef, useState } from "react";

export interface ProgressState {
  progress: number;
  /** true when progress has hit 95% but the process is still running */
  isWaiting: boolean;
}

/**
 * Simulates a progress percentage over time while a process is active.
 * - Eases from 0 → ~95% over `durationMs` milliseconds
 * - After reaching 95%, stays there and sets `isWaiting = true`
 * - When `isActive` becomes false (job done), snaps to 100% briefly then resets
 */
export function useProgressSimulator(
  isActive: boolean,
  durationMs: number,
): ProgressState {
  const [progress, setProgress] = useState(0);
  const [isWaiting, setIsWaiting] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const completeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressRef = useRef(0);
  const durationRef = useRef(durationMs);

  durationRef.current = durationMs;

  const cleanup = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (completeTimeoutRef.current !== null) {
      clearTimeout(completeTimeoutRef.current);
      completeTimeoutRef.current = null;
    }
  }, []);

  const updateProgress = useCallback((value: number) => {
    progressRef.current = value;
    setProgress(value);
  }, []);

  useEffect(() => {
    if (isActive) {
      cleanup();
      startTimeRef.current = null;
      updateProgress(0);
      setIsWaiting(false);

      const tick = (timestamp: number) => {
        if (startTimeRef.current === null) {
          startTimeRef.current = timestamp;
        }
        const elapsed = timestamp - startTimeRef.current;
        const k = 2.5 / durationRef.current;
        const value = 95 * (1 - Math.exp(-k * elapsed));
        const capped = Math.min(value, 95);
        updateProgress(capped);

        if (capped >= 94.9) {
          // Reached 95% -- stop animating, show "waiting" state
          setIsWaiting(true);
          // Don't request another frame
          return;
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } else {
      cleanup();
      setIsWaiting(false);
      if (progressRef.current > 0) {
        updateProgress(100);
        completeTimeoutRef.current = setTimeout(() => {
          updateProgress(0);
        }, 600);
      }
    }

    return cleanup;
  }, [isActive, cleanup, updateProgress]);

  return { progress, isWaiting };
}
