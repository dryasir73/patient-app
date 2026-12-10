import { describe, expect, it } from 'vitest';
import { loadClip } from '../src/core/load';
import { checkLedger, extractNumbers, normalise } from '../src/factcheck/ledger';

const fresh = () => structuredClone(loadClip('pain-0001-gabapentinoids'));

describe('claim ledger', () => {
  it('passes the sample pain clip with no errors or warnings', () => {
    const rep = checkLedger(fresh());
    expect(rep.findings).toEqual([]);
    expect(rep.ok).toBe(true);
  });

  it('fails when a quote is not verbatim in the source excerpt', () => {
    const clip = fresh();
    clip.claims[0].quote = 'Gabapentinoids are definitely pure calcium channel blockers.';
    const rep = checkLedger(clip);
    expect(rep.ok).toBe(false);
    expect(rep.findings.some((f) => f.message.includes('quote not found'))).toBe(true);
  });

  it('fails when a number on screen has no supporting claim', () => {
    const clip = fresh();
    const effect = clip.beats.find((b) => b.id === 'effect')!;
    effect.voice = 'The number needed to treat was 4.2.';
    expect(checkLedger(clip).findings.some((f) => f.where === 'beat effect' && f.message.includes('4.2'))).toBe(true);
  });

  it('fails when a claim number is not in its quote', () => {
    const clip = fresh();
    clip.claims.find((c) => c.id === 'C7')!.text = 'NNT was 6.5.';
    expect(checkLedger(clip).ok).toBe(false);
  });

  it('fails when a core beat has no claim, and when a beat cites an unknown claim', () => {
    const clip = fresh();
    clip.beats[1].claims = [];
    clip.beats[2].claims = ['C99'];
    const msgs = checkLedger(clip).findings.map((f) => f.message);
    expect(msgs).toContain('core beat has no supporting claim');
    expect(msgs).toContain('cites unknown claim "C99"');
  });

  it('flags sources older than 10 years as classic (warning only)', () => {
    const clip = fresh();
    clip.sources[2].year = 2009;
    const rep = checkLedger(clip);
    expect(rep.findings.some((f) => f.level === 'warning' && f.message.includes('classic'))).toBe(true);
  });

  it('normalises Lancet decimal points and PubMed superscripts', () => {
    expect(normalise('NNT=8·9 Ca^2+^')).toBe('nnt=8.9 ca2+');
    expect(extractNumbers('NNT 8.9 (95% CI 7·4–11·10), α2δ-1, 1ST LINE')).toEqual([8.9, 7.4, 11.1]);
  });
});
