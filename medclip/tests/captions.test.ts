import { describe, expect, it } from 'vitest';
import { alignToAsr, buildCues, estimateWords, syllables, toSrt, toVtt } from '../src/captions/captions';
import type { Beat } from '../src/core/schema';
import { applyLexicon } from '../src/voice/lexicon';

const beats: Beat[] = [
  { id: 'a', role: 'hook', voice: 'Gabapentin targets alpha-2-delta-1, mostly.', claims: ['C1'], shot: { type: 'x' }, keywords: ['alpha-2-delta-1'] },
  { id: 'b', role: 'core', voice: 'The NNT was 8.9.', claims: ['C2'], shot: { type: 'x' }, keywords: ['8.9'] },
];
const timings = [{ id: 'a', start: 0.2, end: 3.0 }, { id: 'b', start: 3.25, end: 5.0 }];
const lex = { 'alpha-2-delta-1': 'alpha two delta one', NNT: 'N N T', '8.9': 'eight point nine' };

describe('captions', () => {
  it('estimates monotonic word times inside each beat', () => {
    const w = estimateWords(beats, timings, lex);
    expect(w.map((x) => x.text)).toEqual(['Gabapentin', 'targets', 'alpha-2-delta-1,', 'mostly.', 'The', 'NNT', 'was', '8.9.']);
    for (let i = 1; i < w.length; i++) expect(w[i].start).toBeGreaterThanOrEqual(w[i - 1].end - 1e-9);
    expect(w[0].start).toBeCloseTo(0.2);
    expect(w[3].end).toBeLessThanOrEqual(3.0);
    expect(w[4].start).toBeCloseTo(3.25);
    expect(w.filter((x) => x.keyword).map((x) => x.text)).toEqual(['alpha-2-delta-1,', '8.9.']);
  });

  it('never builds a cue across beats and writes valid SRT/VTT', () => {
    const cues = buildCues(estimateWords(beats, timings, lex), 5);
    expect(cues.every((c) => new Set(c.words.map((w) => w.beat)).size === 1)).toBe(true);
    const srt = toSrt(cues);
    expect(srt).toMatch(/^1\n00:00:00,200 --> 00:00:0\d,\d{3}\nGabapentin targets/);
    expect(toVtt(cues).startsWith('WEBVTT\n\n00:00:00.200 --> ')).toBe(true);
  });

  it('snaps to ASR word times when available', () => {
    const est = estimateWords(beats, timings, lex);
    const asr = [
      { text: 'Gabapentin', start: 0.3, end: 0.9 }, { text: 'targets', start: 0.95, end: 1.3 }, { text: 'alpha', start: 1.4, end: 1.7 },
      { text: 'two', start: 1.7, end: 1.9 }, { text: 'delta', start: 1.9, end: 2.2 }, { text: 'one', start: 2.2, end: 2.4 }, { text: 'mostly.', start: 2.5, end: 2.9 },
    ];
    const { words, matched } = alignToAsr(est, asr, lex);
    expect(matched).toBe(4);
    expect(words[2].start).toBe(1.4);
    expect(words[2].end).toBe(2.5); // spans alpha-two-delta-one (ends 2.4), then bridges the 0.1 s gap
    expect(words[3].start).toBe(2.5);
  });

  it('counts syllables roughly', () => {
    expect(syllables('pregabalin')).toBe(4);
    expect(syllables('the')).toBe(1);
  });
});

describe('lexicon', () => {
  it('replaces whole tokens, longest first', () => {
    expect(applyLexicon('alpha-2-delta-1 and alpha-2-delta ligands; NNT 8.9.', lex)).toBe('alpha two delta one and alpha-2-delta ligands; N N T eight point nine.');
    expect(applyLexicon('NNTs', lex)).toBe('NNTs');
  });
});
