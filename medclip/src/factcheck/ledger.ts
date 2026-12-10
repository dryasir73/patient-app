import type { Beat, Clip } from '../core/schema.js';

export interface Finding { level: 'error' | 'warning'; where: string; message: string }
export interface LedgerReport { ok: boolean; findings: Finding[]; checkedClaims: number; checkedBeats: number }

/** Normalise text for verbatim-quote matching: unicode, punctuation variants, whitespace, sup markup. */
export function normalise(s: string): string {
  return s
    .normalize('NFKC')
    .replace(/\^/g, '')                 // PubMed superscript markup: Ca^2+^ -> Ca2+
    .replace(/[·•]/g, '.')              // Lancet decimal point
    .replace(/[‐-―−]/g, '-')            // dashes
    .replace(/[“”«»„]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Text spans that contain digits but are names or notation, not quantities. */
const NOTATION = [
  /α2δ(-\d)?(-ligands?)?/gi,
  /alpha-?\s?2-?\s?delta(-?\s?\d)?/gi,
  /\b95\s?%\s?CI\b/gi,
  /\b(c|l|t|s)\d{1,2}(-(c|l|t|s)?\d{1,2})?\b/gi, // vertebral levels e.g. L4-L5, C6
  /\bCYP\d\w*\b/gi,
  /\bNav?1\.\d\b/gi,
];
const ORDINALS: Record<string, string> = { '1st': 'first', '2nd': 'second', '3rd': 'third' };

/** Extract numeric quantities from text, as numbers (so 11.1 == 11.10). */
export function extractNumbers(text: string): number[] {
  let t = normalise(text);
  for (const re of NOTATION) t = t.replace(re, ' ');
  t = t.replace(/\b(1st|2nd|3rd)\b/g, (m) => ORDINALS[m]);
  const nums = t.match(/\d+(?:\.\d+)?/g) ?? [];
  return nums.map(Number);
}

const isYear = (n: number) => Number.isInteger(n) && n >= 1900 && n <= 2100;
const sameNumber = (a: number, b: number) => Math.abs(a - b) < 1e-9;

function beatText(b: Beat): string {
  const shot = b.shot as Record<string, unknown>;
  const onscreen = ['title', 'subtitle', 'heading', 'value', 'label', 'sublabel']
    .map((k) => (typeof shot[k] === 'string' ? (shot[k] as string) : ''))
    .concat(Array.isArray(shot.list) ? (shot.list as string[]) : [])
    .concat(Array.isArray(shot.lines) ? (shot.lines as string[]) : []);
  const ember = shot.ember as { label?: string } | undefined;
  if (ember?.label) onscreen.push(ember.label);
  return [b.voice, ...onscreen].join(' \n ');
}

/**
 * Automated claim-ledger integrity check (M1). Rules:
 *  1. every claim cites a known source; every quote appears verbatim in that source's stored excerpt;
 *  2. every number in a claim appears in its quote (years may match the source year instead);
 *  3. every hook/core/take-home beat cites at least one claim; all cited claims exist;
 *  4. every number in a beat (voice or on-screen) appears in one of the beat's claims
 *     (or is the year of a cited source); CTA beats are exempt;
 *  5. sources older than 10 years from the snapshot date are flagged "classic" (warning);
 *     unused claims/sources are warnings.
 * This is NOT the independent medical fact-check agent (M3); it guarantees traceability.
 */
export function checkLedger(clip: Clip): LedgerReport {
  const f: Finding[] = [];
  const sources = new Map(clip.sources.map((s) => [s.id, s]));
  const claims = new Map(clip.claims.map((c) => [c.id, c]));
  const snapshotYear = Number(clip.evidence_snapshot_date.slice(0, 4));

  for (const [id, n] of countDupes(clip.sources.map((s) => s.id))) f.push({ level: 'error', where: `source ${id}`, message: `duplicate source id (${n}x)` });
  for (const [id, n] of countDupes(clip.claims.map((c) => c.id))) f.push({ level: 'error', where: `claim ${id}`, message: `duplicate claim id (${n}x)` });

  for (const s of clip.sources) {
    if (snapshotYear - s.year > 10) f.push({ level: 'warning', where: `source ${s.id}`, message: `published ${s.year}: older than 10 years, label as "classic" or replace` });
  }

  for (const c of clip.claims) {
    const src = sources.get(c.source);
    if (!src) { f.push({ level: 'error', where: `claim ${c.id}`, message: `cites unknown source "${c.source}"` }); continue; }
    if (!normalise(src.excerpt).includes(normalise(c.quote))) {
      f.push({ level: 'error', where: `claim ${c.id}`, message: `quote not found verbatim in ${src.id} excerpt` });
    }
    const quoteNums = extractNumbers(c.quote);
    for (const n of extractNumbers(c.text)) {
      if (quoteNums.some((q) => sameNumber(q, n))) continue;
      if (isYear(n) && n === src.year) continue;
      f.push({ level: 'error', where: `claim ${c.id}`, message: `number ${n} in claim text is not in its quote` });
    }
  }

  const used = new Set<string>();
  for (const b of clip.beats) {
    for (const id of b.claims) {
      if (!claims.has(id)) f.push({ level: 'error', where: `beat ${b.id}`, message: `cites unknown claim "${id}"` });
      used.add(id);
    }
    if (b.role === 'cta') continue;
    if (b.claims.length === 0) { f.push({ level: 'error', where: `beat ${b.id}`, message: `${b.role} beat has no supporting claim` }); continue; }
    const linked = b.claims.map((id) => claims.get(id)).filter((c): c is NonNullable<typeof c> => !!c);
    const allowed = linked.flatMap((c) => extractNumbers(c.text));
    const years = linked.map((c) => sources.get(c.source)?.year).filter((y): y is number => !!y);
    for (const n of extractNumbers(beatText(b))) {
      if (allowed.some((a) => sameNumber(a, n))) continue;
      if (isYear(n) && years.includes(n)) continue;
      f.push({ level: 'error', where: `beat ${b.id}`, message: `number ${n} on screen/in voice has no supporting claim` });
    }
  }

  for (const c of clip.claims) if (!used.has(c.id)) f.push({ level: 'warning', where: `claim ${c.id}`, message: 'claim not used by any beat' });
  const usedSources = new Set(clip.claims.filter((c) => used.has(c.id)).map((c) => c.source));
  for (const s of clip.sources) if (!usedSources.has(s.id)) f.push({ level: 'warning', where: `source ${s.id}`, message: 'source not used by any claim on screen' });

  return { ok: !f.some((x) => x.level === 'error'), findings: f, checkedClaims: clip.claims.length, checkedBeats: clip.beats.length };
}

function countDupes(ids: string[]): Array<[string, number]> {
  const m = new Map<string, number>();
  for (const id of ids) m.set(id, (m.get(id) ?? 0) + 1);
  return [...m].filter(([, n]) => n > 1);
}
