import type { Beat } from '../core/schema.js';
import { applyLexicon, type Lexicon } from '../voice/lexicon.js';
import type { BeatTiming } from '../voice/voice.js';

export interface Word { text: string; start: number; end: number; keyword: boolean; beat: string }
export interface Cue { start: number; end: number; words: Word[] }
export type TimingMethod = 'whisper' | 'estimated';
export interface AsrWord { text: string; start: number; end: number }

const bare = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}.-]/gu, '').replace(/^[.-]+|[.-]+$/g, '');

/** Rough English syllable count, good enough to weight word durations. */
export function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return /\d/.test(word) ? word.replace(/\D/g, '').length : 0;
  const groups = w.replace(/e$/, '').match(/[aeiouy]+/g);
  return Math.max(1, groups ? groups.length : 1);
}

function isKeyword(word: string, keywords: string[]): boolean {
  const b = bare(word);
  if (!b) return false;
  return keywords.some((k) => {
    const kb = bare(k);
    return kb === b || (kb.length > 3 && b.startsWith(kb)) || k.split(/\s+/).map(bare).includes(b);
  });
}

/** Distribute each beat's words across the beat's audio span, weighted by spoken syllables and punctuation pauses. */
export function estimateWords(beats: Beat[], timings: BeatTiming[], lex: Lexicon): Word[] {
  const out: Word[] = [];
  for (const beat of beats) {
    const t = timings.find((x) => x.id === beat.id);
    if (!t) throw new Error(`no timing for beat ${beat.id}`);
    const tokens = beat.voice.split(/\s+/).filter(Boolean);
    const weights = tokens.map((tok) => {
      const spoken = applyLexicon(tok.replace(/[,.;:!?]+$/, ''), lex);
      return Math.max(1, spoken.split(/[\s-]+/).reduce((a, w) => a + syllables(w), 0));
    });
    const pauses: number[] = tokens.map((tok) => (/[.!?]$/.test(tok) ? 1.6 : /[,;:]$/.test(tok) ? 0.9 : 0));
    // espeak/kokoro add ~0.1 s of tail silence; keep it out of the last word
    const span = Math.max(0.1, t.end - t.start - 0.1);
    const total = weights.reduce((a, b) => a + b, 0) + pauses.slice(0, -1).reduce((a, b) => a + b, 0);
    let cursor = t.start;
    tokens.forEach((tok, i) => {
      const d = (weights[i] / total) * span;
      out.push({ text: tok, start: round(cursor), end: round(cursor + d), keyword: isKeyword(tok, beat.keywords), beat: beat.id });
      cursor += d + (i < tokens.length - 1 ? (pauses[i] / total) * span : 0);
    });
  }
  return out;
}

/**
 * Snap estimated script words onto ASR (Whisper) word times. Script words keep their written form;
 * each is matched to the next ASR word whose text matches the first spoken token, within a small window.
 * Unmatched words keep their estimate, shifted to stay monotonic.
 */
export function alignToAsr(estimated: Word[], asr: AsrWord[], lex: Lexicon): { words: Word[]; matched: number } {
  let p = 0;
  let matched = 0;
  const out = estimated.map((w) => ({ ...w }));
  for (const w of out) {
    const spoken = applyLexicon(w.text.replace(/[,.;:!?]+$/, ''), lex).split(/[\s-]+/).filter(Boolean);
    const first = bare(spoken[0] ?? '');
    for (let k = p; k < Math.min(asr.length, p + 5); k++) {
      if (first && bare(asr[k].text).replace(/[.-]/g, '') === first.replace(/[.-]/g, '')) {
        const last = Math.min(asr.length - 1, k + spoken.length - 1); // a written word may be several spoken tokens
        w.start = asr[k].start;
        w.end = asr[last].end;
        p = last + 1;
        matched++;
        break;
      }
    }
  }
  // fix ends so words don't overlap and multi-token words extend to the next word
  for (let i = 0; i < out.length; i++) {
    if (i > 0 && out[i].start < out[i - 1].start) out[i].start = out[i - 1].end;
    if (out[i].end < out[i].start) out[i].end = out[i].start + 0.05;
    const next = out[i + 1];
    if (next && next.beat === out[i].beat && next.start > out[i].end && next.start - out[i].end < 0.35) out[i].end = next.start;
  }
  return { words: out, matched };
}

/** Group words into short caption lines: never across beats, break after sentence punctuation. */
export function buildCues(words: Word[], maxWords: number): Cue[] {
  const cues: Cue[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) cues.push({ start: cur[0].start, end: cur[cur.length - 1].end, words: cur });
    cur = [];
  };
  words.forEach((w, i) => {
    if (cur.length && cur[0].beat !== w.beat) flush();
    cur.push(w);
    const next = words[i + 1];
    if (cur.length >= maxWords || /[.!?:]$/.test(w.text) || (/[,;]$/.test(w.text) && cur.length >= 3) || !next) flush();
  });
  // hold each cue on screen until the next one starts (max +0.6 s)
  for (let i = 0; i < cues.length; i++) {
    const next = cues[i + 1];
    cues[i].end = round(next ? Math.min(next.start, cues[i].end + 0.6) : cues[i].end + 0.6);
  }
  return cues;
}

const ts = (s: number, sep: string) => {
  const ms = Math.max(0, Math.round(s * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), sec = Math.floor((ms % 60000) / 1000);
  return `${pad(h)}:${pad(m)}:${pad(sec)}${sep}${String(ms % 1000).padStart(3, '0')}`;
};
const pad = (n: number) => String(n).padStart(2, '0');
const cueText = (c: Cue) => c.words.map((w) => w.text).join(' ');

export const toSrt = (cues: Cue[]) =>
  cues.map((c, i) => `${i + 1}\n${ts(c.start, ',')} --> ${ts(c.end, ',')}\n${cueText(c)}\n`).join('\n');

export const toVtt = (cues: Cue[]) =>
  'WEBVTT\n\n' + cues.map((c) => `${ts(c.start, '.')} --> ${ts(c.end, '.')}\n${cueText(c)}\n`).join('\n');

const round = (n: number) => Math.round(n * 1000) / 1000;
