import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Background } from './components/Background';
import { Captions } from './components/Captions';
import { EmberFlash } from './components/EmberFlash';
import { EndCard } from './components/EndCard';
import { SignatureBlock } from './components/SignatureBlock';
import { ensureFonts } from './fonts';
import { LAYOUT } from './layout';
import type { MethodModule } from './method-api';
import type { ClipRenderProps } from './types';

ensureFonts();

/**
 * The core frame every method renders inside. It guarantees the brand background,
 * signature block, captions, house transitions and audio on every clip and format.
 */
export const makeClipComponent = (method: MethodModule): React.FC<ClipRenderProps> => (props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const layout = LAYOUT[props.format];
  const beat = props.beats.find((b) => frame >= b.from && frame < b.to) ?? props.beats[props.beats.length - 1];
  const Shot = beat ? method.shots[beat.shot.type] : undefined;
  const shotProps = beat && { beat, frame: frame - beat.from, duration: beat.to - beat.from, fps, format: props.format, regions: layout.regions };
  return (
    <AbsoluteFill style={{ width: layout.width, height: layout.height, overflow: 'hidden' }}>
      <Background />
      {shotProps && (beat.shot.type === 'end-card' && !Shot
        ? <EndCard {...shotProps} refs={props.endCard.refs} cta={props.endCard.cta} />
        : Shot ? <Shot {...shotProps} /> : <MissingShot type={beat.shot.type} />)}
      <SignatureBlock box={layout.regions.signature} name={props.signature.name} subline={props.signature.subline} logo={props.signature.logo} mark={props.signature.mark} />
      {props.captions.enabled && <Captions box={layout.regions.captions} cues={props.captions.cues} rtl={props.captions.rtl} />}
      <EmberFlash cuts={props.beats.slice(1).map((b) => b.from)} />
      {props.audio && <Audio src={staticFile(props.audio)} />}
    </AbsoluteFill>
  );
};

const MissingShot: React.FC<{ type: string }> = ({ type }) => (
  <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 40 }}>Missing shot type: {type}</AbsoluteFill>
);
