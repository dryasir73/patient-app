import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Absolute path of the medclip/ project root. */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const r = (...p: string[]) => path.join(ROOT, ...p);
