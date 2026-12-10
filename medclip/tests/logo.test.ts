import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { MARK_MAX_PX, pickLogo, pngWidth, resolveBrandFile } from '../src/brand/logo';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'medclip-logo-'));
afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

/** Minimal PNG signature + IHDR carrying a width; enough for header parsing. */
function fakePng(name: string, width: number): string {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8); b.write('IHDR', 12, 'ascii'); b.writeUInt32BE(width, 16); b.writeUInt32BE(width, 20);
  const f = path.join(dir, name);
  fs.writeFileSync(f, b);
  return f;
}

describe('logo resolution', () => {
  it('reads PNG width from the header', () => {
    expect(pngWidth(fakePng('w.png', 640))).toBe(640);
    fs.writeFileSync(path.join(dir, 'x.txt'), 'hello');
    expect(pngWidth(path.join(dir, 'x.txt'))).toBeNull();
  });
  it('picks the widest match per channel and never mixes channels', () => {
    fakePng('logo_pain_256.png', 256); fakePng('logo_pain_1024.png', 1024); fakePng('logo_ra_512.png', 512); fakePng('logo_mark_128.png', 128);
    expect(path.basename(resolveBrandFile('logo_pain_*.png', dir)!)).toBe('logo_pain_1024.png');
    expect(path.basename(resolveBrandFile('logo_ra_*.png', dir)!)).toBe('logo_ra_512.png');
    expect(path.basename(resolveBrandFile('logo_mark_*.png', dir)!)).toBe('logo_mark_128.png');
  });
  it('returns null (no placeholder) when nothing matches', () => {
    expect(resolveBrandFile('logo_missing_*.png', dir)).toBeNull();
    expect(resolveBrandFile(undefined, dir)).toBeNull();
    expect(resolveBrandFile('nope/logo_*.png', dir)).toBeNull();
  });
  it('uses the small mark only below the size threshold', () => {
    expect(pickLogo(MARK_MAX_PX - 1, 'logo.png', 'mark.png')).toBe('mark.png');
    expect(pickLogo(96, 'logo.png', 'mark.png')).toBe('logo.png');
    expect(pickLogo(96, null, 'mark.png')).toBe('mark.png');
    expect(pickLogo(96, null, null)).toBeNull();
  });
});
