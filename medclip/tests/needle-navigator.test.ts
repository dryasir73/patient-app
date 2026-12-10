import { describe, expect, it } from 'vitest';
import { loadConfig, loadProfile } from '../src/core/load';
import { discoverMethods } from '../src/methods/registry';
import { resolveFormats, validateClip } from '../src/pipeline';
import { boxInside, LAYOUT, safeZone } from '../src/remotion/layout';

describe('needle-navigator method', () => {
  const m = discoverMethods().get('needle-navigator')!;
  it('is discovered as a drop-in plugin supporting both formats', () => {
    expect(m.name.en).toBe('Needle Navigator');
    expect(m.formats).toEqual(['vertical', 'horizontal']);
    expect(m.best_for).toContain('ultrasound-guided block');
    expect(m.shots).toEqual(expect.arrayContaining(['probe-position', 'sono-view', 'needle-path', 'spread']));
  });
  it('is enabled in config and in both channel profiles', () => {
    const cfg = loadConfig();
    expect(cfg.methods_enabled).toContain('needle-navigator');
    for (const ch of ['pain', 'anaesthesia']) expect(loadProfile(cfg, ch).methods_enabled).toContain('needle-navigator');
  });
  it('the PENG test clip passes the claim ledger and the routing rule', () => {
    const { ledger, clip } = validateClip('ra-0001-peng-block');
    expect(clip.method).toBe('needle-navigator');
    expect(clip.topic.guidance).toEqual(['ultrasound']);
    expect(ledger.ok).toBe(true);
  });
  it('resolves formats and rejects unsupported ones', () => {
    const cfg = loadConfig();
    expect(resolveFormats(cfg, m, ['vertical', 'horizontal'])).toEqual(['vertical', 'horizontal']);
    expect(resolveFormats(cfg, m)).toEqual(['vertical']);
    expect(() => resolveFormats(cfg, { id: 'cinematic-atlas', formats: ['vertical'] }, ['horizontal'])).toThrow(/does not support/);
  });
  it('every horizontal text region sits inside the platform safe zone', () => {
    const zone = safeZone('horizontal');
    for (const [k, box] of Object.entries(LAYOUT.horizontal.regions)) expect(boxInside(box, zone), k).toBe(true);
  });
});
