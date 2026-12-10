import fs from 'node:fs';
import path from 'node:path';
import { alignToAsr, buildCues, estimateWords, toSrt, toVtt, type AsrWord, type TimingMethod, type Word } from './captions/captions.js';
import { resolveBrandFile } from './brand/logo.js';
import { python, run } from './core/exec.js';
import { loadClip, loadConfig, loadProfile } from './core/load.js';
import { r, ROOT } from './core/paths.js';
import type { Clip } from './core/schema.js';
import { checkLedger } from './factcheck/ledger.js';
import { discoverMethods } from './methods/registry.js';
import { checkRouting } from './methods/router.js';
import { descriptionTxt, referencesTxt, scriptMd, teleprompterTxt } from './package/package.js';
import { qaMarkdown, qaMarkdownMulti, runQa, writeText } from './qa/qa.js';
import type { Format } from './remotion/layout.js';
import type { ClipRenderProps } from './remotion/types.js';
import { bundleProject, renderClip, renderFrame, stagePublicDir } from './render/render.js';
import { loadLexicon } from './voice/lexicon.js';
import { synthesiseVoice } from './voice/voice.js';

export const END_TAIL_S = 2.5;

export function todayIn(tz: string, d = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

export function validateClip(clipArg: string) {
  const config = loadConfig();
  const clip = loadClip(clipArg);
  const profile = loadProfile(config, clip.channel);
  const methods = discoverMethods();
  const method = methods.get(clip.method);
  if (!method) throw new Error(`Unknown method "${clip.method}". Available: ${[...methods.keys()].join(', ')}`);
  if (!config.methods_enabled.includes(method.id) || !profile.methods_enabled.includes(method.id)) throw new Error(`Method "${method.id}" is not enabled in config.yaml and the ${profile.id} profile`);
  const routing = checkRouting(clip);
  if (routing) throw new Error(routing);
  const shotTypes = new Set([...method.shots, 'end-card']);
  for (const b of clip.beats) if (!shotTypes.has(b.shot.type)) throw new Error(`beat ${b.id}: shot "${b.shot.type}" is not offered by ${method.id}`);
  const ledger = checkLedger(clip);
  return { config, clip, profile, method, ledger };
}

/** Formats to render: explicit request, else config.formats limited to what the method supports. */
export function resolveFormats(config: { formats: Format[] }, method: { id: string; formats: Format[] }, requested?: Format[]): Format[] {
  const formats = requested?.length ? requested : config.formats.filter((f) => method.formats.includes(f));
  const bad = formats.filter((f) => !method.formats.includes(f));
  if (bad.length || formats.length === 0) throw new Error(`Method "${method.id}" does not support format(s): ${(bad.length ? bad : requested ?? config.formats).join(', ')} (supports: ${method.formats.join(', ')})`);
  return [...new Set(formats)];
}

/** Full pipeline for one clip: check → voice → captions → render (each format) → QA → package. */
export async function buildClip(clipArg: string, opts: { log?: (m: string) => void; force?: boolean; date?: string; formats?: Format[] } = {}) {
  const log = opts.log ?? console.log;
  const { config, clip, profile, method, ledger } = validateClip(clipArg);
  if (!ledger.ok && !opts.force) {
    throw new Error(`Claim ledger failed — fix before rendering:\n${ledger.findings.filter((f) => f.level === 'error').map((f) => `  - ${f.where}: ${f.message}`).join('\n')}`);
  }
  const formats = resolveFormats(config, method, opts.formats);
  const date = opts.date ?? todayIn(config.timezone);
  const outDir = path.join(ROOT, config.output_dir, date, clip.channel, clip.id);
  const workDir = path.join(outDir, '_work');
  fs.mkdirSync(workDir, { recursive: true });
  log(`→ ${clip.id} → ${path.relative(ROOT, outDir)}`);

  log('voice: synthesising beats…');
  const voice = synthesiseVoice(clip, config, profile, workDir);
  log(`voice: ${voice.engine} (${voice.voice}) ${voice.duration.toFixed(1)} s${voice.previewOnly ? ' — PREVIEW ONLY' : ''}`);

  const lex = loadLexicon();
  let words: Word[] = estimateWords(clip.beats, voice.beats, lex);
  let timing: TimingMethod = 'estimated';
  const asrFile = path.join(workDir, 'asr_words.json');
  const asr = run(python(), [r('py', 'medclip_align.py'), voice.audioFile, asrFile], { allowFail: true });
  if (asr.code === 0) {
    const asrWords = (JSON.parse(fs.readFileSync(asrFile, 'utf8')).words as AsrWord[]);
    const aligned = alignToAsr(words, asrWords, lex);
    if (aligned.matched >= words.length * 0.6) { words = aligned.words; timing = 'whisper'; }
    log(`captions: whisper matched ${aligned.matched}/${words.length} words`);
  } else {
    log('captions: faster-whisper not available → estimated word timing');
  }
  const cues = buildCues(words, config.captions.max_words_per_line);

  const fps = config.render.fps;
  const totalS = voice.duration + END_TAIL_S;
  const f = (s: number) => Math.round(s * fps);
  const beats = clip.beats.map((b, i) => {
    const t = voice.beats[i];
    const next = voice.beats[i + 1];
    const from = i === 0 ? 0 : f(t.start - config.voice.gap_between_beats_s / 2);
    const to = next ? f(next.start - config.voice.gap_between_beats_s / 2) : f(totalS);
    return { id: b.id, role: b.role, from, to, shot: b.shot, keywords: b.keywords };
  });
  const staged = stagePublicDir(workDir, voice.audioFile, resolveBrandFile(profile.logo, ROOT), resolveBrandFile(profile.logo_mark, ROOT));
  log(staged.logo ? `logo: ${staged.logo} (from ${profile.logo})` : `logo: none found for ${profile.logo} — signature shows the name only`);
  const baseProps: ClipRenderProps = {
    format: formats[0], fps, durationInFrames: f(totalS), audio: null, channel: clip.channel,
    signature: { ...profile.signature, logo: staged.logo, mark: staged.mark }, title: clip.title, beats,
    captions: {
      enabled: config.captions.default_language === 'en' && config.captions.burn_in, rtl: false,
      cues: cues.map((c) => ({ from: f(c.start), to: f(c.end), words: c.words.map((w) => ({ text: w.text, from: f(w.start), to: f(w.end), keyword: w.keyword })) })),
    },
    endCard: { refs: clip.end_card_refs, cta: profile.cta },
  };
  writeText(workDir, 'render_props.json', JSON.stringify(baseProps, null, 1));

  const serveUrl = await bundleProject(staged.dir, log);
  const results: Array<{ format: Format; video: string; qa: ReturnType<typeof runQa> }> = [];
  for (const format of formats) {
    const props: ClipRenderProps = { ...baseProps, format };
    const video = path.join(outDir, `${format}.mp4`);
    log(`format: ${format}`);
    await renderClip({ config, methodId: method.id, props, publicDir: staged.dir, serveUrl, audioFile: voice.audioFile, outFile: video, log });
    log(`qa (${format}): checking…`);
    const qa = runQa({ video, format, config, profile, method, ledger, cues, timing, audioDuration: voice.duration, voicePreviewOnly: voice.previewOnly, logoUsed: staged.logo });
    log(`qa (${format}): ${qa.pass ? 'PASS' : 'FAIL'} — ${qa.checks.filter((c) => !c.pass).map((c) => c.name).join(', ') || 'all checks passed'}`);
    results.push({ format, video, qa });
  }

  const pass = results.every((x) => x.qa.pass);
  writePackage(outDir, clip, { profile, ledger, cues, syntheticVoice: voice.synthetic, sidecars: config.captions.sidecar });
  const extra = [
    `Voice: ${voice.engine} / ${voice.voice}; narration loudness before encode ${voice.loudness.output_i ?? '?'} LUFS.`,
    `Caption timing: ${timing}.`,
    ...(clip.routing_override ? [`Routing override: ${clip.routing_override}`] : []),
    'Independent medical fact-check agent: not yet built (M3). Dr Yasir must review every claim in script.md before approval.',
  ];
  writeText(outDir, 'qa_report.md', results.length === 1
    ? qaMarkdown(clip.id, results[0].qa, extra)
    : qaMarkdownMulti(clip.id, results.map((x) => ({ format: x.format, qa: x.qa })), extra));
  writeText(outDir, 'review_status.json', JSON.stringify({ clip: clip.id, status: 'awaiting-review', formats, qa: pass ? 'pass' : 'fail', approved: false, created: new Date().toISOString() }, null, 2));
  return { outDir, qa: { pass, checks: results.flatMap((x) => x.qa.checks) }, video: results[0].video, videos: results.map((x) => x.video) };
}

export function writePackage(outDir: string, clip: Clip, o: { profile: ReturnType<typeof loadProfile>; ledger: ReturnType<typeof checkLedger>; cues: ReturnType<typeof buildCues>; syntheticVoice: boolean; sidecars: string[] }) {
  if (o.sidecars.includes('srt')) writeText(outDir, 'captions.en.srt', toSrt(o.cues));
  if (o.sidecars.includes('vtt')) writeText(outDir, 'captions.en.vtt', toVtt(o.cues));
  writeText(outDir, 'title.txt', clip.title + '\n');
  writeText(outDir, 'description.txt', descriptionTxt(clip, o.profile, { syntheticVoice: o.syntheticVoice }));
  writeText(outDir, 'references.txt', referencesTxt(clip));
  writeText(outDir, 'script.md', scriptMd(clip, o.ledger));
  writeText(outDir, 'teleprompter.txt', teleprompterTxt(clip));
  writeText(outDir, 'claim_ledger.json', JSON.stringify({ claims: clip.claims, check: o.ledger }, null, 2));
  writeText(outDir, 'evidence_snapshot.json', JSON.stringify({ date: clip.evidence_snapshot_date, sources: clip.sources }, null, 2));
}

/**
 * Render one PNG frame of an already-built clip (re-using its saved voice/caption timing) so the
 * look of a format, logo or method can be checked in minutes instead of a full render.
 */
export async function stillClip(clipArg: string, o: { format?: Format; at?: number | number[]; out?: string; log?: (m: string) => void } = {}) {
  const log = o.log ?? console.log;
  const { config, clip, profile, method } = validateClip(clipArg);
  const format = o.format ?? 'vertical';
  if (!method.formats.includes(format)) throw new Error(`Method "${method.id}" does not support format "${format}" (supports: ${method.formats.join(', ')})`);
  const outRoot = path.join(ROOT, config.output_dir);
  const dates = fs.existsSync(outRoot) ? fs.readdirSync(outRoot).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().reverse() : [];
  const date = dates.find((d) => fs.existsSync(path.join(outRoot, d, clip.channel, clip.id, '_work', 'render_props.json')));
  if (!date) throw new Error(`No built clip found for ${clip.id}. Run \`medclip build ${clip.id}\` first (the still re-uses its saved timing).`);
  const workDir = path.join(outRoot, date, clip.channel, clip.id, '_work');
  const saved = JSON.parse(fs.readFileSync(path.join(workDir, 'render_props.json'), 'utf8')) as ClipRenderProps;
  const staged = stagePublicDir(workDir, null, resolveBrandFile(profile.logo, ROOT), resolveBrandFile(profile.logo_mark, ROOT));
  const props: ClipRenderProps = { ...saved, format, audio: null, signature: { ...profile.signature, logo: staged.logo, mark: staged.mark } };
  const ats = Array.isArray(o.at) ? o.at : [o.at ?? 2];
  if (o.out && ats.length > 1) throw new Error('--out can only be used with a single --at time');
  const serveUrl = await bundleProject(staged.dir, log);   // one bundle for all frames
  const outs: string[] = [];
  for (const t of ats) {
    const frame = Math.min(props.durationInFrames - 1, Math.max(0, Math.round(t * props.fps)));
    const out = o.out ?? path.join(workDir, 'stills', `${format}_${frame}.png`);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await renderFrame({ config, methodId: method.id, props, serveUrl, frame, outFile: out });
    log(`still: ${out} (${format}, frame ${frame}, logo: ${staged.logo ?? 'none'})`);
    outs.push(out);
  }
  return outs;
}
