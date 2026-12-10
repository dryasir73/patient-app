import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C, MOTION } from '../brand';

/** House transition: hard cut with a short ember flash at each beat boundary. */
export const EmberFlash: React.FC<{ cuts: number[] }> = ({ cuts }) => {
  const frame = useCurrentFrame();
  const n = MOTION.transitionFlashFrames;
  const cut = cuts.find((c) => frame >= c && frame < c + n);
  if (cut === undefined) return null;
  const k = frame - cut;
  const opacity = [0.75, 0.45, 0.22, 0.08][k] ?? 0;
  return <AbsoluteFill style={{ background: `radial-gradient(circle, ${C.emberCore} 0%, ${C.ember} 55%, ${C.ember}00 100%)`, opacity, mixBlendMode: 'screen' }} />;
};
