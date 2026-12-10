import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadClip, loadConfig, loadProfile } from '../src/core/load';
import { r } from '../src/core/paths';
import { discoverMethods } from '../src/methods/registry';
import { descriptionTxt, fullCitation, referencesTxt } from '../src/package/package';
import { todayIn, validateClip } from '../src/pipeline';

describe('config, profiles, methods', () => {
  it('loads config and both channel profiles with the right signature', () => {
    const cfg = loadConfig();
    expect(cfg.review.require_approval).toBe(true);
    expect(cfg.costs.allow_paid_apis).toBe(false);
    expect(loadProfile(cfg, 'pain').signature).toEqual({ name: 'Dr Yasir Alkhazraji', subline: 'Pain Clinic – Iraq / Baghdad' });
    expect(loadProfile(cfg, 'anaesthesia').signature).toEqual({ name: 'Dr Yasir Alkhazraji', subline: 'Anesthetist – Iraq / Baghdad' });
  });

  it('discovers drop-in methods from methods/<id>/', () => {
    const m = discoverMethods();
    expect(m.get('cinematic-atlas')?.name.ar).toBe('الأطلس السينمائي');
  });

  it('a new method folder is picked up without core changes', () => {
    const tmp = fs.mkdtempSync(r('out', '.methods-'));
    fs.cpSync(r('methods', 'cinematic-atlas'), `${tmp}/cinematic-atlas`, { recursive: true });
    fs.mkdirSync(`${tmp}/demo-method`);
    fs.writeFileSync(`${tmp}/demo-method/index.tsx`, 'export default {}');
    fs.writeFileSync(`${tmp}/demo-method/method.yaml`, fs.readFileSync(r('methods/cinematic-atlas/method.yaml'), 'utf8').replace('id: cinematic-atlas', 'id: demo-method'));
    try { expect([...discoverMethods(tmp).keys()]).toEqual(['cinematic-atlas', 'demo-method']); }
    finally { fs.rmSync(tmp, { recursive: true }); }
  });

  it('validates the sample clip end to end (method, shots, ledger)', () => {
    expect(validateClip('pain-0001-gabapentinoids').ledger.ok).toBe(true);
  });

  it('uses Baghdad time for the output date', () => {
    expect(todayIn('Asia/Baghdad', new Date('2026-12-10T22:30:00Z'))).toBe('2026-12-11');
  });
});

describe('package text', () => {
  const clip = loadClip('pain-0001-gabapentinoids');
  const profile = loadProfile(loadConfig(), 'pain');
  it('description carries full references, disclaimer, AI-voice note and signature', () => {
    const d = descriptionTxt(clip, profile, { syntheticVoice: true });
    for (const s of clip.sources) expect(d).toContain(s.doi!);
    expect(d).toContain('Educational content for healthcare professionals; not individual medical advice.');
    expect(d).toContain('AI-generated (synthetic) voice');
    expect(d).toContain('Pain Clinic – Iraq / Baghdad');
  });
  it('references list DOI and PMID for every source', () => {
    const refs = referencesTxt(clip);
    expect(refs.split('\n').filter(Boolean)).toHaveLength(3);
    expect(fullCitation(clip.sources[0])).toContain('PMID: 40252663');
  });
});
