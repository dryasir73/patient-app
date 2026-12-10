import fs from 'node:fs';
import YAML from 'yaml';
import { r } from '../core/paths.js';

export type Lexicon = Record<string, string>;

export const loadLexicon = (file = r('assets', 'lexicon.en.yaml')): Lexicon =>
  fs.existsSync(file) ? (YAML.parse(fs.readFileSync(file, 'utf8')) ?? {}) : {};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Replace written forms with spoken forms. Longest entries first; whole-token matches only. */
export function applyLexicon(text: string, lex: Lexicon): string {
  const keys = Object.keys(lex).sort((a, b) => b.length - a.length);
  if (!keys.length) return text;
  const re = new RegExp(`(?<![\\p{L}\\p{N}-])(${keys.map(esc).join('|')})(?![\\p{L}\\p{N}-]|\\.\\d)`, 'gu');
  return text.replace(re, (m) => lex[m]);
}
