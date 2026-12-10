import React from 'react';
import { interpolate } from 'remotion';
import { C, FF } from '../../src/remotion/brand';
import type { MethodModule, ShotProps } from '../../src/remotion/method-api';
import { anticipate, draw, fade, popIn } from '../../src/remotion/motion';
import { DRAWINGS } from './drawings';

const S = (shot: Record<string, unknown>, k: string) => (typeof shot[k] === 'string' ? (shot[k] as string) : '');

const Heading: React.FC<ShotProps & { text: string; size?: number }> = ({ frame, fps, regions, text, size = 84 }) => {
  const h = regions.heading;
  return (
    <div style={{ position: 'absolute', left: h.x, top: h.y, width: h.w, height: h.h, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 14 }}>
      <div style={{ width: 120 * popIn(frame, fps, 3), height: 7, borderRadius: 4, background: C.ember }} />
      <div style={{ fontFamily: FF.headline, fontSize: size, lineHeight: 0.98, color: C.ivory, textTransform: 'uppercase',
        transform: `translateY(${anticipate(frame, fps, 0, 40)}px)`, opacity: fade(frame, 0, 6) }}>{text}</div>
    </div>
  );
};

/** Title card: headline slams in with anticipation inside the first second (hook ≤ 2 s). */
const TitleCard: React.FC<ShotProps> = (p) => {
  const { frame, fps, regions, beat } = p;
  const box = { x: regions.heading.x, y: regions.heading.y, w: regions.heading.w, h: regions.heading.h + regions.stage.h };
  const scale = 1.25 - 0.25 * popIn(frame, fps, 0);
  const underline = draw(frame, 10, 16);
  return (
    <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 34 }}>
      <div style={{ fontFamily: FF.headline, fontSize: 150, lineHeight: 0.92, color: C.ivory, transform: `scale(${scale})`, transformOrigin: 'left center',
        opacity: fade(frame, 0, 4), textShadow: `0 8px 40px ${C.night}` }}>
        {S(beat.shot, 'title')}
      </div>
      <svg width={box.w} height={24}><path d={`M 4 12 L ${box.w * 0.7} 12`} stroke={C.ember} strokeWidth={10} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - underline} style={{ filter: `drop-shadow(0 0 12px ${C.ember})` }} /></svg>
      <div style={{ fontFamily: FF.serif, fontStyle: 'italic', fontSize: 62, color: C.emberCore, opacity: fade(frame, 14, 10), transform: `translateY(${anticipate(frame, fps, 14, 30)}px)` }}>
        {S(beat.shot, 'subtitle')}
      </div>
    </div>
  );
};

/** Self-drawing ivory illustration with an ember point on the key structure. */
const DrawShot: React.FC<ShotProps> = (p) => {
  const { frame, fps, regions, beat, duration } = p;
  const drawing = DRAWINGS[S(beat.shot, 'drawing')];
  const st = regions.stage;
  const drawFrames = Math.min(duration * 0.55, 75);
  const ember = beat.shot.ember as { anchor?: string; label?: string } | undefined;
  const at = ember?.anchor && drawing?.anchors[ember.anchor];
  const emberStart = drawFrames * 0.85;
  const e = popIn(frame, fps, emberStart);
  const pulse = 1 + 0.12 * Math.sin((frame - emberStart) / 5);
  const dampen = beat.shot.dampen ? interpolate(frame, [emberStart, emberStart + 30], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const push = 1 + 0.04 * (frame / Math.max(1, duration)); // slow documentary push-in
  return (
    <>
      <Heading {...p} text={S(beat.shot, 'heading')} />
      <svg viewBox="0 0 850 660" style={{ position: 'absolute', left: st.x, top: st.y, width: st.w, height: st.h, overflow: 'visible', transform: `scale(${push})` }}>
        {drawing ? <drawing.Render frame={frame} dampen={dampen} drawFrames={drawFrames} /> : <text x={20} y={60} fill="white">unknown drawing</text>}
        {at && e > 0 && (
          <g transform={`translate(${at[0]} ${at[1]})`}>
            <circle r={46 * e * pulse} fill={`${C.ember}22`} stroke={C.ember} strokeWidth={3} />
            <circle r={14 * e} fill={C.emberCore} style={{ filter: `drop-shadow(0 0 16px ${C.ember})` }} />
            {ember?.label && (
              <g opacity={fade(frame, emberStart + 6, 8)}>
                <line x1={-30} y1={-30} x2={-90} y2={-110} stroke={C.ember} strokeWidth={3} />
                <text x={-96} y={-124} fill={C.emberCore} fontFamily={FF.headline} fontSize={60} textAnchor="middle">{ember.label}</text>
              </g>
            )}
          </g>
        )}
      </svg>
    </>
  );
};

/** Metaphor: a volume dial turning down. */
const Metaphor: React.FC<ShotProps> = (p) => {
  const { frame, fps, regions, beat, duration } = p;
  const st = regions.stage;
  const from = Number(beat.shot.from ?? 0.9), to = Number(beat.shot.to ?? 0.3);
  const v = interpolate(frame, [12, Math.max(13, duration * 0.7)], [from, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (t) => t * t * (3 - 2 * t) });
  const angle = -180 + 180 * v;
  const cx = 425, cy = 430, R = 280;
  const arc = (a0: number, a1: number) => {
    const p0 = [cx + R * Math.cos((a0 * Math.PI) / 180), cy + R * Math.sin((a0 * Math.PI) / 180)];
    const p1 = [cx + R * Math.cos((a1 * Math.PI) / 180), cy + R * Math.sin((a1 * Math.PI) / 180)];
    return `M ${p0[0]} ${p0[1]} A ${R} ${R} 0 0 1 ${p1[0]} ${p1[1]}`;
  };
  const tip = [cx + (R - 40) * Math.cos((angle * Math.PI) / 180), cy + (R - 40) * Math.sin((angle * Math.PI) / 180)];
  const appear = popIn(frame, fps, 0);
  return (
    <>
      <Heading {...p} text={S(beat.shot, 'label')} size={76} />
      <svg viewBox="0 0 850 660" style={{ position: 'absolute', left: st.x, top: st.y, width: st.w, height: st.h, overflow: 'visible', opacity: appear }}>
        <defs><linearGradient id="dial" x1="0" x2="1"><stop offset="0" stopColor={C.electric} /><stop offset="1" stopColor={C.violet} /></linearGradient></defs>
        <path d={arc(-180, 0)} stroke={`${C.ivory}33`} strokeWidth={34} fill="none" strokeLinecap="round" />
        <path d={arc(-180, Math.min(-0.01, angle))} stroke="url(#dial)" strokeWidth={34} fill="none" strokeLinecap="round" />
        {Array.from({ length: 11 }, (_, i) => {
          const a = (-180 + i * 18) * Math.PI / 180;
          return <line key={i} x1={cx + (R + 30) * Math.cos(a)} y1={cy + (R + 30) * Math.sin(a)} x2={cx + (R + 50) * Math.cos(a)} y2={cy + (R + 50) * Math.sin(a)} stroke={C.ivory} strokeWidth={4} opacity={0.6} />;
        })}
        <line x1={cx} y1={cy} x2={tip[0]} y2={tip[1]} stroke={C.ivory} strokeWidth={10} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={34} fill={C.navy} stroke={C.ivory} strokeWidth={5} />
        <circle cx={tip[0]} cy={tip[1]} r={18} fill={C.emberCore} style={{ filter: `drop-shadow(0 0 18px ${C.ember})` }} />
        {Array.from({ length: 7 }, (_, i) => {
          const h = (40 + 90 * Math.abs(Math.sin(frame / 4 + i))) * v;
          return <rect key={i} x={250 + i * 52} y={600 - h / 2} width={22} height={h} rx={11} fill={C.electric} opacity={0.75} />;
        })}
      </svg>
    </>
  );
};

/** Stat card: big number or label, optional stacking list with one highlighted item. */
const Stat: React.FC<ShotProps> = (p) => {
  const { frame, fps, regions, beat } = p;
  const st = regions.stage;
  const list = (beat.shot.list as string[] | undefined) ?? [];
  const hi = beat.shot.highlight as number | undefined;
  const s = popIn(frame, fps, 0);
  return (
    <div style={{ position: 'absolute', left: regions.heading.x, top: regions.heading.y, width: st.w, height: regions.heading.h + st.h, display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ fontFamily: FF.headline, fontSize: list.length ? 150 : 230, color: C.emberCore, lineHeight: 0.95, transform: `scale(${0.6 + 0.4 * s})`, transformOrigin: 'left bottom',
        textShadow: `0 0 40px ${C.ember}88`, marginTop: list.length ? 40 : 120 }}>{S(beat.shot, 'value')}</div>
      <div style={{ fontFamily: FF.ui, fontWeight: 700, fontSize: 40, color: C.ivory, opacity: fade(frame, 8, 8) }}>{S(beat.shot, 'label')}</div>
      {S(beat.shot, 'sublabel') && <div style={{ fontFamily: FF.serif, fontStyle: 'italic', fontSize: 38, color: C.ivory, opacity: 0.8 * fade(frame, 14, 8) }}>{S(beat.shot, 'sublabel')}</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 16 }}>
        {list.map((item, i) => {
          const d = 14 + i * 12;
          const on = i === hi;
          return (
            <div key={i} style={{ padding: '20px 28px', borderRadius: 20, background: on ? `${C.ember}22` : `${C.navy}CC`, border: `3px solid ${on ? C.ember : `${C.electric}88`}`,
              fontFamily: FF.ui, fontWeight: on ? 700 : 500, fontSize: 34, color: on ? C.emberCore : C.ivory, opacity: fade(frame, d, 6), transform: `translateY(${anticipate(frame, fps, d, 40)}px)` }}>
              {item}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Golden-rule ending: glowing frame that pulses in a loop. */
const GoldenRule: React.FC<ShotProps> = (p) => {
  const { frame, fps, regions, beat } = p;
  const lines = (beat.shot.lines as string[] | undefined) ?? [];
  const box = { x: regions.heading.x, y: regions.heading.y + 60, w: regions.stage.w, h: regions.heading.h + regions.stage.h - 80 };
  const glow = 0.55 + 0.45 * Math.sin(frame / 7);
  const s = popIn(frame, fps, 0);
  return (
    <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: '100%', padding: '60px 48px', borderRadius: 36, border: `5px solid ${C.ember}`, background: `${C.night}AA`,
        boxShadow: `0 0 ${30 + 40 * glow}px ${C.ember}66, inset 0 0 ${30 * glow}px ${C.ember}33`, transform: `scale(${0.85 + 0.15 * s})` }}>
        <div style={{ fontFamily: FF.ui, fontWeight: 700, fontSize: 32, letterSpacing: 8, color: C.ember }}>GOLDEN RULE</div>
        {lines.map((l, i) => (
          <div key={i} style={{ fontFamily: FF.headline, fontSize: 92, lineHeight: 1.0, color: i === 0 ? C.ivory : C.emberCore, marginTop: 26, textTransform: 'uppercase',
            opacity: fade(frame, 8 + i * 14, 8), transform: `translateY(${anticipate(frame, fps, 8 + i * 14, 40)}px)` }}>{l}</div>
        ))}
      </div>
    </div>
  );
};

const method: MethodModule = {
  id: 'cinematic-atlas',
  formats: ['vertical'],
  shots: { 'title-card': TitleCard, draw: DrawShot, metaphor: Metaphor, stat: Stat, 'golden-rule': GoldenRule },
};
export default method;
