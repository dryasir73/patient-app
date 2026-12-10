import fs from 'node:fs';
import path from 'node:path';
import { python, run } from '../core/exec.js';
import { r } from '../core/paths.js';
import type { Clip, Config, Profile } from '../core/schema.js';
import { applyLexicon, loadLexicon } from './lexicon.js';

export interface BeatTiming { id: string; start: number; end: number }
export interface VoiceResult {
  engine: string;
  voice: string;
  previewOnly: boolean;
  synthetic: boolean;
  audioFile: string;     // loudness-normalised 48 kHz stereo WAV
  duration: number;      // seconds, whole narration incl. lead-in
  beats: BeatTiming[];
  loudness: { input_i: number; output_i?: number };
}

export const LEAD_IN_S = 0.2;

/** Synthesise every beat, join them with gaps, normalise loudness. */
export function synthesiseVoice(clip: Clip, config: Config, profile: Profile, workDir: string): VoiceResult {
  const mode = profile.voice.mode ?? config.voice.mode;
  if (mode === 'own' || mode === 'cloned') {
    throw new Error(`Voice mode "${mode}" arrives in M4. Use ai_male or ai_female for now.`);
  }
  const dir = path.join(workDir, 'voice');
  fs.mkdirSync(dir, { recursive: true });
  const lex = loadLexicon();
  const items = clip.beats.map((b) => ({ id: b.id, text: applyLexicon(b.voice, lex) }));
  const input = path.join(dir, 'voice_input.json');
  fs.writeFileSync(input, JSON.stringify({ items, voice: config.voice.kokoro_voices[mode] }, null, 2));
  run(python(), [r('py', 'medclip_voice.py'), '--input', input, '--out', dir, '--engine', config.voice.engine]);
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'voice_manifest.json'), 'utf8')) as {
    engine: string; voice: string; preview_only: boolean; synthetic: boolean;
    items: Array<{ id: string; file: string; duration_s: number }>;
  };

  // Timeline: lead-in, beat, gap, beat, ...
  const gap = config.voice.gap_between_beats_s;
  const beats: BeatTiming[] = [];
  const concatList: string[] = [];
  const silence = (secs: number, name: string) => {
    const f = path.join(dir, name);
    run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `anullsrc=r=48000:cl=stereo`, '-t', secs.toFixed(3), '-c:a', 'pcm_s16le', f]);
    return f;
  };
  const lead = silence(LEAD_IN_S, '_lead.wav');
  const gapFile = silence(gap, '_gap.wav');
  concatList.push(lead);
  let t = LEAD_IN_S;
  manifest.items.forEach((it, i) => {
    // resample each beat to 48 kHz stereo so the concat demuxer can join them losslessly
    const res = path.join(dir, `_48k_${it.id}.wav`);
    run('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, it.file), '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', res]);
    beats.push({ id: it.id, start: round(t), end: round(t + it.duration_s) });
    concatList.push(res);
    t += it.duration_s;
    if (i < manifest.items.length - 1) { concatList.push(gapFile); t += gap; }
  });
  const listFile = path.join(dir, 'concat.txt');
  fs.writeFileSync(listFile, concatList.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'));
  const raw = path.join(dir, 'narration_raw.wav');
  run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listFile, '-c:a', 'pcm_s16le', raw]);

  const audioFile = path.join(dir, 'narration.wav');
  const loud = loudnorm(raw, audioFile, config.voice.loudness_lufs, config.voice.true_peak_db);
  return {
    engine: manifest.engine, voice: manifest.voice, previewOnly: manifest.preview_only, synthetic: manifest.synthetic,
    audioFile, duration: round(t), beats, loudness: loud,
  };
}

/**
 * Two-pass EBU R128 loudness normalisation. Targets the true peak 0.5 dB below the limit
 * so the later AAC encode stays under it.
 */
export function loudnorm(input: string, output: string, lufs: number, tp: number): { input_i: number; output_i?: number } {
  const target = `I=${lufs}:TP=${tp - 0.5}:LRA=11`;
  const pass1 = run('ffmpeg', ['-hide_banner', '-i', input, '-af', `loudnorm=${target}:print_format=json`, '-f', 'null', '-']);
  const m = parseLoudnormJson(pass1.stderr);
  const filter = `loudnorm=${target}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true:print_format=json`;
  const pass2 = run('ffmpeg', ['-y', '-hide_banner', '-i', input, '-af', filter, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', output]);
  const m2 = parseLoudnormJson(pass2.stderr);
  return { input_i: Number(m.input_i), output_i: Number(m2.output_i) };
}

export function parseLoudnormJson(stderr: string): Record<string, string> {
  const start = stderr.lastIndexOf('{');
  const end = stderr.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error('loudnorm: no JSON in ffmpeg output');
  return JSON.parse(stderr.slice(start, end + 1));
}

const round = (n: number) => Math.round(n * 1000) / 1000;
