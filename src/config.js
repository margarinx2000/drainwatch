// DrainWatch configuration.
//
// The CoinGecko API key is read ONLY from the process environment (or a
// local .env file next to the project root, which is git-ignored). It is
// never written to disk anywhere else, never logged, and never embedded in
// snapshot data.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Minimal .env loader (no dependencies). Real environment variables win. */
export function loadDotEnv(path = resolve(PROJECT_ROOT, '.env')) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

function num(envValue, fallback) {
  const n = Number(envValue);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function loadConfig(env = process.env) {
  const plan = (env.COINGECKO_API_PLAN || 'pro').toLowerCase();
  if (plan !== 'pro' && plan !== 'demo') {
    throw new Error(`COINGECKO_API_PLAN must be "pro" or "demo", got "${plan}"`);
  }
  return {
    // --- CoinGecko API ---
    apiKey: env.COINGECKO_API_KEY || '',
    apiPlan: plan,
    baseUrl:
      env.COINGECKO_BASE_URL ||
      (plan === 'demo' ? 'https://api.coingecko.com/api/v3' : 'https://pro-api.coingecko.com/api/v3'),
    apiKeyHeader: plan === 'demo' ? 'x-cg-demo-api-key' : 'x-cg-pro-api-key',
    network: 'solana',

    // --- Universe selection (megafilter) ---
    maxPools: num(env.DRAINWATCH_MAX_POOLS, 150),
    minReserveUsd: num(env.DRAINWATCH_MIN_RESERVE_USD, 25_000),
    minH24VolumeUsd: num(env.DRAINWATCH_MIN_H24_VOLUME_USD, 5_000),
    minPoolAgeHours: num(env.DRAINWATCH_MIN_POOL_AGE_HOURS, 24),
    universeRefreshMs: 6 * 60 * 60 * 1000, // re-run megafilter at most every 6h
    megafilterMaxPages: 25, // hard stop while paginating

    // --- Snapshots ---
    multiPoolsBatchSize: 30, // documented max addresses per multi-pools call
    dataDir: resolve(PROJECT_ROOT, env.DRAINWATCH_DATA_DIR || './data'),

    // --- Metrics & alerts ---
    windows: [
      { id: '30m', seconds: 30 * 60 },
      { id: '1h', seconds: 60 * 60 },
      { id: '6h', seconds: 6 * 60 * 60 },
    ],
    alertRules: [
      { window: '1h', thresholdPct: -25, severity: 'critical' },
      { window: '30m', thresholdPct: -15, severity: 'warning' },
      { window: '6h', thresholdPct: -40, severity: 'critical' },
    ],
    alertCooldownMs: 6 * 60 * 60 * 1000,
    // A pool still inside its cooldown re-alerts only if the drain deepens
    // by at least this many additional percentage points past the last alert.
    alertDeepenPct: 10,
    exitSellSizesUsd: [100, 1000],
  };
}
