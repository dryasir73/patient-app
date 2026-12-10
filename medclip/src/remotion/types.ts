/** Props passed from the Node pipeline into every method composition. Plain JSON only. */
export interface RenderBeat {
  id: string;
  role: 'hook' | 'core' | 'takehome' | 'cta';
  from: number;          // first frame
  to: number;            // last frame (exclusive)
  shot: { type: string; [k: string]: unknown };
  keywords: string[];
}
export interface RenderWord { text: string; from: number; to: number; keyword: boolean }
export interface RenderCue { from: number; to: number; words: RenderWord[] }
export interface ClipRenderProps {
  [key: string]: unknown;
  format: 'vertical' | 'horizontal';
  fps: number;
  durationInFrames: number;
  audio: string | null;          // file name inside the bundle's public dir
  channel: string;
  signature: { name: string; subline: string; logo: string | null; mark: string | null };
  title: string;
  beats: RenderBeat[];
  captions: { enabled: boolean; rtl: boolean; cues: RenderCue[] };
  endCard: { refs: string; cta: string };
}
