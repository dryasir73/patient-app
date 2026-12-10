import fs from 'node:fs';
import path from 'node:path';

/** Pixel width of a PNG, read from its IHDR chunk. Null when the file is not a readable PNG. */
export function pngWidth(file: string): number | null {
  let fd: number | undefined;
  try {
    fd = fs.openSync(file, 'r');
    const b = Buffer.alloc(24);
    fs.readSync(fd, b, 0, 24, 0);
    return b.toString('ascii', 1, 4) === 'PNG' ? b.readUInt32BE(16) : null;
  } catch {
    return null;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

const globToRegExp = (g: string) =>
  new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');

/**
 * Resolve a brand-file setting from a profile (an exact path or a `*` pattern such as
 * `assets/brand/logo_pain_*.png`) to one file. When several sizes match, the widest PNG wins so
 * the logo is only ever scaled down. Returns null when nothing matches (no placeholder is drawn).
 * Logo files are used exactly as supplied: never recoloured, redrawn or masked.
 */
export function resolveBrandFile(pattern: string | undefined, root: string): string | null {
  if (!pattern) return null;
  const full = path.resolve(root, pattern);
  const dir = path.dirname(full);
  const base = path.basename(full);
  if (!fs.existsSync(dir)) return null;
  if (!/[*?]/.test(base)) return fs.existsSync(full) ? full : null;
  const re = globToRegExp(base);
  const hits = fs.readdirSync(dir).filter((f) => re.test(f)).map((f) => path.join(dir, f));
  if (hits.length === 0) return null;
  const key = (f: string) => [pngWidth(f) ?? 0, fs.statSync(f).size];
  return hits.sort((a, b) => key(b)[0] - key(a)[0] || key(b)[1] - key(a)[1])[0];
}

export { MARK_MAX_PX, pickLogo } from '../remotion/logo-pick.js';
