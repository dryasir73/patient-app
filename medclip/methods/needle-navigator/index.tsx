import React from 'react';
import { interpolate } from 'remotion';
import { C, FF } from '../../src/remotion/brand';
import type { Box } from '../../src/remotion/layout';
import type { MethodModule, ShotProps } from '../../src/remotion/method-api';
import { anticipate, draw, fade, popIn } from '../../src/remotion/motion';
import { A, Anatomy, Bloom, Ember, Needle, Nerve, PelvisProbe, Screen } from './drawings';

const S = (shot: Record<string, unknown>, k: string) => (typeof shot[k] === 'string' ? (shot[k] as string) : '');

/** Text column used by the title, stat and golden-rule shots: full width above the stage (vertical) or the left half (horizontal). */
const column = ({ regions, format }: Pick<ShotProps, 'regions' | 'format'>): Box =>
  format === 'vertical'
    ? { x: regions.heading.x, y: regions.heading.y, w: regions.stage.w, h: regions.heading.h + regions.stage.h }
    : { x: regions.heading.x, y: regions.heading.y, w: regions.heading.w, h: regions.captions.y - regions.heading.y - 30 };

const Heading: React.FC<ShotProps & { text: string; size?: number }> = ({ frame, fps, regions, format, text, size }) => {
  const h = regions.heading;
  return (
    <div style={{ position: 'absolute', left: h.x, top: h.y, width: h.w, height: h.h, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 14 }}>
      <div style={{ width: 120 * popIn(frame, fps, 3), height: 7, borderRadius: 4, background: C.ember }} />
      <div style={{ fontFamily: FF.headline, fontSize: size ?? (format === 'vertical' ? 84 : 76), lineHeight: 0.98, color: C.ivory, textTransform: 'uppercase',
        transform: `translateY(${anticipate(frame, fps, 0, 40)}px)`, opacity: fade(frame, 0, 6) }}>{text}</div>
    </div>
  );
};

/** The stage region as an 850x660 SVG with a slow documentary push-in. */
const Stage: React.FC<{ regions: Record<string, Box>; frame: number; duration: number; children: React.ReactNode }> = ({ regions, frame, duration, children }) => {
  const st = regions.stage;
  const push = 1 + 0.03 * (frame / Math.max(1, duration));
  return (
    <svg viewBox="0 0 850 660" style={{ position: 'absolute', left: st.x, top: st.y, width: st.w, height: st.h, overflow: 'visible', transform: `scale(${push})` }}>
      {children}
    </svg>
  );
};

/** Title card: headline slams in within the first second (hook ≤ 2 s). */
const TitleCard: React.FC<ShotProps> = (p) => {
  const { frame, fps, beat, format } = p;
  const box = column(p);
  const scale = 1.25 - 0.25 * popIn(frame, fps, 0);
  const underline = draw(frame, 10, 16);
  return (
    <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 34 }}>
      <div style={{ fontFamily: FF.headline, fontSize: format === 'vertical' ? 150 : 128, lineHeight: 0.92, color: C.ivory, transform: `scale(${scale})`, transformOrigin: 'left center',
        opacity: fade(frame, 0, 4), textShadow: `0 8px 40px ${C.night}` }}>{S(beat.shot, 'title')}</div>
      <svg width={box.w} height={24}><path d={`M 4 12 L ${box.w * 0.7} 12`} stroke={C.ember} strokeWidth={10} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - underline} style={{ filter: `drop-shadow(0 0 12px ${C.ember})` }} /></svg>
      <div style={{ fontFamily: FF.serif, fontStyle: 'italic', fontSize: format === 'vertical' ? 62 : 54, color: C.emberCore, opacity: fade(frame, 14, 10), transform: `translateY(${anticipate(frame, fps, 14, 30)}px)` }}>{S(beat.shot, 'subtitle')}</div>
    </div>
  );
};

const Caption: React.FC<{ text: string; o: number }> = ({ text, o }) => (
  <text x={425} y={616} fill={C.emberCore} opacity={o} fontFamily={FF.ui} fontWeight={700} fontSize={26} letterSpacing={3} textAnchor="middle">{text}</text>
);

/** Where to put the probe: schematic pelvis with the transducer placed transversely. */
const ProbePosition: React.FC<ShotProps> = (p) => {
  const { frame, fps, regions, beat, duration } = p;
  return (
    <>
      <Heading {...p} text={S(beat.shot, 'heading')} />
      <Stage regions={regions} frame={frame} duration={duration}>
        <Screen><PelvisProbe frame={frame} fps={fps} duration={duration} /></Screen>
        <Caption text={S(beat.shot, 'label')} o={fade(frame, 36, 10)} />
      </Stage>
    </>
  );
};

/** Labelled sono-anatomy: bone surface, then the landmarks appear one by one. */
const SonoView: React.FC<ShotProps> = (p) => {
  const { frame, fps, regions, beat, duration } = p;
  const t0 = Math.min(50, duration * 0.35);
  const reveal = { bone: draw(frame, 0, t0), tendon: popIn(frame, fps, t0 * 0.9), aiis: popIn(frame, fps, t0), ipe: popIn(frame, fps, t0 + 16), tendonLabel: popIn(frame, fps, t0 + 32) };
  const ember = beat.shot.ember as { anchor?: string; label?: string } | undefined;
  const at = ember?.anchor ? A[ember.anchor] : undefined;
  const eStart = t0 + 44;
  const e = popIn(frame, fps, eStart);
  return (
    <>
      <Heading {...p} text={S(beat.shot, 'heading')} />
      <Stage regions={regions} frame={frame} duration={duration}>
        <Screen>
          <Anatomy r={reveal} />
          {at && e > 0 && <Ember at={at} e={e} pulse={1 + 0.1 * Math.sin((frame - eStart) / 5)} />}
        </Screen>
        <Caption text={S(beat.shot, 'label')} o={fade(frame, t0 + 40, 10)} />
      </Stage>
    </>
  );
};

/** In-plane needle from lateral to medial until the tip meets the bone. */
const NeedlePath: React.FC<ShotProps> = (p) => {
  const { frame, fps, regions, beat, duration } = p;
  const travel = Math.min(80, duration * 0.6);
  const needle = interpolate(frame, [8, 8 + travel], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (t) => t * t * (3 - 2 * t) });
  const eStart = 8 + travel;
  const e = popIn(frame, fps, eStart);
  const ember = beat.shot.ember as { label?: string } | undefined;
  return (
    <>
      <Heading {...p} text={S(beat.shot, 'heading')} />
      <Stage regions={regions} frame={frame} duration={duration}>
        <Screen>
          <Anatomy r={{ bone: 1, tendon: 1, aiis: 1, ipe: 1, tendonLabel: 1 }} labelsDim={0.55} />
          <Needle p={needle} />
          {e > 0 && <Ember at={A.contact} e={e} pulse={1 + 0.1 * Math.sin((frame - eStart) / 5)} label={ember?.label} labelAt={[330, 300]} />}
        </Screen>
        <Caption text={S(beat.shot, 'label')} o={fade(frame, 14, 10)} />
      </Stage>
    </>
  );
};

/** Injectate spreads between periosteum and tendon; the femoral nerve is outlined to be spared. */
const Spread: React.FC<ShotProps> = (p) => {
  const { frame, fps, regions, beat, duration } = p;
  const grow = interpolate(frame, [10, Math.min(duration - 10, 70)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (t) => 1 - Math.pow(1 - t, 3) });
  const e = popIn(frame, fps, 14);
  const ember = beat.shot.ember as { label?: string } | undefined;
  return (
    <>
      <Heading {...p} text={S(beat.shot, 'heading')} />
      <Stage regions={regions} frame={frame} duration={duration}>
        <Screen>
          <Anatomy r={{ bone: 1, tendon: 1, aiis: 1, ipe: 1, tendonLabel: 1 }} labelsDim={0.45} />
          <Needle p={1} />
          <Bloom p={grow} frame={frame} />
          <Nerve o={fade(frame, 30, 12)} />
          {e > 0 && <Ember at={A.plane} e={e} pulse={1 + 0.08 * Math.sin(frame / 5)} label={ember?.label} labelAt={[770, 362]} anchor="end" />}
        </Screen>
        <Caption text={S(beat.shot, 'label')} o={fade(frame, 24, 10)} />
      </Stage>
    </>
  );
};

/** Stat card: one big value with its label and context. */
const Stat: React.FC<ShotProps> = (p) => {
  const { frame, fps, beat, format } = p;
  const box = column(p);
  const s = popIn(frame, fps, 0);
  return (
    <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 24 }}>
      <div style={{ fontFamily: FF.headline, fontSize: format === 'vertical' ? 230 : 190, color: C.emberCore, lineHeight: 0.95, transform: `scale(${0.6 + 0.4 * s})`, transformOrigin: 'left bottom', textShadow: `0 0 40px ${C.ember}88` }}>{S(beat.shot, 'value')}</div>
      <div style={{ fontFamily: FF.ui, fontWeight: 700, fontSize: 40, color: C.ivory, opacity: fade(frame, 8, 8) }}>{S(beat.shot, 'label')}</div>
      {S(beat.shot, 'sublabel') && <div style={{ fontFamily: FF.serif, fontStyle: 'italic', fontSize: 38, color: C.ivory, opacity: 0.8 * fade(frame, 14, 8) }}>{S(beat.shot, 'sublabel')}</div>}
    </div>
  );
};

/** Golden-rule ending: glowing frame that pulses in a loop. */
const GoldenRule: React.FC<ShotProps> = (p) => {
  const { frame, fps, beat, format } = p;
  const lines = (beat.shot.lines as string[] | undefined) ?? [];
  const col = column(p);
  const box = { x: col.x, y: col.y + 40, w: col.w, h: col.h - 60 };
  const glow = 0.55 + 0.45 * Math.sin(frame / 7);
  const s = popIn(frame, fps, 0);
  return (
    <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: '100%', padding: format === 'vertical' ? '60px 48px' : '40px 40px', borderRadius: 36, border: `5px solid ${C.ember}`, background: `${C.night}AA`,
        boxShadow: `0 0 ${30 + 40 * glow}px ${C.ember}66, inset 0 0 ${30 * glow}px ${C.ember}33`, transform: `scale(${0.85 + 0.15 * s})` }}>
        <div style={{ fontFamily: FF.ui, fontWeight: 700, fontSize: 32, letterSpacing: 8, color: C.ember }}>GOLDEN RULE</div>
        {lines.map((l, i) => (
          <div key={i} style={{ fontFamily: FF.headline, fontSize: format === 'vertical' ? 88 : 68, lineHeight: 1.0, color: i === 0 ? C.ivory : C.emberCore, marginTop: 24, textTransform: 'uppercase',
            opacity: fade(frame, 8 + i * 14, 8), transform: `translateY(${anticipate(frame, fps, 8 + i * 14, 40)}px)` }}>{l}</div>
        ))}
      </div>
    </div>
  );
};

const method: MethodModule = {
  id: 'needle-navigator',
  formats: ['vertical', 'horizontal'],
  shots: { 'title-card': TitleCard, 'probe-position': ProbePosition, 'sono-view': SonoView, 'needle-path': NeedlePath, spread: Spread, stat: Stat, 'golden-rule': GoldenRule },
};
export default method;
