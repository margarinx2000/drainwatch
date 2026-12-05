import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeDrainMetrics, baselineAt } from '../src/metrics.js';
import { makePool, makeTempStore, saveRoundAt, makeConfig } from './helpers.mjs';

const T0 = Date.parse('2026-12-10T00:00:00Z');
const config = makeConfig();

function history(store, address = 'pool-1') {
  return store.getPoolHistory(address, { sinceMs: 0 });
}

test('drain velocity over 1h uses the snapshot at or before now-1h', () => {
  const { store } = makeTempStore();
  saveRoundAt(store, T0, [makePool({ reserveUsd: 200000 })]);
  saveRoundAt(store, T0 + 30 * 60000, [makePool({ reserveUsd: 180000 })]);
  saveRoundAt(store, T0 + 61 * 60000, [makePool({ reserveUsd: 138000 })]);
  const metrics = computeDrainMetrics(history(store), config.windows, T0 + 61 * 60000);
  // Baseline for the 1h window is the T0 snapshot (latest at or before T0+1m).
  assert.equal(metrics.windows['1h'].baselineReserveUsd, 200000);
  assert.ok(Math.abs(metrics.windows['1h'].drainPct - -31) < 1e-9);
  // 30m window baseline is the T0+30m snapshot.
  assert.ok(Math.abs(metrics.windows['30m'].drainPct - ((138000 - 180000) / 180000) * 100) < 1e-9);
  // 6h window has no baseline that old: unavailable, not guessed.
  assert.equal(metrics.windows['6h'], null);
});

test('one-sidedness is positive when the quote side leaves faster', () => {
  const { store } = makeTempStore();
  // Round 1: reserve 200k @ base 2.0 / quote 150 -> base 50,000, quote 666.67
  saveRoundAt(store, T0, [makePool({ reserveUsd: 200000, basePriceUsd: 2, quotePriceUsd: 150 })]);
  // Round 2: reserve 138k @ base 1.6 -> base 43,125 (-13.75%), quote 460 (-31%)
  saveRoundAt(store, T0 + 61 * 60000, [makePool({ reserveUsd: 138000, basePriceUsd: 1.6, quotePriceUsd: 150 })]);
  const metrics = computeDrainMetrics(history(store), config.windows, T0 + 61 * 60000);
  const w = metrics.windows['1h'];
  assert.ok(Math.abs(w.baseChangePct - -13.75) < 1e-9);
  assert.ok(Math.abs(w.quoteChangePct - -31) < 1e-9);
  assert.ok(Math.abs(w.oneSidednessPct - 17.25) < 1e-9);
});

test('baselineAt picks the latest point not after the target', () => {
  const points = [
    { ts: 1000, v: 'a' },
    { ts: 5000, v: 'b' },
    { ts: 9000, v: 'c' },
  ];
  assert.equal(baselineAt(points, 6000).v, 'b');
  assert.equal(baselineAt(points, 500), null);
  assert.equal(baselineAt(points, 9000).v, 'c');
});

test('a single snapshot yields no window metrics', () => {
  const { store } = makeTempStore();
  saveRoundAt(store, T0, [makePool()]);
  const metrics = computeDrainMetrics(history(store), config.windows, T0);
  assert.equal(metrics.windows['1h'], null);
  assert.equal(metrics.current.reserveUsd, 200000);
});
