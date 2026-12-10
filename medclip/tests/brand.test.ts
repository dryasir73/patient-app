import { describe, expect, it } from 'vitest';
import brand from '../assets/brand/brand.json';
import { bannedFraction, hexToRgb, isBanned } from '../src/qa/colour';
import { boxInside, LAYOUT, safeZone } from '../src/remotion/layout';

describe('brand', () => {
  it('palette contains no turquoise/teal', () => {
    for (const [k, hex] of Object.entries(brand.colors)) expect(isBanned(hexToRgb(hex), brand.bannedHues), k).toBe(false);
  });
  it('detects teal pixels', () => {
    expect(isBanned(hexToRgb('#1ABC9C'), brand.bannedHues)).toBe(true);  // turquoise
    expect(isBanned(hexToRgb('#008080'), brand.bannedHues)).toBe(true);  // teal
    const buf = Buffer.from([0x1a, 0xbc, 0x9c, 0x4d, 0x8d, 0xff, 0x7c, 0x5c, 0xff, 0xff, 0x8a, 0x2b]);
    expect(bannedFraction(buf, brand.bannedHues)).toBeCloseTo(0.25);
  });
  it('every vertical text region sits inside the platform safe zone', () => {
    const zone = safeZone('vertical');
    for (const [k, box] of Object.entries(LAYOUT.vertical.regions)) expect(boxInside(box, zone), k).toBe(true);
  });
});
