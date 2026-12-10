import React from 'react';
import { Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { C, FF } from '../brand';
import type { Box } from '../layout';
import { popIn } from '../motion';

/** Name + sub-line with a round logo slot (dashed placeholder until assets/brand/logo.svg exists). */
export const SignatureBlock: React.FC<{ box: Box; name: string; subline: string; logo: string | null; scale?: number }> = ({ box, name, subline, logo, scale = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = popIn(frame, fps, 2);
  const d = 96 * scale;
  return (
    <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'flex', alignItems: 'center', gap: 22 * scale, opacity: Math.min(1, p * 1.2), transform: `translateX(${(1 - p) * -40}px)` }}>
      <div style={{ width: d, height: d, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
        border: logo ? `3px solid ${C.ember}` : `3px dashed ${C.ember}`, background: logo ? C.navy : `${C.navy}99` }}>
        {logo ? <Img src={staticFile(logo)} style={{ width: '88%', height: '88%', objectFit: 'contain' }} />
          : <span style={{ fontFamily: FF.ui, fontSize: 18 * scale, color: C.ivory, opacity: 0.6, letterSpacing: 2 }}>LOGO</span>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 * scale }}>
        <div style={{ fontFamily: FF.ui, fontWeight: 700, fontSize: 40 * scale, color: C.ivory, lineHeight: 1.05, textShadow: `0 2px 10px ${C.night}` }}>{name}</div>
        <div style={{ fontFamily: FF.ui, fontWeight: 500, fontSize: 23 * scale, color: C.ember, letterSpacing: 3.2 * scale, textTransform: 'uppercase' }}>{subline}</div>
      </div>
    </div>
  );
};
