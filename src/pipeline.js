// One full DrainWatch snapshot cycle:
//
//   1. Load the watch universe; if missing or stale (> 6h), re-select it
//      with the megafilter (skipped in fixture dry-runs after first build).
//   2. Fetch a batched snapshot of every watched pool (multi-pools,
//      chunked at the documented 30-address limit).
//   3. Store the round (one JSON file + rolling index).
//   4. For every pool, compute drain metrics from the stored history
//      (including the round just written) and evaluate the alert rules.
//   5. New alerts get their exit consequence attached (sell outcomes at
//      the alert moment vs the rule window's baseline snapshot) and are
//      appended to the alert ledger.
//
// The cycle is pure orchestration: clock, client and store are injected so
// tests and dry-runs can drive it with fixtures and a fixed clock.

import { selectUniverse } from './universe.js';
import { normalizePools } from './pooldata.js';
import { computeDrainMetrics, baselineAt } from './metrics.js';
import { evaluatePoolAlert } from './alerts.js';
import { exitConsequence } from './exit.js';
import { roundIdFromDate } from './store.js';

function chunk(array, size) {
  const out = [];
  for (let i = 0; i < array.length; i += size) out.push(array.slice(i, i + size));
  return out;
}

export async function ensureUniverse({ client, store, config, nowMs, logger = console, forceRefresh = false }) {
  const existing = store.loadUniverse();
  const stale =
    !existing ||
    !Array.isArray(existing.pools) ||
    existing.pools.length === 0 ||
    nowMs - Date.parse(existing.refreshedAt || 0) > config.universeRefreshMs;
  if (!forceRefresh && !stale) return existing;

  const { pools, pagesFetched } = await selectUniverse(client, config, { nowMs, logger });
  const universe = {
    refreshedAt: new Date(nowMs).toISOString(),
    network: config.network,
    filters: {
      minReserveUsd: config.minReserveUsd,
      minH24VolumeUsd: config.minH24VolumeUsd,
      minPoolAgeHours: config.minPoolAgeHours,
    },
    megafilterPages: pagesFetched,
    pools: pools.map((p) => ({
      address: p.address,
      name: p.name,
      dex: p.dex,
      baseToken: p.baseToken,
      quoteToken: p.quoteToken,
      createdAt: p.createdAt,
    })),
  };
  store.saveUniverse(universe);
  return universe;
}

export async function runSnapshotCycle({
  client,
  store,
  config,
  nowMs = Date.now(),
  logger = console,
  source = 'live',
  forceUniverseRefresh = false,
}) {
  const callsBefore = client.callsMade ?? 0;

  const universe = await ensureUniverse({ client, store, config, nowMs, logger, forceRefresh: forceUniverseRefresh });
  const addresses = universe.pools.map((p) => p.address);
  logger.log?.(`[cycle] fetching snapshots for ${addresses.length} pools`);

  const fetched = [];
  for (const batch of chunk(addresses, config.multiPoolsBatchSize)) {
    const payload = await client.multiPools(config.network, batch);
    fetched.push(...normalizePools(payload));
  }
  const byAddress = new Map(fetched.map((p) => [p.address, p]));
  const pools = addresses.map((a) => byAddress.get(a)).filter(Boolean);
  const missing = addresses.length - pools.length;
  if (missing > 0) logger.warn?.(`[cycle] ${missing} universe pool(s) missing from multi-pools response`);

  const fetchedAt = new Date(nowMs);
  const round = {
    roundId: roundIdFromDate(fetchedAt),
    fetchedAt: fetchedAt.toISOString(),
    source,
    callsUsed: (client.callsMade ?? 0) - callsBefore,
    pools,
  };
  store.saveRound(round);
  logger.log?.(`[cycle] stored round ${round.roundId} (${pools.length} pools, ${round.callsUsed} API calls)`);

  // Metrics + alerts. History includes the round just stored.
  const sinceMs = nowMs - 6 * 3600 * 1000 - 3600 * 1000; // 6h window + 1h slack
  const alerts = store.loadAlerts();
  const newAlerts = [];
  for (const pool of pools) {
    const history = store.getPoolHistory(pool.address, { sinceMs });
    const metrics = computeDrainMetrics(history, config.windows, nowMs);
    const alert = evaluatePoolAlert({ pool, metrics, alerts: [...alerts, ...newAlerts], config, nowMs });
    if (!alert) continue;

    // Exit consequence: baseline pool state at the rule window's baseline.
    const windowSeconds = config.windows.find((w) => w.id === alert.rule.window)?.seconds ?? 3600;
    const baselinePoint = baselineAt(history, nowMs - windowSeconds * 1000);
    alert.exitConsequence = exitConsequence(baselinePoint?.pool ?? null, pool, config.exitSellSizesUsd);
    store.appendAlert(alert);
    newAlerts.push(alert);
    logger.log?.(
      `[alert] ${alert.severity.toUpperCase()} ${pool.name || pool.address}: reserves ${alert.drainPct.toFixed(1)}% over ${alert.rule.window}`,
    );
  }

  return {
    roundId: round.roundId,
    fetchedAt: round.fetchedAt,
    poolsFetched: pools.length,
    poolsMissing: missing,
    callsUsed: round.callsUsed,
    alertsRaised: newAlerts,
  };
}
