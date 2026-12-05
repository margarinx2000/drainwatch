import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizePools, deriveSideReserves } from '../src/pooldata.js';

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures');
const megafilter = JSON.parse(readFileSync(join(fixturesDir, 'megafilter-page-1.json'), 'utf8'));

test('normalizePools parses the megafilter fixture shape', () => {
  const pools = normalizePools(megafilter);
  assert.equal(pools.length, 3);
  const drain = pools.find((p) => p.name === 'DRAIN / SOL');
  assert.equal(drain.address, 'pooLDra1n1111111111111111111111111111111111');
  assert.equal(drain.dex, 'raydium');
  assert.equal(drain.reserveUsd, 200000);
  assert.equal(drain.basePriceUsd, 2);
  assert.equal(drain.quotePriceUsd, 150);
  assert.equal(drain.volumeUsd.h24, 40000);
  assert.equal(drain.baseToken.symbol, 'DRAIN');
  assert.equal(drain.quoteToken.symbol, 'SOL');
  assert.equal(drain.createdAt, '2026-11-20T08:30:00Z');
});

test('deriveSideReserves splits value evenly under the CP assumption', () => {
  const sides = deriveSideReserves({ reserveUsd: 200000, basePriceUsd: 2, quotePriceUsd: 150 });
  assert.equal(sides.baseReserveAmount, 50000);
  assert.ok(Math.abs(sides.quoteReserveAmount - 100000 / 150) < 1e-9);
  assert.equal(sides.baseReserveUsd, 100000);
});

test('deriveSideReserves returns nulls for missing or non-positive inputs', () => {
  for (const bad of [
    { reserveUsd: null, basePriceUsd: 2, quotePriceUsd: 150 },
    { reserveUsd: 100, basePriceUsd: 0, quotePriceUsd: 150 },
    { reserveUsd: 100, basePriceUsd: 2, quotePriceUsd: null },
    { reserveUsd: 0, basePriceUsd: 2, quotePriceUsd: 150 },
  ]) {
    const sides = deriveSideReserves(bad);
    assert.equal(sides.baseReserveAmount, null);
    assert.equal(sides.quoteReserveAmount, null);
  }
});
