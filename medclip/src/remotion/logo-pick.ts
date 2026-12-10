/** Browser-safe logo helpers (no Node imports: this file is bundled into the Remotion project). */

/** Below this rendered diameter (px) the small `logo_mark` is used instead of the full channel logo. */
export const MARK_MAX_PX = 64;

/** Which staged logo file to draw at a given diameter. */
export function pickLogo(d: number, logo: string | null, mark: string | null): string | null {
  return d < MARK_MAX_PX ? (mark ?? logo) : (logo ?? mark);
}
