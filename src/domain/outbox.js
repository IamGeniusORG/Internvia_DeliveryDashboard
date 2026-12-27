import { db as defaultDb } from '@/db/fleetDb';

/**
 * Offline-First Weak-Signal Outbox & FIFO Replay Engine (Dexie.js).
 * Every queued rider action gets a unique opId + clientTimestamp and replays
 * strictly in FIFO order when back online, marking stale/reassigned ops as
 * 'conflict' without blocking subsequent valid queued actions.
 */

export const enqueueOutboxOp = async (
  { orderId = null, action, payload = {}, clientTimestamp = new Date().toISOString() },
  targetDb = defaultDb
) => {
  const opId = `op-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const entry = {
    opId,
    orderId,
    action,
    payload,
    clientTimestamp,
    status: 'queued',
    errorReason: null,
  };
  const id = await targetDb.outbox.add(entry);
  return { ...entry, id };
};

export const simulateOutboxConflict = async (opId, reason, targetDb = defaultDb) => {
  const rows = await targetDb.outbox.where('opId').equals(opId).toArray();
  if (rows.length === 0) return null;
  const row = rows[0];
  await targetDb.outbox.update(row.id, {
    payload: {
      ...row.payload,
      simulatedConflict: true,
      conflictReason:
        reason || `Order ${row.orderId || ''} was reassigned by Dispatch while offline.`.trim(),
    },
  });
  return row.id;
};

/**
 * Replays queued outbox operations strictly FIFO.
 * `executor(op)` should return `{ ok: true }` or `{ ok: false, reason: string }`.
 */
export const replayOutboxQueue = async (executor, targetDb = defaultDb) => {
  const queued = await targetDb.outbox
    .where('status')
    .equals('queued')
    .sortBy('id');

  let syncedCount = 0;
  let conflictCount = 0;
  const results = [];

  for (const op of queued) {
    if (op.payload?.simulatedConflict) {
      const reason =
        op.payload.conflictReason ||
        'External dispatch conflict detected while offline.';
      await targetDb.outbox.update(op.id, {
        status: 'conflict',
        errorReason: reason,
      });
      conflictCount += 1;
      results.push({ opId: op.opId, orderId: op.orderId, status: 'conflict', reason });
      continue;
    }

    try {
      const res = executor ? await executor(op) : { ok: true };
      if (res?.ok !== false) {
        await targetDb.outbox.update(op.id, {
          status: 'synced',
          errorReason: null,
        });
        syncedCount += 1;
        results.push({ opId: op.opId, orderId: op.orderId, status: 'synced' });
      } else {
        const reason = res.reason || 'State changed while offline.';
        await targetDb.outbox.update(op.id, {
          status: 'conflict',
          errorReason: reason,
        });
        conflictCount += 1;
        results.push({ opId: op.opId, orderId: op.orderId, status: 'conflict', reason });
      }
    } catch (err) {
      const reason = err?.message || 'Replay failed.';
      await targetDb.outbox.update(op.id, {
        status: 'conflict',
        errorReason: reason,
      });
      conflictCount += 1;
      results.push({ opId: op.opId, orderId: op.orderId, status: 'conflict', reason });
    }
  }

  return { syncedCount, conflictCount, results };
};

export const clearResolvedOutboxOps = async (targetDb = defaultDb) => {
  const resolved = await targetDb.outbox
    .filter((row) => row.status === 'synced' || row.status === 'conflict')
    .primaryKeys();
  if (resolved.length > 0) {
    await targetDb.outbox.bulkDelete(resolved);
  }
  return resolved.length;
};
