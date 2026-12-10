import type React from 'react';
import type { Box, Format } from './layout';
import type { RenderBeat } from './types';

export interface ShotProps {
  beat: RenderBeat;
  frame: number;        // frame relative to the beat start
  duration: number;     // beat length in frames
  fps: number;
  format: Format;
  regions: Record<string, Box>;
}

/**
 * A presentation method plugin (methods/<id>/index.tsx default export).
 * The core frame always draws background, signature block, captions, transitions and audio;
 * a method only draws its shots inside the heading/stage regions.
 */
export interface MethodModule {
  id: string;
  formats: Format[];
  shots: Record<string, React.FC<ShotProps>>;
}
