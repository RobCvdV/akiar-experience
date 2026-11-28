import { describe, expect, it } from 'vitest';
import { easeBpm, MAX_BPM_PER_SECOND, SECTION_BPM, targetBpm } from './tempo';

describe('tempo', () => {
  it('warms up from the void, and holds a slow pulse the drum and bass doubles', () => {
    expect(SECTION_BPM.void).toBeLessThan(SECTION_BPM.dream);
    for (const stage of ['ignite', 'orbit', 'current', 'undertow', 'nova', 'breakdown']) {
      expect(SECTION_BPM[stage] * 2, stage).toBeGreaterThanOrEqual(170);
      expect(SECTION_BPM[stage] * 2, stage).toBeLessThanOrEqual(176);
    }
  });

  it('keeps the song tempo for an unknown section', () => {
    expect(targetBpm('somewhere', 84)).toBe(84);
    expect(targetBpm(null, 84)).toBe(84);
    expect(targetBpm('orbit', 84)).toBe(SECTION_BPM.orbit);
  });

  it('eases towards the target, no faster than the limit', () => {
    let bpm = 80;
    for (let t = 0; t < 1000; t += 16) {
      const next = easeBpm(bpm, 88, 16);
      expect(next - bpm).toBeLessThanOrEqual((MAX_BPM_PER_SECOND * 16) / 1000 + 1e-9);
      bpm = next;
    }
    expect(bpm).toBeGreaterThan(80);
    for (let t = 0; t < 60000; t += 16) bpm = easeBpm(bpm, 88, 16);
    expect(bpm).toBe(88);
  });

  it('slows down the same way', () => {
    expect(easeBpm(88, 80, 1000)).toBeCloseTo(88 - MAX_BPM_PER_SECOND, 6);
  });
});
