import React from 'react';
import { Composition } from 'remotion';
import { makeClipComponent } from './ClipFrame';
import { LAYOUT } from './layout';
import type { MethodModule } from './method-api';
import type { ClipRenderProps } from './types';

// Auto-discover method plugins: every methods/<id>/index.tsx is registered. No core edits needed.
const ctx = require.context('../../methods', true, /^\.\/[a-z0-9-]+\/index\.tsx$/);
const methods: MethodModule[] = ctx.keys().map((k) => (ctx<{ default: MethodModule }>(k)).default);

const sample: ClipRenderProps = {
  format: 'vertical', fps: 30, durationInFrames: 150, audio: null, channel: 'pain',
  signature: { name: 'Dr Yasir Alkhazraji', subline: 'Pain Clinic – Iraq / Baghdad', logo: null, mark: null },
  title: 'Sample',
  beats: [{ id: 'hook', role: 'hook', from: 0, to: 150, shot: { type: 'title-card', title: 'MEDCLIP STUDIO', subtitle: 'Preview' }, keywords: [] }],
  captions: { enabled: true, rtl: false, cues: [{ from: 10, to: 140, words: [{ text: 'Studio', from: 10, to: 60, keyword: true }, { text: 'preview', from: 60, to: 140, keyword: false }] }] },
  endCard: { refs: 'Ref 2025', cta: 'Follow for more.' },
};

export const Root: React.FC = () => (
  <>
    {methods.flatMap((m) =>
      m.formats.map((format) => (
        <Composition
          key={`${m.id}-${format}`}
          id={`${m.id}-${format}`}
          component={makeClipComponent(m)}
          width={LAYOUT[format].width}
          height={LAYOUT[format].height}
          fps={30}
          durationInFrames={150}
          defaultProps={{ ...sample, format }}
          calculateMetadata={({ props }) => ({ durationInFrames: props.durationInFrames, fps: props.fps })}
        />
      )),
    )}
  </>
);
