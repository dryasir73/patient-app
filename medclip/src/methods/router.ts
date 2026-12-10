import type { Clip } from '../core/schema.js';

/** Method id that owns every image-guided needle procedure. */
export const NEEDLE_NAVIGATOR = 'needle-navigator';

/** Guidance modalities that force the hard routing rule (SPEC §4.1). */
export const IMAGE_GUIDANCE = ['ultrasound', 'fluoroscopy'] as const;

/** The method a topic must use, or null when the topic is free to be routed by score. */
export function requiredMethod(topic: { guidance?: readonly string[] }): string | null {
  return (topic.guidance ?? []).some((g) => (IMAGE_GUIDANCE as readonly string[]).includes(g)) ? NEEDLE_NAVIGATOR : null;
}

/**
 * Hard routing rule: ultrasound- or fluoroscopy-guided procedures go to Needle Navigator by default.
 * Returns an error message when a clip breaks the rule, otherwise null. A clip can opt out only with
 * an explicit `routing_override` reason, which is then recorded in the review package.
 */
export function checkRouting(clip: Pick<Clip, 'method' | 'topic' | 'routing_override'>): string | null {
  const need = requiredMethod(clip.topic);
  if (!need || clip.method === need || clip.routing_override) return null;
  return `Routing rule: topic guidance [${clip.topic.guidance.join(', ')}] must use "${need}" (SPEC §4.1), but the clip uses "${clip.method}". ` +
    'Change the method, or add `routing_override: "<reason>"` to the clip to opt out.';
}
