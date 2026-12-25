import { describe, expect, it } from 'vitest';
import { isValidDashboardPayload } from '@/utils/storage';
import { createSeedState } from '@/data/mockData';

describe('storage payload validation', () => {
  it('accepts valid versioned seed payload', () => {
    expect(isValidDashboardPayload(createSeedState())).toBe(true);
  });

  it('rejects null, wrong schema version, or corrupted order statuses', () => {
    expect(isValidDashboardPayload(null)).toBe(false);
    expect(isValidDashboardPayload({ ...createSeedState(), version: 99 })).toBe(
      false
    );
    expect(
      isValidDashboardPayload({
        ...createSeedState(),
        orders: [{ id: 'X', restaurantName: 'Test', baseFare: 10, status: 'Bad' }],
      })
    ).toBe(false);
  });
});
