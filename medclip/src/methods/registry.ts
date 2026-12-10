import fs from 'node:fs';
import path from 'node:path';
import { readYaml } from '../core/load.js';
import { r } from '../core/paths.js';
import { MethodSchema, type Method } from '../core/schema.js';

/**
 * Discovers presentation methods by scanning methods/<id>/method.yaml.
 * A method is valid when it has method.yaml (matching its folder name) and index.tsx.
 * Adding a method = dropping in a folder; no core code changes.
 */
export function discoverMethods(dir = r('methods')): Map<string, Method> {
  const out = new Map<string, Method>();
  for (const name of fs.readdirSync(dir).sort()) {
    const folder = path.join(dir, name);
    const yamlPath = path.join(folder, 'method.yaml');
    if (!fs.statSync(folder).isDirectory() || !fs.existsSync(yamlPath)) continue;
    const m = readYaml(yamlPath, MethodSchema);
    if (m.id !== name) throw new Error(`methods/${name}/method.yaml has id "${m.id}"; it must match the folder name`);
    if (!fs.existsSync(path.join(folder, 'index.tsx'))) throw new Error(`methods/${name} is missing index.tsx`);
    out.set(m.id, m);
  }
  return out;
}
