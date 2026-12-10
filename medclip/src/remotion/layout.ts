import zones from '../../assets/brand/platform-safe-zones.json';

export interface Box { x: number; y: number; w: number; h: number }
export type Format = 'vertical' | 'horizontal';

/**
 * Fixed layout regions per format. Every text-bearing region must sit inside the
 * platform safe zone (checked by QA and unit tests).
 */
export const LAYOUT: Record<Format, { width: number; height: number; regions: Record<string, Box> }> = {
  vertical: {
    width: 1080,
    height: 1920,
    regions: {
      signature: { x: 70, y: 176, w: 700, h: 112 },
      heading: { x: 70, y: 320, w: 850, h: 190 },
      stage: { x: 70, y: 520, w: 850, h: 660 },
      captions: { x: 70, y: 1210, w: 850, h: 220 },
    },
  },
  horizontal: {
    width: 1920,
    height: 1080,
    regions: {
      signature: { x: 100, y: 80, w: 700, h: 100 },
      heading: { x: 100, y: 200, w: 760, h: 300 },
      stage: { x: 940, y: 120, w: 880, h: 700 },
      captions: { x: 100, y: 830, w: 1720, h: 120 },
    },
  },
};

export function safeZone(format: Format): Box {
  const z = zones[format];
  return { x: z.left, y: z.top, w: z.width - z.left - z.right, h: z.height - z.top - z.bottom };
}

export function boxInside(inner: Box, outer: Box): boolean {
  return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h;
}
