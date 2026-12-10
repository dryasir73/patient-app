import { spawnSync } from 'node:child_process';
import { run } from '../core/exec.js';
import { parseLoudnormJson } from '../voice/voice.js';

export interface ProbeInfo {
  width: number; height: number; fps: number; vcodec: string; profile: string; pixFmt: string;
  acodec: string | null; sampleRate: number | null; duration: number;
}

export function probe(file: string): ProbeInfo {
  const out = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]).stdout);
  const v = out.streams.find((s: { codec_type: string }) => s.codec_type === 'video');
  const a = out.streams.find((s: { codec_type: string }) => s.codec_type === 'audio');
  const [n, d] = String(v.r_frame_rate).split('/').map(Number);
  return {
    width: v.width, height: v.height, fps: d ? n / d : n, vcodec: v.codec_name, profile: v.profile, pixFmt: v.pix_fmt,
    acodec: a?.codec_name ?? null, sampleRate: a ? Number(a.sample_rate) : null, duration: Number(out.format.duration),
  };
}

/** Integrated loudness (LUFS) and true peak (dBTP) of a media file's audio. */
export function measureLoudness(file: string): { lufs: number; truePeak: number } {
  const res = run('ffmpeg', ['-hide_banner', '-i', file, '-af', 'loudnorm=print_format=json', '-f', 'null', '-']);
  const j = parseLoudnormJson(res.stderr);
  return { lufs: Number(j.input_i), truePeak: Number(j.input_tp) };
}

/** Grab small RGB frames at `everySeconds` for colour checks. */
export function sampleFrames(file: string, everySeconds = 1, w = 108, h = 192): Buffer[] {
  const p = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `fps=1/${everySeconds},scale=${w}:${h}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1024 * 1024 * 512 });
  if (p.status !== 0) throw new Error(`ffmpeg frame sampling failed: ${p.stderr?.toString().slice(-500)}`);
  const buf = p.stdout as Buffer;
  return splitFrames(buf, w * h * 3);
}
function splitFrames(buf: Buffer, size: number): Buffer[] {
  const out: Buffer[] = [];
  for (let i = 0; i + size <= buf.length; i += size) out.push(buf.subarray(i, i + size));
  return out;
}
