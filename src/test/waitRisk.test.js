import { describe, expect, it } from 'vitest';
import { computeWaitRisk } from '@/domain/waitRisk';

describe('computeWaitRisk', () => {
  it('classifies low, busy, and jammed kitchens cleanly', () => {
    expect(computeWaitRisk(0, 12, null).level).toBe('low');
    expect(computeWaitRisk(2, 14, null).level).toBe('busy');
    expect(computeWaitRisk(5, 20, null).level).toBe('jammed');
  });

  it('escalates wait risk when stockRisk is high', () => {
    const res = computeWaitRisk(0, 12, { level: 'high', reason: 'Out of Burger Bun' });
    expect(res.level).toBe('jammed');
    expect(res.reason).toBe('Out of Burger Bun');
  });
});
