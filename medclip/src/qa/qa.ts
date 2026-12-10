import fs from 'node:fs';
import path from 'node:path';
import { r } from '../core/paths.js';
import type { Config, Method, Profile } from '../core/schema.js';
import type { Cue, TimingMethod } from '../captions/captions.js';
import type { LedgerReport } from '../factcheck/ledger.js';
import { boxInside, LAYOUT, safeZone, type Format } from '../remotion/layout.js';
import brand from '../../assets/brand/brand.json' with { type: 'json' };
import manifest from '../../assets/manifest.json' with { type: 'json' };
import { bannedFraction, hexToRgb, isBanned } from './colour.js';
import { measureLoudness, probe, sampleFrames } from './media.js';

export interface Check { name: string; pass: boolean; detail: string; severity?: 'block' | 'warn' }
export interface QaResult { pass: boolean; checks: Check[] }

/** Teal pixels allowed per frame before failing (anti-aliasing between electric and violet can graze the edge). */
const MAX_BANNED_FRACTION = 0.002;

export function runQa(input: {
  video: string; format: Format; config: Config; profile: Profile; method: Method; ledger: LedgerReport;
  cues: Cue[]; timing: TimingMethod; audioDuration: number; voicePreviewOnly: boolean; logoUsed: string | null;
}): QaResult {
  const c: Check[] = [];
  const { config } = input;
  const info = probe(input.video);
  const L = LAYOUT[input.format];

  c.push({ name: 'Format', pass: info.width === L.width && info.height === L.height, detail: `${info.width}×${info.height} (want ${L.width}×${L.height})` });
  c.push({ name: 'Frame rate', pass: Math.abs(info.fps - config.render.fps) < 0.01, detail: `${info.fps} fps` });
  c.push({ name: 'Video codec', pass: info.vcodec === 'h264' && /high/i.test(info.profile) && info.pixFmt === 'yuv420p', detail: `${info.vcodec} ${info.profile} ${info.pixFmt}` });
  c.push({ name: 'Audio codec', pass: info.acodec === 'aac' && info.sampleRate === 48000, detail: `${info.acodec} ${info.sampleRate} Hz` });

  const min = Math.max(config.clip.min_seconds, input.method.duration_s.min);
  const max = Math.min(config.clip.max_seconds, input.method.duration_s.max);
  c.push({ name: 'Duration', pass: info.duration >= min && info.duration <= max, detail: `${info.duration.toFixed(1)} s (allowed ${min}–${max} s)` });

  const loud = measureLoudness(input.video);
  c.push({ name: 'Loudness', pass: Math.abs(loud.lufs - config.voice.loudness_lufs) <= 1, detail: `${loud.lufs.toFixed(1)} LUFS (target ${config.voice.loudness_lufs} ±1)` });
  c.push({ name: 'True peak', pass: loud.truePeak <= config.voice.true_peak_db, detail: `${loud.truePeak.toFixed(1)} dBTP (max ${config.voice.true_peak_db})` });

  const paletteTeal = Object.entries(brand.colors).filter(([, hex]) => isBanned(hexToRgb(hex), brand.bannedHues));
  c.push({ name: 'Palette has no turquoise/teal', pass: paletteTeal.length === 0, detail: paletteTeal.length ? paletteTeal.map(([k]) => k).join(', ') : 'all brand tokens clear' });
  const [sw, sh] = input.format === 'vertical' ? [108, 192] : [192, 108];
  const frames = sampleFrames(input.video, 1, sw, sh);
  const worst = frames.reduce((m, f, i) => { const v = bannedFraction(f, brand.bannedHues); return v > m.v ? { v, i } : m; }, { v: 0, i: -1 });
  c.push({ name: 'Rendered frames have no turquoise/teal', pass: worst.v <= MAX_BANNED_FRACTION, detail: `${frames.length} frames sampled; worst ${(worst.v * 100).toFixed(3)}% of pixels${worst.i >= 0 ? ` at ${worst.i}s` : ''}` });

  const zone = safeZone(input.format);
  const outside = Object.entries(L.regions).filter(([, b]) => !boxInside(b, zone)).map(([k]) => k);
  c.push({ name: 'Safe zones', pass: outside.length === 0, detail: outside.length ? `outside: ${outside.join(', ')}` : `all text regions inside ${zone.w}×${zone.h} safe area` });
  c.push({ name: 'Signature block', pass: !!input.profile.signature.name && !!input.profile.signature.subline, detail: `${input.profile.signature.name} / ${input.profile.signature.subline}; logo: ${input.logoUsed ?? 'none'}` });
  c.push({
    name: 'Channel logo', pass: !!input.logoUsed, severity: 'warn',
    detail: input.logoUsed ? `${input.logoUsed} (used exactly as supplied)` : `no file matches ${input.profile.logo} — add it to assets/brand/; the signature shows the name only`,
  });

  c.push({ name: 'Claim ledger', pass: input.ledger.ok, detail: `${input.ledger.checkedClaims} claims, ${input.ledger.findings.filter((f) => f.level === 'error').length} errors, ${input.ledger.findings.filter((f) => f.level === 'warning').length} warnings` });

  const monotonic = input.cues.every((q, i) => q.end > q.start && (i === 0 || q.start >= input.cues[i - 1].end - 1e-6));
  const inside = input.cues.every((q) => q.end <= input.audioDuration + 1.0);
  c.push({ name: 'Captions well-formed', pass: monotonic && inside, detail: `${input.cues.length} cues, ordered: ${monotonic}, within audio: ${inside}` });
  c.push({
    name: 'Caption sync (≤100 ms)', pass: input.timing === 'whisper', severity: input.timing === 'whisper' ? 'block' : 'warn',
    detail: input.timing === 'whisper' ? 'word times from faster-whisper' : 'ESTIMATED word times (faster-whisper not installed) — sync not verified',
  });
  c.push({
    name: 'Voice engine', pass: !input.voicePreviewOnly, severity: 'warn',
    detail: input.voicePreviewOnly ? 'espeak-ng PREVIEW voice — install Kokoro for publishable narration' : 'production engine',
  });

  const listed = new Set(manifest.assets.map((a) => a.path));
  const unlisted = Object.values(brand.fonts).map((f) => `brand/fonts/${f.file}`).filter((p) => !listed.has(p));
  if (input.logoUsed && !fs.existsSync(r('assets', 'brand', 'logo.licence.txt'))) unlisted.push('brand/logo (add assets/brand/logo.licence.txt)');
  c.push({ name: 'Asset licences', pass: unlisted.length === 0, detail: unlisted.length ? `unlisted: ${unlisted.join(', ')}` : 'all assets recorded in assets/manifest.json' });

  const pass = c.every((x) => x.pass || x.severity === 'warn');
  return { pass, checks: c };
}

export function qaMarkdown(clipId: string, q: QaResult, extra: string[] = []): string {
  const rows = q.checks.map((x) => `| ${x.pass ? '✅' : x.severity === 'warn' ? '⚠️' : '❌'} | ${x.name} | ${x.detail.replace(/\|/g, '/')} |`);
  return [`# QA report — ${clipId}`, '', `**Result: ${q.pass ? 'PASS' : 'FAIL'}** (⚠️ = warning, does not block)`, '', '| | Check | Detail |', '|---|---|---|', ...rows, '', ...extra].join('\n') + '\n';
}

/** One report for a clip rendered in several formats: overall result, then one table per format. */
export function qaMarkdownMulti(clipId: string, results: Array<{ format: string; qa: QaResult }>, extra: string[] = []): string {
  const rows = (q: QaResult) => q.checks.map((x) => `| ${x.pass ? '✅' : x.severity === 'warn' ? '⚠️' : '❌'} | ${x.name} | ${x.detail.replace(/\|/g, '/')} |`);
  const overall = results.every((x) => x.qa.pass);
  const sections = results.flatMap((x) => [`## ${x.format} — ${x.qa.pass ? 'PASS' : 'FAIL'}`, '', '| | Check | Detail |', '|---|---|---|', ...rows(x.qa), '']);
  return [`# QA report — ${clipId}`, '', `**Result: ${overall ? 'PASS' : 'FAIL'}** across ${results.map((x) => x.format).join(' + ')} (⚠️ = warning, does not block)`, '', ...sections, ...extra].join('\n') + '\n';
}

export const writeText = (dir: string, name: string, text: string) => fs.writeFileSync(path.join(dir, name), text, 'utf8');
