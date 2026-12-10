import { describe, expect, it } from 'vitest';
import { checkRouting, NEEDLE_NAVIGATOR, requiredMethod } from '../src/methods/router';

const topic = (guidance: string[]) => ({ id: 't', title: 't', learning_objective: 'x', syllabus_refs: [], level: 'core' as const, guidance: guidance as never });

describe('hard routing rule (SPEC 4.1)', () => {
  it('forces Needle Navigator for ultrasound- or fluoroscopy-guided topics', () => {
    expect(requiredMethod({ guidance: ['ultrasound'] })).toBe(NEEDLE_NAVIGATOR);
    expect(requiredMethod({ guidance: ['landmark', 'fluoroscopy'] })).toBe(NEEDLE_NAVIGATOR);
  });
  it('leaves landmark-only or unguided topics free', () => {
    expect(requiredMethod({ guidance: ['landmark'] })).toBeNull();
    expect(requiredMethod({ guidance: [] })).toBeNull();
    expect(requiredMethod({})).toBeNull();
  });
  it('rejects another method unless an explicit override reason is given', () => {
    expect(checkRouting({ method: 'cinematic-atlas', topic: topic(['ultrasound']) })).toMatch(/needle-navigator/);
    expect(checkRouting({ method: NEEDLE_NAVIGATOR, topic: topic(['ultrasound']) })).toBeNull();
    expect(checkRouting({ method: 'cinematic-atlas', topic: topic(['ultrasound']), routing_override: 'Mechanism-only explainer, no needle shown' })).toBeNull();
    expect(checkRouting({ method: 'cinematic-atlas', topic: topic([]) })).toBeNull();
  });
});
