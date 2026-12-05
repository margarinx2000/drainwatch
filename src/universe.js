// Watch-universe selection via CoinGecko's onchain megafilter.
//
// Filters (server-side, via megafilter params): Solana only, reserve and
// 24h-volume floors, pools at least `minPoolAgeHours` old so newborn pools
// stay out. The same floors are re-checked client-side on the normalized
// records, so a pool that slips through a server filter quirk still cannot
// enter the universe. Results are deduped by pool address and capped at
// config.maxPools, sorted by 24h volume (the megafilter sort), so the cap
// keeps the most active long-tail pools.

import { normalizePools } from './pooldata.js';

export function passesUniverseFilters(pool, config, nowMs = Date.now()) {
  if (!pool.address) return false;
  if (pool.reserveUsd === null || pool.reserveUsd < config.minReserveUsd) return false;
  if (pool.volumeUsd?.h24 === null || pool.volumeUsd?.h24 < config.minH24VolumeUsd) return false;
  if (pool.createdAt) {
    const ageMs = nowMs - Date.parse(pool.createdAt);
    if (Number.isFinite(ageMs) && ageMs < config.minPoolAgeHours * 3600 * 1000) return false;
  }
  return true;
}

/**
 * Fetch and select the watch universe.
 * Returns { pools, pagesFetched, fetchedAt } where pools are normalized
 * pool records (their reserve/price values are from selection time; the
 * snapshot fetcher re-reads live values every round).
 */
export async function selectUniverse(client, config, { nowMs = Date.now(), logger = console } = {}) {
  const seen = new Map();
  let pagesFetched = 0;

  for (let page = 1; page <= config.megafilterMaxPages; page++) {
    const payload = await client.megafilter({
      networks: config.network,
      reserve_in_usd_min: config.minReserveUsd,
      h24_volume_usd_min: config.minH24VolumeUsd,
      pool_created_hour_min: config.minPoolAgeHours,
      sort: 'h24_volume_usd_desc',
      page,
    });
    pagesFetched++;
    const rawCount = payload?.data?.length ?? 0;
    if (rawCount === 0) break;

    for (const pool of normalizePools(payload)) {
      if (!seen.has(pool.address) && passesUniverseFilters(pool, config, nowMs)) {
        seen.set(pool.address, pool);
      }
    }
    if (seen.size >= config.maxPools) break;
    // NOTE (confirm on first live call): the megafilter page size is not
    // pinned down in the public docs we read; pagination stops on an empty
    // page, on reaching maxPools, or at megafilterMaxPages.
  }

  const pools = [...seen.values()].slice(0, config.maxPools);
  logger.log?.(`[universe] selected ${pools.length} pools from ${pagesFetched} megafilter page(s)`);
  return { pools, pagesFetched, fetchedAt: new Date(nowMs).toISOString() };
}
