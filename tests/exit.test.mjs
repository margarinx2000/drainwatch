import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulateSell, exitConsequence } from '../src/exit.js';
import { makePool } from './helpers.mjs';

test('constant-product sell math on a balanced 1000/1000 pool at price 1', () => {
  const pool = makePool({
    reserveUsd: 2000,
    basePriceUsd: 1,
    quotePriceUsd: 1,
    baseReserveAmount: 1000,
    quoteReserveAmount: 1000,
  });
  const result = simulateSell(pool, 100);
  // dx = 100 tokens; dy = 1000 * 100 / 1100 = 90.909...
  assert.ok(Math.abs(result.quoteTokensOut - 1000 * (100 / 1100)) < 1e-9);
  assert.ok(Math.abs(result.usdOut - 90.9090909) < 1e-6);
  assert.ok(Math.abs(result.shortfallPct - 9.090909) < 1e-4);
});

test('a drained pool returns less for the same sell than it did before', () => {
  const before = makePool({ reserveUsd: 200000, basePriceUsd: 2, quotePriceUsd: 150 });
  const after = makePool({ reserveUsd: 138000, basePriceUsd: 1.6, quotePriceUsd: 150 });
  const [row] = exitConsequence(before, after, [1000]);
  assert.equal(row.sellUsd, 1000);
  assert.ok(row.now.usdOut < row.then.usdOut);
  assert.ok(row.deltaUsd < 0);
  assert.ok(row.deltaPct < 0);
});

test('simulateSell returns null when side reserves are unavailable', () => {
  const pool = makePool({ baseReserveAmount: null, quoteReserveAmount: null });
  assert.equal(simulateSell(pool, 100), null);
  const [row] = exitConsequence(null, pool, [100]);
  assert.equal(row.then, null);
  assert.equal(row.now, null);
  assert.equal(row.deltaUsd, null);
});
