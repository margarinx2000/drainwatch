import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makePool, makeTempStore, saveRoundAt } from './helpers.mjs';

const T0 = Date.parse('2026-12-10T00:00:00Z');

test('saveRound writes the round file and the rolling index', () => {
  const { store } = makeTempStore();
  const round = saveRoundAt(store, T0, [makePool()]);
  const index = store.loadIndex();
  assert.equal(index.rounds.length, 1);
  assert.equal(index.rounds[0].poolCount, 1);
  const loaded = store.loadRound(round.roundId);
  assert.equal(loaded.pools[0].address, 'pool-1');
});

test('getPoolHistory returns the series oldest-first and skips other pools', () => {
  const { store } = makeTempStore();
  saveRoundAt(store, T0, [makePool({ reserveUsd: 100000 }), makePool({ address: 'other' })]);
  saveRoundAt(store, T0 + 600000, [makePool({ reserveUsd: 90000 })]);
  const history = store.getPoolHistory('pool-1', { sinceMs: 0 });
  assert.equal(history.length, 2);
  assert.equal(history[0].reserveUsd, 100000);
  assert.equal(history[1].reserveUsd, 90000);
  assert.ok(history[0].ts < history[1].ts);
});

test('universe and alerts round-trip through the store', () => {
  const { store } = makeTempStore();
  assert.equal(store.loadUniverse(), null);
  store.saveUniverse({ refreshedAt: new Date(T0).toISOString(), pools: [{ address: 'a' }] });
  assert.equal(store.loadUniverse().pools[0].address, 'a');
  assert.deepEqual(store.loadAlerts(), []);
  store.appendAlert({ poolAddress: 'a', triggeredAt: new Date(T0).toISOString() });
  assert.equal(store.loadAlerts().length, 1);
});
