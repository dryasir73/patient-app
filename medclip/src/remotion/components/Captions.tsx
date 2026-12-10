import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, FF } from '../brand';
import type { Box } from '../layout';
import type { RenderCue } from '../types';

/** Burned-in captions: one short line at a time, active word lifted, keywords in ember. */
export const Captions: React.FC<{ box: Box; cues: RenderCue[]; rtl: boolean; fontSize?: number }> = ({ box, cues, rtl, fontSize = 60 }) => {
  const frame = useCurrentFrame();
  const cue = cues.find((c) => frame >= c.from && frame < c.to);
  if (!cue) return null;
  const local = frame - cue.from;
  const enter = Math.min(1, local / 4);
  return (
    <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'flex', alignItems: 'center', justifyContent: 'center', direction: rtl ? 'rtl' : 'ltr' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: fontSize * 0.28, rowGap: 6, padding: '14px 28px', borderRadius: 26,
        background: `${C.night}B3`, boxShadow: `0 10px 40px ${C.night}88`, transform: `scale(${0.96 + 0.04 * enter})`, opacity: enter }}>
        {cue.words.map((w, i) => {
          const active = frame >= w.from && frame < w.to;
          const spoken = frame >= w.from;
          return (
            <span key={i} style={{
              fontFamily: rtl ? FF.arabic : FF.ui, fontWeight: rtl ? 800 : 700, fontSize, lineHeight: 1.15,
              color: w.keyword ? (active ? C.emberCore : C.ember) : C.ivory,
              opacity: spoken ? 1 : 0.55,
              transform: `translateY(${active ? -4 : 0}px) scale(${active ? 1.06 : 1})`,
              textShadow: w.keyword && active ? `0 0 18px ${C.ember}AA` : `0 2px 6px ${C.night}`,
              display: 'inline-block',
            }}>{w.text}</span>
          );
        })}
      </div>
    </div>
  );
};
