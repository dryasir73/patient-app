import type { Clip, Profile, Source } from '../core/schema.js';
import type { LedgerReport } from '../factcheck/ledger.js';

/** Full citation (Vancouver-like) with DOI and PMID. */
export function fullCitation(s: Source): string {
  const parts = [`${s.authors}. ${s.title.replace(/\.$/, '')}. ${s.journal}. ${s.citation ?? s.year}.`];
  if (s.doi) parts.push(`doi:${s.doi}`);
  if (s.pmid) parts.push(`PMID: ${s.pmid}`);
  if (s.url) parts.push(s.url);
  const note = s.access === 'abstract' ? ' [claims checked against the abstract]' : '';
  return parts.join(' ') + note;
}

export function referencesTxt(clip: Clip): string {
  return clip.sources.map((s, i) => `[${i + 1}] ${fullCitation(s)}`).join('\n') + '\n';
}

export function descriptionTxt(clip: Clip, profile: Profile, opts: { syntheticVoice: boolean }): string {
  const take = clip.beats.find((b) => b.role === 'takehome')?.voice ?? '';
  const hook = clip.beats.find((b) => b.role === 'hook')?.voice ?? '';
  const lines = [
    clip.title,
    '',
    hook,
    '',
    `Take-home: ${take.replace(/^Golden rule:\s*/i, '')}`,
    '',
    `Learning objective: ${clip.topic.learning_objective.trim()}`,
    '',
    'References:',
    ...clip.sources.map((s, i) => `[${i + 1}] ${fullCitation(s)}`),
    '',
    `Evidence checked: ${clip.evidence_snapshot_date}.`,
    profile.disclaimer.trim(),
  ];
  if (opts.syntheticVoice) lines.push('Narration: AI-generated (synthetic) voice. Every script is reviewed by the physician before publication.');
  lines.push('', `${profile.signature.name} · ${profile.signature.subline}`, '', profile.hashtags.join(' '));
  return lines.join('\n') + '\n';
}

export function scriptMd(clip: Clip, ledger: LedgerReport): string {
  const claims = new Map(clip.claims.map((c) => [c.id, c]));
  const out = [`# ${clip.title}`, '', `Topic: ${clip.topic.title} · Method: ${clip.method} · Channel: ${clip.channel}`, ''];
  for (const b of clip.beats) {
    out.push(`## ${b.id} (${b.role})`, '', `**Voice:** ${b.voice}`, '', `**On screen:** \`${JSON.stringify(b.shot)}\``, '');
    for (const id of b.claims) {
      const c = claims.get(id);
      if (c) out.push(`- ${id} → ${c.source}: “${c.quote}”`);
    }
    out.push('');
  }
  out.push('## Ledger check', '', ledger.ok ? 'PASS' : 'FAIL', '', ...ledger.findings.map((f) => `- ${f.level.toUpperCase()} ${f.where}: ${f.message}`), '');
  return out.join('\n');
}

/** Teleprompter-friendly plain script (for own-voice recording, M4). */
export const teleprompterTxt = (clip: Clip) => clip.beats.map((b) => b.voice).join('\n\n') + '\n';
