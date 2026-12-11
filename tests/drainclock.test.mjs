import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drainClock, fmtClock, simulateSellUsd } from '../site/assets/lib.js';

const pool = { baseReserveAmount: 100000, quoteReserveAmount: 100000, basePriceUsd: 1, quotePriceUsd: 1 };
const draining = { windows: { '30m': { drainPerHourPct: -50 }, '1h': { drainPerHourPct: -20 } } };
const stable = { windows: { '30m': { drainPerHourPct: 2 }, '1h': null } };

test('drain clock: draining pool gets a finite exit window', () => {
  const c = drainClock(pool, draining, 1000);
  assert.ok(c.minutesLeft > 0 && c.minutesLeft < 60 * 24);
  assert.equal(c.ratePerHourPct, -50);
  assert.match(fmtClock(c), /to exit/);
});
test('drain clock: bigger position closes sooner', () => {
  assert.ok(drainClock(pool, draining, 10000).minutesLeft < drainClock(pool, draining, 100).minutesLeft);
});
test('drain clock: stable pool has no clock, tiny pool already costly', () => {
  assert.equal(drainClock(pool, stable, 1000).state, 'stable');
  const tiny = { baseReserveAmount: 5000, quoteReserveAmount: 5000, basePriceUsd: 1, quotePriceUsd: 1 };
  assert.equal(drainClock(tiny, draining, 1000).state, 'trapped');
});
test('simulateSellUsd matches constant product', () => {
  const s = simulateSellUsd(pool, 1000, 1);
  assert.ok(Math.abs(s.usdOut - 100000 * 1000 / 101000) < 0.01);
});
