#!/usr/bin/env node
// Thin launcher so `npx medclip <cmd>` runs the TypeScript CLI through tsx.
// Uses `node --import tsx` so it works the same on Windows (no .cmd shim needed) and POSIX.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const r = spawnSync(
  process.execPath,
  ['--import', 'tsx', path.join(root, 'src', 'cli.ts'), ...process.argv.slice(2)],
  { stdio: 'inherit', cwd: process.cwd() },
);
if (r.error) { console.error(`medclip: failed to start: ${r.error.message}`); process.exit(1); }
process.exit(r.status ?? 1);
