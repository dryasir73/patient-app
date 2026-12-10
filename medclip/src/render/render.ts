import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { run } from '../core/exec.js';
import { r } from '../core/paths.js';
import type { Config } from '../core/schema.js';
import type { ClipRenderProps } from '../remotion/types.js';
import brand from '../../assets/brand/brand.json' with { type: 'json' };

/** Stage the bundle's public dir: brand fonts, narration audio and (if present) the logo. */
export function stagePublicDir(workDir: string, audioFile: string | null, logoPath: string | null): { dir: string; audio: string | null; logo: string | null } {
  const dir = path.join(workDir, 'public');
  fs.mkdirSync(path.join(dir, 'fonts'), { recursive: true });
  for (const f of Object.values(brand.fonts)) fs.copyFileSync(r('assets', 'brand', 'fonts', f.file), path.join(dir, 'fonts', f.file));
  let audio: string | null = null;
  if (audioFile) { audio = 'narration.wav'; fs.copyFileSync(audioFile, path.join(dir, audio)); }
  let logo: string | null = null;
  if (logoPath && fs.existsSync(logoPath)) { logo = `logo${path.extname(logoPath)}`; fs.copyFileSync(logoPath, path.join(dir, logo)); }
  return { dir, audio, logo };
}

/**
 * Render video frames with Remotion (muted), then mux the loudness-normalised narration with
 * ffmpeg so the audio is exactly AAC 48 kHz and the video stays H.264 High / yuv420p.
 */
export async function renderClip(opts: {
  config: Config; methodId: string; props: ClipRenderProps; publicDir: string; audioFile: string | null; outFile: string; log?: (m: string) => void;
}): Promise<void> {
  const log = opts.log ?? (() => {});
  const compId = `${opts.methodId}-${opts.props.format}`;
  log('bundling Remotion project…');
  const serveUrl = await bundle({ entryPoint: r('src', 'remotion', 'index.ts'), publicDir: opts.publicDir });
  const browserExecutable = opts.config.render.browser_executable || process.env.MEDCLIP_BROWSER || null;
  const composition = await selectComposition({ serveUrl, id: compId, inputProps: opts.props, browserExecutable });
  const silent = opts.outFile.replace(/\.mp4$/, '.video.mp4');
  let last = -1;
  await renderMedia({
    composition, serveUrl, codec: 'h264', outputLocation: silent, inputProps: opts.props, browserExecutable,
    crf: 10, pixelFormat: 'yuv420p', muted: true, x264Preset: 'veryfast', // near-lossless intermediate
    chromiumOptions: { gl: 'swangle' },
    onProgress: ({ progress }) => { const pct = Math.floor(progress * 10) * 10; if (pct !== last) { last = pct; log(`rendering ${pct}%`); } },
  });
  log('encoding final H.264 High / yuv420p (BT.709, limited range)…');
  const video = ['-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', String(opts.config.render.crf),
    '-vf', 'scale=out_range=tv:out_color_matrix=bt709,format=yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-r', String(opts.props.fps)];
  const audio = opts.audioFile ? ['-i', opts.audioFile, '-map', '0:v:0', '-map', '1:a:0', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2'] : [];
  run('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, ...audio, ...video, '-movflags', '+faststart', opts.outFile]);
  fs.rmSync(silent);
}
