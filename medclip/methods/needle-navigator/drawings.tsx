import React from 'react';
import { C, FF } from '../../src/remotion/brand';
import { anticipate, draw, fade, popIn } from '../../src/remotion/motion';

/**
 * Own schematic line art for Needle Navigator (viewBox 850x660 = the stage region).
 * Teaching diagrams drawn in code: simplified, not to scale, not real scans. Ember always marks the key
 * point; the palette is blue / violet / orange only.
 */
export type Pt = [number, number];

/** Sono-view geometry (transverse view; lateral = left, medial = right, depth = down). */
export const BONE = 'M 40 540 C 100 500 150 430 205 428 C 255 426 290 505 350 508 C 420 510 450 430 520 420 C 590 410 640 470 710 520 C 740 540 790 560 830 575';
export const A: Record<string, Pt> = {
  aiis: [205, 428],
  ipe: [520, 420],
  tendon: [505, 390],
  plane: [500, 416],          // potential space between periosteum and tendon
  contact: [462, 442],        // needle tip on the bone
  nerve: [690, 230],
};
export const NEEDLE_FROM: Pt = [14, 150];

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

const Label: React.FC<{ at: Pt; to?: Pt; text: string; o: number; anchor?: 'start' | 'middle' | 'end'; color?: string; size?: number }> = ({ at, to, text, o, anchor = 'middle', color = C.ivory, size = 26 }) => (
  <g opacity={o}>
    {to && <line x1={at[0]} y1={at[1]} x2={to[0]} y2={to[1]} stroke={color} strokeWidth={2.5} opacity={0.8} />}
    <text x={at[0]} y={at[1] + (to && to[1] > at[1] ? -10 : 28)} fill={color} fontFamily={FF.ui} fontWeight={700} fontSize={size} letterSpacing={2.5} textAnchor={anchor}>{text}</text>
  </g>
);

/** The ultrasound "screen": rounded frame, faint depth ticks, schematic footnote. */
export const Screen: React.FC<{ o?: number; children?: React.ReactNode }> = ({ o = 1, children }) => (
  <g opacity={o}>
    <rect x={8} y={8} width={834} height={644} rx={26} fill={`${C.night}CC`} stroke={`${C.electric}88`} strokeWidth={3} />
    {Array.from({ length: 8 }, (_, i) => <line key={i} x1={826} y1={60 + i * 74} x2={838} y2={60 + i * 74} stroke={C.ivory} strokeWidth={2} opacity={0.35} />)}
    <text x={28} y={640} fill={C.ivory} opacity={0.5} fontFamily={FF.ui} fontWeight={500} fontSize={18} letterSpacing={2}>SCHEMATIC · NOT TO SCALE</text>
    <text x={28} y={44} fill={C.ivory} opacity={0.55} fontFamily={FF.ui} fontWeight={500} fontSize={18} letterSpacing={3}>LATERAL</text>
    <text x={822} y={44} fill={C.ivory} opacity={0.55} fontFamily={FF.ui} fontWeight={500} fontSize={18} letterSpacing={3} textAnchor="end">MEDIAL</text>
    {children}
  </g>
);

export interface AnatomyReveal { bone: number; tendon: number; aiis: number; ipe: number; tendonLabel: number }

/** Bone surface (AIIS peak → groove → IPE peak) and the psoas tendon lying on the IPE. */
export const Anatomy: React.FC<{ r: AnatomyReveal; labelsDim?: number }> = ({ r, labelsDim = 1 }) => (
  <g>
    <path d={BONE} pathLength={1} fill="none" stroke={C.ivory} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={1} strokeDashoffset={1 - r.bone} />
    <path d={BONE} pathLength={1} fill="none" stroke={C.ivory} strokeWidth={22} strokeLinecap="round" opacity={0.08 * r.bone} strokeDasharray={1} strokeDashoffset={1 - r.bone} />
    <g transform={`translate(${A.tendon[0]} ${A.tendon[1]}) rotate(-6)`} opacity={r.tendon}>
      <ellipse rx={58 * r.tendon} ry={19 * r.tendon} fill={`${C.electric}33`} stroke={C.electric} strokeWidth={5} />
    </g>
    <circle cx={A.aiis[0]} cy={A.aiis[1]} r={9 * r.aiis} fill={C.ivory} />
    <circle cx={A.ipe[0]} cy={A.ipe[1]} r={9 * r.ipe} fill={C.ivory} />
    <Label at={[A.aiis[0], A.aiis[1] - 50]} to={[A.aiis[0], A.aiis[1] - 14]} text="AIIS" o={r.aiis * labelsDim} />
    <Label at={[638, 505]} to={[A.ipe[0] + 8, A.ipe[1] + 12]} text="IPE" o={r.ipe * labelsDim} anchor="start" />
    <Label at={[A.tendon[0] - 10, 322]} to={[A.tendon[0], A.tendon[1] - 24]} text="PSOAS TENDON" o={r.tendonLabel * labelsDim} />
  </g>
);

/** Needle drawn in-plane from the lateral edge toward `to` (progress 0..1). */
export const Needle: React.FC<{ p: number; to?: Pt }> = ({ p, to = A.contact }) => {
  const tip = lerp(NEEDLE_FROM, to, Math.max(0, Math.min(1, p)));
  return (
    <g>
      <line x1={NEEDLE_FROM[0]} y1={NEEDLE_FROM[1]} x2={tip[0]} y2={tip[1]} stroke={C.ivory} strokeWidth={8} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 8px ${C.night})` }} />
      <line x1={NEEDLE_FROM[0]} y1={NEEDLE_FROM[1]} x2={NEEDLE_FROM[0] + 40} y2={NEEDLE_FROM[1] + 26} stroke={C.violet} strokeWidth={14} strokeLinecap="round" opacity={0.9} />
      <circle cx={tip[0]} cy={tip[1]} r={7} fill={C.emberCore} style={{ filter: `drop-shadow(0 0 10px ${C.ember})` }} />
    </g>
  );
};

/** Ember marker: halo + core + optional leader label. */
export const Ember: React.FC<{ at: Pt; e: number; pulse?: number; label?: string; labelAt?: Pt; anchor?: 'start' | 'middle' | 'end'; o?: number }> = ({ at, e, pulse = 1, label, labelAt, anchor = 'middle', o = 1 }) => (
  <g transform={`translate(${at[0]} ${at[1]})`} opacity={o}>
    <circle r={44 * e * pulse} fill={`${C.ember}22`} stroke={C.ember} strokeWidth={3} />
    <circle r={13 * e} fill={C.emberCore} style={{ filter: `drop-shadow(0 0 16px ${C.ember})` }} />
    {label && labelAt && (
      <g opacity={e}>
        <line x1={0} y1={0} x2={labelAt[0] - at[0]} y2={labelAt[1] - at[1]} stroke={C.ember} strokeWidth={3} />
        <text x={labelAt[0] - at[0]} y={labelAt[1] - at[1] - 14} fill={C.emberCore} fontFamily={FF.headline} fontSize={44} textAnchor={anchor}>{label}</text>
      </g>
    )}
  </g>
);

/** Injectate spreading in the plane between periosteum and tendon (p 0..1). */
export const Bloom: React.FC<{ p: number; frame: number }> = ({ p, frame }) => {
  if (p <= 0) return null;
  const wob = 1 + 0.03 * Math.sin(frame / 6);
  return (
    <g style={{ filter: `drop-shadow(0 0 18px ${C.violet})` }}>
      <defs>
        <radialGradient id="nn-bloom" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor={C.emberCore} stopOpacity={0.95} />
          <stop offset="55%" stopColor={C.violet} stopOpacity={0.75} />
          <stop offset="100%" stopColor={C.electric} stopOpacity={0.15} />
        </radialGradient>
      </defs>
      <ellipse cx={A.plane[0] + 8 * p} cy={A.plane[1]} rx={(14 + 92 * p) * wob} ry={4 + 11 * p} fill="url(#nn-bloom)" />
    </g>
  );
};

/** Femoral nerve outline (dashed): the structure the volume is meant to spare. */
export const Nerve: React.FC<{ o: number }> = ({ o }) => (
  <g opacity={o}>
    <ellipse cx={A.nerve[0]} cy={A.nerve[1]} rx={54} ry={17} fill="none" stroke={C.violet} strokeWidth={4} strokeDasharray="10 8" />
    <Label at={[A.nerve[0], A.nerve[1] - 46]} to={[A.nerve[0], A.nerve[1] - 18]} text="FEMORAL NERVE" o={o} color={C.violet} size={24} />
  </g>
);

/**
 * Anterior view of the right hemipelvis (patient's right = image left) with the transducer placed
 * transversely, medial and caudal to the ASIS. Drawn inside <Screen> so LATERAL / MEDIAL and the
 * schematic footnote are shared with the sono views.
 */
export const PelvisProbe: React.FC<{ frame: number; fps: number; duration: number }> = ({ frame, fps, duration }) => {
  const wing = 'M 90 340 C 70 240 140 150 250 180 C 270 215 300 255 330 300 C 345 325 350 345 352 372 C 280 392 160 402 90 340 Z';
  const ramus = 'M 452 486 C 520 508 590 524 690 550';
  const pelvis = draw(frame, 0, Math.min(55, duration * 0.4));
  const probeAt = 22;
  const probeIn = popIn(frame, fps, probeAt);
  const dy = anticipate(frame, fps, probeAt, 70);
  const beam = draw(frame, probeAt + 14, 16);
  const hint = fade(frame, probeAt + 20, 10);
  const asis = popIn(frame, fps, 10);
  const lab = fade(frame, probeAt + 8, 10);
  return (
    <g>
      <g stroke={C.ivory} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round">
        <path d={wing} pathLength={1} fill={`${C.electric}22`} strokeDasharray={1} strokeDashoffset={1 - pelvis} />
        <circle cx={400} cy={450} r={62} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - pelvis} />
        <path d={ramus} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - pelvis} />
        <path d="M 700 524 L 700 584" fill="none" opacity={pelvis} />
      </g>
      <circle cx={250} cy={180} r={11 * asis} fill={C.ivory} />
      <Label at={[170, 138]} to={[246, 172]} text="ASIS" o={asis} />
      {/* beam */}
      <polygon points="262,322 442,322 480,422 224,422" fill={`${C.electric}22`} stroke={C.electric} strokeWidth={2.5} strokeDasharray="8 8" opacity={beam} />
      {/* medial + caudal hint from ASIS to the probe */}
      <g opacity={hint}>
        <line x1={258} y1={192} x2={332} y2={266} stroke={C.ember} strokeWidth={4} strokeDasharray="10 8" />
        <circle cx={338} cy={272} r={8} fill={C.emberCore} style={{ filter: `drop-shadow(0 0 12px ${C.ember})` }} />
      </g>
      {/* transducer, transverse */}
      <g transform={`translate(0 ${dy})`} opacity={Math.min(1, probeIn * 1.3)}>
        <rect x={252} y={262} width={200} height={60} rx={14} fill={C.navy} stroke={C.ivory} strokeWidth={5} />
        <rect x={262} y={312} width={180} height={7} rx={3} fill={C.electric} />
        <Label at={[470, 276]} text="TRANSDUCER" o={lab} anchor="start" size={24} />
      </g>
    </g>
  );
};
