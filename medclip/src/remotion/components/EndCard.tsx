import React from 'react';
import { interpolate } from 'remotion';
import { C, FF } from '../brand';
import type { ShotProps } from '../method-api';
import { anticipate, fade, popIn } from '../motion';

/** Shared end card: CTA, short-form references and an educational note. Signature stays in its block. */
export const EndCard: React.FC<ShotProps & { refs: string; cta: string }> = ({ frame, fps, regions, refs, cta, duration }) => {
  const { heading, stage } = regions;
  const glow = 0.6 + 0.4 * Math.sin(frame / 8);
  const out = interpolate(frame, [duration - 10, duration], [1, 0.0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <>
      <div style={{ position: 'absolute', left: heading.x, top: heading.y, width: heading.w, height: heading.h + 120, display: 'flex', alignItems: 'flex-start', overflow: 'hidden',
        transform: `translateY(${anticipate(frame, fps, 0, 50)}px)`, opacity: out }}>
        <div style={{ fontFamily: FF.headline, fontSize: 92, color: C.ivory, lineHeight: 0.98, textTransform: 'uppercase' }}>
          {cta.replace(/\.$/, '')}
        </div>
      </div>
      <div style={{ position: 'absolute', left: stage.x, top: stage.y + 130, width: stage.w, display: 'flex', flexDirection: 'column', gap: 34, opacity: out }}>
        <div style={{ width: 160 * popIn(frame, fps, 6), height: 8, borderRadius: 4, background: C.ember, boxShadow: `0 0 ${24 * glow}px ${C.ember}` }} />
        <div style={{ opacity: fade(frame, 10, 12) }}>
          <div style={{ fontFamily: FF.ui, fontWeight: 500, fontSize: 26, color: C.ember, letterSpacing: 4 }}>EVIDENCE</div>
          <div style={{ fontFamily: FF.ui, fontWeight: 700, fontSize: 44, color: C.ivory, marginTop: 8 }}>{refs}</div>
          <div style={{ fontFamily: FF.serif, fontStyle: 'italic', fontSize: 32, color: C.ivory, opacity: 0.8, marginTop: 18 }}>Full references in the description</div>
        </div>
        <div style={{ fontFamily: FF.ui, fontWeight: 500, fontSize: 24, color: C.ivory, opacity: 0.6 * fade(frame, 18, 12), maxWidth: 760 }}>
          Educational content for healthcare professionals. Not individual medical advice.
        </div>
      </div>
    </>
  );
};
