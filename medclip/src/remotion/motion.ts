import { Easing, interpolate, spring } from 'remotion';

/** Shared motion helpers following the 12 principles: ease in/out, anticipation, overshoot + settle. */
export const easeInOut = Easing.bezier(0.45, 0, 0.2, 1);
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** 0→1 spring with soft overshoot (follow-through). */
export function popIn(frame: number, fps: number, delay = 0): number {
  const f = frame - delay;
  if (f < 0) return 0;
  return spring({ frame: f, fps, config: { damping: 11, stiffness: 140, mass: 0.7 } });
}

/**
 * Entrance offset in px with anticipation: a small move *against* the direction of travel
 * for 4 frames, then a spring into place. Returns translateY (positive = down).
 */
export function anticipate(frame: number, fps: number, delay = 0, distance = 60): number {
  const f = frame - delay;
  if (f < 0) return distance;
  if (f < 4) return distance + interpolate(f, [0, 4], [0, 10], { ...clamp, easing: easeInOut });
  return (distance + 10) * (1 - popIn(f - 4, fps));
}

export const draw = (frame: number, start: number, dur: number) =>
  interpolate(frame, [start, start + dur], [0, 1], { ...clamp, easing: easeInOut });

export const fade = (frame: number, start: number, dur: number) =>
  interpolate(frame, [start, start + dur], [0, 1], { ...clamp, easing: easeOut });
