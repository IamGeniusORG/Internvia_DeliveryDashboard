import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { createFleetDb, seedFleetDbIfEmpty } from '@/db/fleetDb';
import {
  clearResolvedOutboxOps,
  enqueueOutboxOp,
  replayOutboxQueue,
  simulateOutboxConflict,
} from '@/domain/outbox';

describe('Dexie offline outbox & FIFO replay', () => {
  let testDb;

  beforeEach(async () => {
    testDb = createFleetDb(`TestOutbox_${Math.random().toString(36).slice(2, 9)}`);
    await seedFleetDbIfEmpty(testDb);
  });

  it('enqueues operations with unique opIds and replays strictly in FIFO order', async () => {
    const op1 = await enqueueOutboxOp(
      { orderId: 'ORD-101', action: 'assigned', payload: { toStatus: 'assigned' } },
      testDb
    );
    const op2 = await enqueueOutboxOp(
      { orderId: 'ORD-101', action: 'picked_up', payload: { toStatus: 'picked_up' } },
      testDb
    );
    const op3 = await enqueueOutboxOp(
      { orderId: 'ORD-102', action: 'delivered', payload: { toStatus: 'delivered' } },
      testDb
    );

    expect(op1.opId).not.toBe(op2.opId);
    expect(op1.status).toBe('queued');

    const executedOrder = [];
    const summary = await replayOutboxQueue(async (op) => {
      executedOrder.push(op.opId);
      return { ok: true };
    }, testDb);

    expect(executedOrder).toEqual([op1.opId, op2.opId, op3.opId]);
    expect(summary.syncedCount).toBe(3);
    expect(summary.conflictCount).toBe(0);

    const remainingQueued = await testDb.outbox.where('status').equals('queued').count();
    expect(remainingQueued).toBe(0);
  });

  it('isolates simulated conflicts without blocking subsequent valid queued ops', async () => {
    const first = await enqueueOutboxOp(
      { orderId: 'ORD-201', action: 'picked_up', payload: {} },
      testDb
    );
    const conflicted = await enqueueOutboxOp(
      { orderId: 'ORD-202', action: 'assigned', payload: {} },
      testDb
    );
    const last = await enqueueOutboxOp(
      { orderId: 'ORD-203', action: 'delivered', payload: {} },
      testDb
    );

    await simulateOutboxConflict(
      conflicted.opId,
      'Order ORD-202 reassigned while rider was offline.',
      testDb
    );

    const executed = [];
    const summary = await replayOutboxQueue(async (op) => {
      executed.push(op.orderId);
      return { ok: true };
    }, testDb);

    expect(executed).toEqual(['ORD-201', 'ORD-203']);
    expect(summary.syncedCount).toBe(2);
    expect(summary.conflictCount).toBe(1);

    const conflictRow = await testDb.outbox.get(conflicted.id);
    expect(conflictRow.status).toBe('conflict');
    expect(conflictRow.errorReason).toBe('Order ORD-202 reassigned while rider was offline.');

    const deletedCount = await clearResolvedOutboxOps(testDb);
    expect(deletedCount).toBe(3);
    expect(await testDb.outbox.count()).toBe(0);

    // Ensure first & last were indeed cleaned up as resolved
    expect(await testDb.outbox.get(first.id)).toBeUndefined();
    expect(await testDb.outbox.get(last.id)).toBeUndefined();
  });

  it('marks executor rejections and thrown errors as conflicts without aborting queue', async () => {
    await enqueueOutboxOp({ orderId: 'ORD-REJECT', action: 'assigned' }, testDb);
    await enqueueOutboxOp({ orderId: 'ORD-THROW', action: 'picked_up' }, testDb);
    await enqueueOutboxOp({ orderId: 'ORD-OK', action: 'delivered' }, testDb);

    const summary = await replayOutboxQueue(async (op) => {
      if (op.orderId === 'ORD-REJECT') return { ok: false, reason: 'Already cancelled' };
      if (op.orderId === 'ORD-THROW') throw new Error('Network blip');
      return { ok: true };
    }, testDb);

    expect(summary.syncedCount).toBe(1);
    expect(summary.conflictCount).toBe(2);
    expect(summary.results.map((r) => [r.orderId, r.status])).toEqual([
      ['ORD-REJECT', 'conflict'],
      ['ORD-THROW', 'conflict'],
      ['ORD-OK', 'synced'],
    ]);
  });

  it('keeps queued ops intact when clearing resolved entries', async () => {
    const resolved = await enqueueOutboxOp({ orderId: 'ORD-DONE', action: 'delivered' }, testDb);
    await testDb.outbox.update(resolved.id, { status: 'synced' });
    const pending = await enqueueOutboxOp({ orderId: 'ORD-WAIT', action: 'assigned' }, testDb);

    const removed = await clearResolvedOutboxOps(testDb);
    expect(removed).toBe(1);
    expect((await testDb.outbox.get(pending.id))?.status).toBe('queued');
  });
});
