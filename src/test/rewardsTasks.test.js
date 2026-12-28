import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  createFleetDb,
  redeemOneTimeVoucher,
  saveTaskVoucher,
} from '@/db/fleetDb';
import {
  CRAVE_TASKS,
  evaluateTasksProgress,
  formatExpiryCountdown,
  generateOneTimeVoucher,
  validateOneTimeVoucher,
} from '@/domain/rewardsTasks';

describe('crave Rewards & One-Time Voucher Quest System', () => {
  it('generates valid random one-time discount codes within task bounds & TTL', () => {
    const task = CRAVE_TASKS.find((t) => t.id === 'first-bite');
    const now = Date.parse('2026-12-28T10:00:00.000Z');
    const voucher = generateOneTimeVoucher(task, now, () => 0.5);

    expect(voucher.code).toMatch(/^(CRAVE|FLAT)\d+-[2-9A-HJ-NP-Z]{4}$/);
    expect(voucher.appliesTo).toBe('food_subtotal');
    expect(voucher.used).toBe(false);
    expect(voucher.value).toBeGreaterThanOrEqual(task.minVal);
    expect(voucher.value).toBeLessThanOrEqual(task.maxVal);
    expect(formatExpiryCountdown(voucher.expiresAt, now)).toBe('1d 0h left');
  });

  it('tracks live task progress and marks claimable quests accurately', () => {
    const tasks = evaluateTasksProgress(
      { ordersCount: 1, favoritesCount: 3, sharesCount: 0, uniqueRestaurantsCount: 1, reviewsCount: 1 },
      []
    );
    expect(tasks.find((t) => t.id === 'first-bite')?.claimable).toBe(true);
    expect(tasks.find((t) => t.id === 'heart-curator')?.claimable).toBe(true);
    expect(tasks.find((t) => t.id === 'verified-critic')?.claimable).toBe(true);
    expect(tasks.find((t) => t.id === 'social-foodie')?.claimable).toBe(false);
    expect(tasks.find((t) => t.id === 'streak-legend')?.claimable).toBe(false);
  });

  it('rejects expired and already-used one-time codes after Dexie v3 redemption', async () => {
    const testDb = createFleetDb(`TestVouchersV3_${Date.now()}`);
    await testDb.open();

    const task = CRAVE_TASKS.find((t) => t.id === 'social-foodie');
    const now = Date.parse('2026-12-28T10:00:00.000Z');
    const voucher = generateOneTimeVoucher(task, now, () => 0.4);

    // Idempotent save
    const firstSave = await saveTaskVoucher(voucher, testDb);
    const secondSave = await saveTaskVoucher({ ...voucher, code: 'DUP-9999' }, testDb);
    expect(secondSave.code).toBe(firstSave.code);

    // Valid before expiry & use
    const valid = validateOneTimeVoucher(firstSave.code, [firstSave], 400, now + 1000);
    expect(valid.valid).toBe(true);
    expect(valid.discount).toBe(firstSave.value);

    // Expired check
    const expired = validateOneTimeVoucher(
      firstSave.code,
      [firstSave],
      400,
      Date.parse(firstSave.expiresAt) + 1000
    );
    expect(expired.valid).toBe(false);
    expect(expired.error).toMatch(/expired/i);

    // Redeem once in Dexie v3
    const redeemed = await redeemOneTimeVoucher(firstSave.code, 'ORD-9910', testDb);
    expect(redeemed.used).toBe(true);
    expect(redeemed.usedOrderId).toBe('ORD-9910');

    // Second redemption attempt must fail
    const reused = validateOneTimeVoucher(firstSave.code, [redeemed], 400, now + 2000);
    expect(reused.valid).toBe(false);
    expect(reused.error).toMatch(/already been used/i);

    await testDb.delete();
  });
});
