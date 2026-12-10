import fs from 'node:fs';
import path from 'node:path';
import { alignToAsr, buildCues, estimateWords, toSrt, toVtt, type AsrWord, type TimingMethod, type Word } from './captions/captions.js';
import { python, run } from './core/exec.js';
import { loadClip, loadConfig, loadProfile } from './core/load.js';
import { r, ROOT } from './core/paths.js';
import type { Clip } from './core/schema.js';
import { checkLedger } from './factcheck/ledger.js';
import { discoverMethods } from './methods/registry.js';
import { descriptionTxt, referencesTxt, scriptMd, teleprompterTxt } from './package/package.js';
import { qaMarkdown, runQa, writeText } from './qa/qa.js';
import type { ClipRenderProps } from './remotion/types.js';
import { renderClip, stagePublicDir } from './render/render.js';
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
  const shotTypes = new Set([...method.shots, 'end-card']);
  for (const b of clip.beats) if (!shotTypes.has(b.shot.type)) throw new Error(`beat ${b.id}: shot "${b.shot.type}" is not offered by ${method.id}`);
  const ledger = checkLedger(clip);
  return { config, clip, profile, method, ledger };
}

/** Full M1 pipeline for one clip: check → voice → captions → render → QA → package. */
export async function buildClip(clipArg: string, opts: { log?: (m: string) => void; force?: boolean; date?: string } = {}) {
  const log = opts.log ?? console.log;
  const { config, clip, profile, method, ledger } = validateClip(clipArg);
  if (!ledger.ok && !opts.force) {
    throw new Error(`Claim ledger failed — fix before rendering:\n${ledger.findings.filter((f) => f.level === 'error').map((f) => `  - ${f.where}: ${f.message}`).join('\n')}`);
  }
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
  const logoPath = r(profile.logo);
  const staged = stagePublicDir(workDir, voice.audioFile, logoPath);
  const props: ClipRenderProps = {
    format: 'vertical', fps, durationInFrames: f(totalS), audio: null, channel: clip.channel,
    signature: { ...profile.signature, logo: staged.logo }, title: clip.title, beats,
    captions: {
      enabled: config.captions.default_language === 'en' && config.captions.burn_in, rtl: false,
      cues: cues.map((c) => ({ from: f(c.start), to: f(c.end), words: c.words.map((w) => ({ text: w.text, from: f(w.start), to: f(w.end), keyword: w.keyword })) })),
    },
    endCard: { refs: clip.end_card_refs, cta: profile.cta },
  };
  writeText(workDir, 'render_props.json', JSON.stringify(props, null, 1));

  const video = path.join(outDir, 'vertical.mp4');
  await renderClip({ config, methodId: method.id, props, publicDir: staged.dir, audioFile: voice.audioFile, outFile: video, log });

  log('qa: checking…');
  const qa = runQa({ video, format: 'vertical', config, profile, method, ledger, cues, timing, audioDuration: voice.duration, voicePreviewOnly: voice.previewOnly, logoUsed: staged.logo });

  writePackage(outDir, clip, { profile, ledger, cues, syntheticVoice: voice.synthetic, sidecars: config.captions.sidecar });
  writeText(outDir, 'qa_report.md', qaMarkdown(clip.id, qa, [
    `Voice: ${voice.engine} / ${voice.voice}; narration loudness before encode ${voice.loudness.output_i ?? '?'} LUFS.`,
    `Caption timing: ${timing}.`,
    'Independent medical fact-check agent: not yet built (M3). Dr Yasir must review every claim in script.md before approval.',
  ]));
  writeText(outDir, 'review_status.json', JSON.stringify({ clip: clip.id, status: 'awaiting-review', qa: qa.pass ? 'pass' : 'fail', approved: false, created: new Date().toISOString() }, null, 2));
  log(`qa: ${qa.pass ? 'PASS' : 'FAIL'} — ${qa.checks.filter((c) => !c.pass).map((c) => c.name).join(', ') || 'all checks passed'}`);
  return { outDir, qa, video };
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
