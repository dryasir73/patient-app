import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { BG_GRADIENT, C, MOTION } from '../brand';

/** Brand background: night→royal→deepViolet, slow drifting light, vignette and paper grain. */
export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 90) * 60;
  const seed = Math.floor(frame / 2) % 50;
  return (
    <AbsoluteFill style={{ background: BG_GRADIENT }}>
      <AbsoluteFill style={{
        background: `radial-gradient(circle at ${30 + drift / 10}% ${35 + drift / 20}%, ${C.electric}33 0%, transparent 45%),
                     radial-gradient(circle at ${75 - drift / 12}% ${70}%, ${C.violet}30 0%, transparent 50%)`,
      }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, transparent 45%, ${C.night} 100%)`, opacity: MOTION.vignetteOpacity }} />
      <AbsoluteFill style={{ opacity: MOTION.grainOpacity, mixBlendMode: 'overlay' }}>
        <svg width="100%" height="100%" preserveAspectRatio="none">
          <filter id={`grain${seed}`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#grain${seed})`} />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
