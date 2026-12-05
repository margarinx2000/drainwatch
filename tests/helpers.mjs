// Shared test helpers: normalized pool records and throwaway stores.

import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SnapshotStore } from '../src/store.js';
import { loadConfig } from '../src/config.js';

export function makePool(overrides = {}) {
  const reserveUsd = overrides.reserveUsd ?? 200_000;
  const basePriceUsd = overrides.basePriceUsd ?? 2;
  const quotePriceUsd = overrides.quotePriceUsd ?? 150;
  const pool = {
    address: 'pool-1',
    name: 'TEST / SOL',
    dex: 'raydium',
    baseToken: { address: 'tok-1', name: 'Test', symbol: 'TEST', imageUrl: null, coingeckoCoinId: null },
    quoteToken: { address: 'So111', name: 'Wrapped SOL', symbol: 'SOL', imageUrl: null, coingeckoCoinId: 'solana' },
    createdAt: '2026-11-01T00:00:00Z',
    reserveUsd,
    basePriceUsd,
    quotePriceUsd,
    fdvUsd: 1_000_000,
    marketCapUsd: null,
    volumeUsd: { m5: 100, m15: 300, m30: 600, h1: 1200, h6: 7000, h24: 30000 },
    priceChangePct: { m5: 0, m15: 0, m30: 0, h1: 0, h6: 0, h24: 0 },
    transactions: null,
    baseReserveAmount: reserveUsd / 2 / basePriceUsd,
    quoteReserveAmount: reserveUsd / 2 / quotePriceUsd,
    ...overrides,
  };
  // Keep derived side amounts consistent when a test overrides reserves or
  // prices without also overriding the amounts explicitly.
  if (!('baseReserveAmount' in overrides)) pool.baseReserveAmount = pool.reserveUsd / 2 / pool.basePriceUsd;
  if (!('quoteReserveAmount' in overrides)) pool.quoteReserveAmount = pool.reserveUsd / 2 / pool.quotePriceUsd;
  return pool;
}

export function makeTempStore() {
  const dir = mkdtempSync(join(tmpdir(), 'drainwatch-test-'));
  return { dir, store: new SnapshotStore(dir) };
}

export function makeConfig(overrides = {}) {
  return { ...loadConfig({}), ...overrides };
}

export function saveRoundAt(store, tsMs, pools) {
  const date = new Date(tsMs);
  const round = {
    roundId: date.toISOString().replace(/[:.]/g, '-'),
    fetchedAt: date.toISOString(),
    source: 'fixture',
    callsUsed: 0,
    pools,
  };
  store.saveRound(round);
  return round;
}
