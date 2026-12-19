import { useEffect, useRef, useState } from 'react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Smoothly animates a numeric display value using requestAnimationFrame.
 * Falls back immediately when reduced motion is enabled or when the target
 * has not changed.
 */
export function useAnimatedNumber(
  target: number | undefined,
  durationMs = 680
): number | undefined {
  const [display, setDisplay] = useState<number | undefined>(() =>
    target === undefined ? undefined : prefersReducedMotion() ? target : 0
  );
  const previousRef = useRef<number>(
    target === undefined ? 0 : prefersReducedMotion() ? target : 0
  );

  useEffect(() => {
    if (target === undefined || !Number.isFinite(target)) {
      setDisplay(undefined);
      previousRef.current = 0;
      return;
    }

    if (prefersReducedMotion()) {
      setDisplay(target);
      previousRef.current = target;
      return;
    }

    const from = previousRef.current;
    if (from === target) {
      setDisplay(target);
      return;
    }

    let frameId = 0;
    let startTime: number | null = null;
    const isInteger = Number.isInteger(target);

    const step = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Ease-out cubic for snappy start and buttery settle
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (target - from) * eased;
      const formatted = isInteger ? Math.round(next) : Number(next.toFixed(1));
      setDisplay(formatted);
      previousRef.current = formatted;

      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      } else {
        setDisplay(target);
        previousRef.current = target;
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [target, durationMs]);

  return display;
}
