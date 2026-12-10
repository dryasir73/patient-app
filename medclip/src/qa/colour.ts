export interface HueBan { name: string; hueMin: number; hueMax: number; minSaturation: number; minValue: number }

export function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const R = r / 255, G = g / 255, B = b / 255;
  const max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min;
  let h = 0;
  if (d) {
    if (max === R) h = ((G - B) / d) % 6;
    else if (max === G) h = (B - R) / d + 2;
    else h = (R - G) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, max ? d / max : 0, max];
}

export const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export function isBanned([r, g, b]: [number, number, number], bans: HueBan[]): boolean {
  const [h, s, v] = rgbToHsv(r, g, b);
  return bans.some((x) => h >= x.hueMin && h <= x.hueMax && s >= x.minSaturation && v >= x.minValue);
}

/** Fraction of pixels in an RGB24 buffer that fall in a banned hue range. */
export function bannedFraction(rgb: Buffer, bans: HueBan[]): number {
  let hit = 0;
  const n = rgb.length / 3;
  for (let i = 0; i < rgb.length; i += 3) if (isBanned([rgb[i], rgb[i + 1], rgb[i + 2]], bans)) hit++;
  return n ? hit / n : 0;
}
