import React from 'react';
import { Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { C, FF } from '../brand';
import type { Box } from '../layout';
import { popIn } from '../motion';
import { pickLogo } from '../logo-pick';

/**
 * Name + sub-line with the channel logo on the left. The logo is drawn exactly as supplied
 * (aspect ratio kept, no mask, no tint, no redraw). The small `logo_mark` replaces the full logo only
 * below MARK_MAX_PX. When no logo file exists the slot is simply omitted: there is no placeholder.
 */
export const SignatureBlock: React.FC<{ box: Box; name: string; subline: string; logo: string | null; mark?: string | null; scale?: number }> = ({ box, name, subline, logo, mark = null, scale = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = popIn(frame, fps, 2);
  const d = 96 * scale;
  const file = pickLogo(d, logo, mark);
  return (
    <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'flex', alignItems: 'center', gap: 22 * scale, opacity: Math.min(1, p * 1.2), transform: `translateX(${(1 - p) * -40}px)` }}>
      {file && <Img src={staticFile(file)} style={{ height: d, width: 'auto', maxWidth: d * 1.6, flexShrink: 0, objectFit: 'contain' }} />}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 * scale }}>
        <div style={{ fontFamily: FF.ui, fontWeight: 700, fontSize: 40 * scale, color: C.ivory, lineHeight: 1.05, textShadow: `0 2px 10px ${C.night}` }}>{name}</div>
        <div style={{ fontFamily: FF.ui, fontWeight: 500, fontSize: 23 * scale, color: C.ember, letterSpacing: 3.2 * scale, textTransform: 'uppercase' }}>{subline}</div>
      </div>
    </div>
  );
};
