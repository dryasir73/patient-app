import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import type { ZodType, ZodTypeDef } from 'zod';
import { r } from './paths.js';
import { ClipSchema, ConfigSchema, ProfileSchema, type Clip, type Config, type Profile } from './schema.js';

export function readYaml<T>(file: string, schema: ZodType<T, ZodTypeDef, unknown>): T {
  const raw = YAML.parse(fs.readFileSync(file, 'utf8'));
  const res = schema.safeParse(raw);
  if (!res.success) {
    const issues = res.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid ${path.basename(file)} (${file}):\n${issues}`);
  }
  return res.data;
}

export const loadConfig = (file = r('config.yaml')): Config => readYaml(file, ConfigSchema);

export function loadProfile(config: Config, channel: string): Profile {
  const ch = config.channels[channel];
  if (!ch) throw new Error(`Unknown channel "${channel}" (config.yaml has: ${Object.keys(config.channels).join(', ')})`);
  return readYaml(r(ch.profile), ProfileSchema);
}

/** Accepts a clip folder, a clip.yaml path, or a clip id under clips/. */
export function resolveClipPath(arg: string): string {
  const candidates = [arg, path.join(arg, 'clip.yaml'), r('clips', arg, 'clip.yaml')];
  const hit = candidates.find((c) => fs.existsSync(c) && fs.statSync(c).isFile());
  if (!hit) throw new Error(`Clip not found: ${arg}`);
  return path.resolve(hit);
}

export const loadClip = (arg: string): Clip => readYaml(resolveClipPath(arg), ClipSchema);
