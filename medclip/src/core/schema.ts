import { z } from 'zod';

export const ConfigSchema = z.object({
  timezone: z.string(),
  output_dir: z.string(),
  channels: z.record(z.object({ enabled: z.boolean(), profile: z.string(), clips_per_day: z.number().int().min(0) })),
  voice: z.object({
    mode: z.enum(['own', 'cloned', 'ai_male', 'ai_female']),
    engine: z.enum(['auto', 'kokoro', 'espeak']),
    kokoro_voices: z.record(z.string()),
    loudness_lufs: z.number(),
    true_peak_db: z.number(),
    gap_between_beats_s: z.number().min(0),
  }),
  captions: z.object({
    default_language: z.enum(['none', 'en', 'ar']),
    burn_in: z.boolean(),
    sidecar: z.array(z.enum(['srt', 'vtt'])),
    max_words_per_line: z.number().int().min(1),
  }),
  methods_enabled: z.array(z.string()),
  clip: z.object({ max_seconds: z.number(), min_seconds: z.number() }),
  formats: z.array(z.enum(['vertical', 'horizontal'])),
  render: z.object({ fps: z.number().int(), codec: z.literal('h264'), crf: z.number(), browser_executable: z.string().default('') }),
  review: z.object({ require_approval: z.boolean() }),
  costs: z.object({ allow_paid_apis: z.boolean(), daily_budget_usd: z.number().min(0) }),
});
export type Config = z.infer<typeof ConfigSchema>;

export const ProfileSchema = z.object({
  id: z.string(),
  display_name: z.string(),
  audience: z.string(),
  language: z.string(),
  signature: z.object({ name: z.string().min(1), subline: z.string().min(1) }),
  logo: z.string(),                    // exact path or `*` pattern; widest matching PNG is used
  logo_mark: z.string().optional(),    // small-size / watermark mark; same resolution rules
  topic_bank: z.string(),
  methods_enabled: z.array(z.string()),
  voice: z.object({ mode: z.enum(['own', 'cloned', 'ai_male', 'ai_female']) }),
  hashtags: z.array(z.string()),
  cta: z.string(),
  safety_pack: z.string(),
  disclaimer: z.string().min(10),
});
export type Profile = z.infer<typeof ProfileSchema>;

export const MethodSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.object({ en: z.string(), ar: z.string() }),
  description: z.string(),
  best_for: z.array(z.string()),
  content_types: z.record(z.number().min(0).max(10)),
  required_inputs: z.array(z.string()),
  duration_s: z.object({ min: z.number(), max: z.number() }),
  voice_style: z.string(),
  formats: z.array(z.enum(['vertical', 'horizontal'])),
  shots: z.array(z.string()),
});
export type Method = z.infer<typeof MethodSchema>;

export const SourceSchema = z.object({
  id: z.string(),
  kind: z.string(),
  pmid: z.string().optional(),
  doi: z.string().optional(),
  url: z.string().optional(),
  authors: z.string(),
  title: z.string(),
  journal: z.string(),
  year: z.number().int(),
  citation: z.string().optional(),
  access: z.enum(['abstract', 'full-text', 'guideline-summary']),
  excerpt: z.string().min(20),
}).refine((s) => s.pmid || s.doi || s.url, { message: 'source needs a PMID, DOI or guideline URL' });
export type Source = z.infer<typeof SourceSchema>;

export const ClaimSchema = z.object({
  id: z.string(),
  kind: z.enum(['mechanism', 'number', 'dose', 'recommendation', 'anatomy', 'test-accuracy', 'other']),
  text: z.string().min(5),
  source: z.string(),
  quote: z.string().min(10),
});
export type Claim = z.infer<typeof ClaimSchema>;

export const ShotSchema = z.object({ type: z.string() }).passthrough();
export type Shot = z.infer<typeof ShotSchema>;

export const BeatSchema = z.object({
  id: z.string(),
  role: z.enum(['hook', 'core', 'takehome', 'cta']),
  voice: z.string().min(1),
  claims: z.array(z.string()),
  shot: ShotSchema,
  keywords: z.array(z.string()).default([]),
});
export type Beat = z.infer<typeof BeatSchema>;

export const ClipSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  channel: z.string(),
  method: z.string(),
  status: z.enum(['draft', 'fact-checked', 'approved', 'rejected']),
  topic: z.object({
    id: z.string(),
    title: z.string(),
    learning_objective: z.string(),
    syllabus_refs: z.array(z.string()),
    series: z.string().optional(),
    level: z.enum(['core', 'advanced']),
    /** How the procedure is guided; ultrasound/fluoroscopy triggers the Needle Navigator routing rule. */
    guidance: z.array(z.enum(['ultrasound', 'fluoroscopy', 'landmark', 'none'])).default([]),
  }),
  /** Reason for deliberately not using the method the routing rule requires. */
  routing_override: z.string().min(10).optional(),
  title: z.string().max(100),
  end_card_refs: z.string(),
  evidence_snapshot_date: z.string(),
  sources: z.array(SourceSchema).min(1),
  claims: z.array(ClaimSchema),
  beats: z.array(BeatSchema).min(3),
});
export type Clip = z.infer<typeof ClipSchema>;
