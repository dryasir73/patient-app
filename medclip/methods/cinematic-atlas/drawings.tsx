import React from 'react';
import { C, FF } from '../../src/remotion/brand';
import { draw } from '../../src/remotion/motion';

/**
 * Own line-art drawings for Cinematic Atlas (viewBox 850x660, stage-sized). Each path draws
 * itself in order. `anchors` are named points for the ember marker.
 * Schematic teaching diagrams, not to scale.
 */
export interface Drawing {
  anchors: Record<string, [number, number]>;
  Render: React.FC<{ frame: number; dampen: number; drawFrames: number }>;
}

const Stroke: React.FC<{ d: string; p: number; color?: string; width?: number; fill?: string; dash?: boolean }> = ({ d, p, color = C.ivory, width = 5, fill = 'none', dash }) => (
  <path d={d} pathLength={1} fill={fill} fillOpacity={p >= 1 ? 1 : 0} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round"
    strokeDasharray={dash ? undefined : 1} strokeDashoffset={dash ? undefined : 1 - p} style={{ transition: 'none' }} />
);

const Label: React.FC<{ x: number; y: number; text: string; o: number; anchor?: 'start' | 'middle' | 'end' }> = ({ x, y, text, o, anchor = 'start' }) => (
  <text x={x} y={y} fill={C.ivory} opacity={0.75 * o} fontFamily={FF.ui} fontWeight={500} fontSize={22} letterSpacing={2} textAnchor={anchor}>{text}</text>
);

const LineGrad: React.FC<{ id: string }> = ({ id }) => (
  <defs>
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor={C.electric} />
      <stop offset="100%" stopColor={C.violet} />
    </linearGradient>
  </defs>
);

/** Presynaptic terminal, vesicles, voltage-gated Ca2+ channel with α2δ-1, postsynaptic membrane. */
export const synapse: Drawing = {
  anchors: { alpha2delta: [292, 432], channel: [330, 440], vesicles: [430, 290], cleft: [425, 490] },
  Render: ({ frame, dampen, drawFrames }) => {
    const seg = drawFrames / 6;
    const p = (i: number) => draw(frame, i * seg * 0.8, seg * 1.4);
    const ions = Array.from({ length: 6 }, (_, i) => {
      const speed = 1 - 0.75 * dampen;
      const t = ((frame * 0.03 * speed + i / 6) % 1);
      return { x: 330 + Math.sin(i * 2.1) * 6, y: 330 + t * 120, o: (i % (dampen > 0.5 ? 3 : 1) === 0 ? 1 : 0.15) * (1 - t) };
    });
    const released = Array.from({ length: 5 }, (_, i) => {
      const t = ((frame * 0.02 + i / 5) % 1);
      return { x: 360 + i * 32, y: 455 + t * 50, o: (1 - dampen * 0.8) * Math.sin(t * Math.PI) };
    });
    return (
      <g>
        <LineGrad id="syn" />
        <Stroke d="M 255 0 C 255 110 125 150 132 290 C 140 420 300 448 425 448 C 550 448 710 420 718 290 C 725 150 595 110 595 0" p={p(0)} width={6} />
        {[[330, 250], [425, 210], [520, 255], [380, 335], [480, 340], [425, 280]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={30} fill={`${C.violet}33`} stroke="url(#syn)" strokeWidth={4} pathLength={1}
            strokeDasharray={1} strokeDashoffset={1 - p(1 + i * 0.25)} />
        ))}
        {/* voltage-gated calcium channel in the presynaptic membrane */}
        <Stroke d="M 312 410 L 312 470 M 348 410 L 348 470" p={p(2.5)} color={C.electric} width={10} />
        {/* α2δ-1 subunit, extracellular lobe tethered to the channel */}
        <Stroke d="M 312 440 C 300 440 292 445 292 455 C 292 478 270 488 262 470 C 254 452 270 430 292 432" p={p(3)} color={C.violet} width={6} />
        {/* postsynaptic membrane with receptors */}
        <Stroke d="M 90 548 C 290 515 560 515 760 548" p={p(3.6)} width={6} />
        {[300, 425, 550].map((x, i) => <Stroke key={x} d={`M ${x - 18} 528 L ${x - 18} 505 L ${x + 18} 505 L ${x + 18} 528`} p={p(4 + i * 0.3)} color={C.electric} width={5} />)}
        {ions.map((ion, i) => <circle key={i} cx={ion.x} cy={ion.y} r={7} fill={C.electric} opacity={ion.o * p(5)} />)}
        {released.map((r, i) => <circle key={i} cx={r.x} cy={r.y} r={6} fill={C.ivory} opacity={r.o * p(5)} />)}
        <Label x={425} y={130} text="PRESYNAPTIC TERMINAL" o={p(1)} anchor="middle" />
        <Label x={380} y={420} text="Ca²⁺ CHANNEL" o={p(3)} />
        <Label x={780} y={600} text="POSTSYNAPTIC" o={p(4)} anchor="end" />
      </g>
    );
  },
};

/** Dorsal root ganglion, central root and spinal cord cross-section with dorsal horns. */
export const dorsalHorn: Drawing = {
  anchors: { drg: [150, 230], dorsalHorn: [505, 190], root: [330, 170] },
  Render: ({ frame, dampen, drawFrames }) => {
    const seg = drawFrames / 5;
    const p = (i: number) => draw(frame, i * seg * 0.8, seg * 1.4);
    const root = (t: number) => {
      // cubic bezier M 215 215 C 320 150 420 120 500 180
      const x = (1 - t) ** 3 * 215 + 3 * (1 - t) ** 2 * t * 320 + 3 * (1 - t) * t * t * 420 + t ** 3 * 500;
      const y = (1 - t) ** 3 * 215 + 3 * (1 - t) ** 2 * t * 150 + 3 * (1 - t) * t * t * 120 + t ** 3 * 180;
      return [x, y];
    };
    const cargo = Array.from({ length: 7 }, (_, i) => {
      const t = ((frame * 0.012 * (1 - 0.7 * dampen) + i / 7) % 1);
      return { pt: root(t), o: (dampen > 0.5 && i % 2 === 1 ? 0.1 : 1) * Math.sin(t * Math.PI) };
    });
    return (
      <g>
        <LineGrad id="dh" />
        <ellipse cx={560} cy={350} rx={235} ry={195} fill="none" stroke={C.ivory} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p(0)} />
        <Stroke p={p(1)} color="url(#dh)" width={5} fill={`${C.electric}1F`}
          d="M 560 350 C 530 320 500 270 490 210 C 485 180 505 170 520 190 C 545 230 550 290 560 320 C 570 290 575 230 600 190 C 615 170 635 180 630 210 C 620 270 590 320 560 350 C 590 380 620 420 625 490 C 627 520 600 525 590 500 C 575 450 565 400 560 380 C 555 400 545 450 530 500 C 520 525 493 520 495 490 C 500 420 530 380 560 350 Z" />
        <ellipse cx={150} cy={230} rx={72} ry={48} fill={`${C.violet}26`} stroke={C.ivory} strokeWidth={5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p(2)} />
        <circle cx={150} cy={230} r={16} fill={C.ivory} opacity={p(2.5) * 0.8} />
        <Stroke d="M 0 300 C 40 280 70 250 80 240" p={p(2.6)} width={5} />
        <Stroke d="M 215 215 C 320 150 420 120 500 180" p={p(3)} width={5} />
        {cargo.map((c, i) => <circle key={i} cx={c.pt[0]} cy={c.pt[1]} r={9} fill={C.violet} stroke={C.ivory} strokeWidth={2} opacity={c.o * p(4)} />)}
        <Label x={150} y={320} text="DRG" o={p(2)} anchor="middle" />
        <Label x={640} y={150} text="DORSAL HORN" o={p(1.5)} />
        <Label x={340} y={110} text="α2δ-1 TRAFFIC →" o={p(4)} anchor="middle" />
      </g>
    );
  },
};

export const DRAWINGS: Record<string, Drawing> = { synapse, 'dorsal-horn': dorsalHorn };
