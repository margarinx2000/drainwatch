// Normalization of CoinGecko onchain pool payloads (JSON:API shape, as
// served by the megafilter and multi-pools endpoints) into the flat records
// DrainWatch stores in every snapshot round.
//
// CoinGecko returns most numerics as strings; everything is parsed to
// numbers here, with null for anything missing or unparseable.

function num(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Index a payload's `included` array by "type:id" and by bare id. */
export function indexIncluded(payload) {
  const byKey = new Map();
  for (const item of payload?.included ?? []) {
    byKey.set(`${item.type}:${item.id}`, item);
    if (!byKey.has(item.id)) byKey.set(item.id, item);
  }
  return byKey;
}

function relId(pool, relName) {
  return pool?.relationships?.[relName]?.data?.id ?? null;
}

function tokenFromIncluded(included, id) {
  if (!id) return null;
  const token = included.get(`token:${id}`) ?? included.get(id);
  if (!token) return null;
  const a = token.attributes ?? {};
  return {
    address: a.address ?? id.replace(/^[^_]+_/, ''),
    name: a.name ?? null,
    symbol: a.symbol ?? null,
    imageUrl: a.image_url ?? null,
    coingeckoCoinId: a.coingecko_coin_id ?? null,
  };
}

/**
 * Derive per-side reserves under the constant-product balance assumption:
 * in a balanced CP pool each side holds half the pool's USD value, so
 *   baseAmount  = (reserveUsd / 2) / basePriceUsd
 *   quoteAmount = (reserveUsd / 2) / quotePriceUsd
 * This is an approximation (exact for vanilla CP pools, aggregate-level for
 * concentrated-liquidity pools) and is labelled as derived wherever used.
 * Returns nulls when prices or reserves are missing/non-positive.
 */
export function deriveSideReserves({ reserveUsd, basePriceUsd, quotePriceUsd }) {
  if (!reserveUsd || !basePriceUsd || !quotePriceUsd || reserveUsd <= 0 || basePriceUsd <= 0 || quotePriceUsd <= 0) {
    return { baseReserveAmount: null, quoteReserveAmount: null, baseReserveUsd: null, quoteReserveUsd: null };
  }
  const sideUsd = reserveUsd / 2;
  return {
    baseReserveAmount: sideUsd / basePriceUsd,
    quoteReserveAmount: sideUsd / quotePriceUsd,
    baseReserveUsd: sideUsd,
    quoteReserveUsd: sideUsd,
  };
}

/** Normalize one raw pool object into a DrainWatch pool record. */
export function normalizePool(rawPool, included = new Map()) {
  const a = rawPool?.attributes ?? {};
  const baseToken = tokenFromIncluded(included, relId(rawPool, 'base_token'));
  const quoteToken = tokenFromIncluded(included, relId(rawPool, 'quote_token'));
  const dexId = relId(rawPool, 'dex');

  const reserveUsd = num(a.reserve_in_usd);
  const basePriceUsd = num(a.base_token_price_usd);
  const quotePriceUsd = num(a.quote_token_price_usd);
  const sides = deriveSideReserves({ reserveUsd, basePriceUsd, quotePriceUsd });

  return {
    address: a.address ?? rawPool?.id?.replace(/^[^_]+_/, '') ?? null,
    name: a.name ?? null,
    dex: dexId,
    baseToken,
    quoteToken,
    createdAt: a.pool_created_at ?? null,
    reserveUsd,
    basePriceUsd,
    quotePriceUsd,
    fdvUsd: num(a.fdv_usd),
    marketCapUsd: num(a.market_cap_usd),
    volumeUsd: {
      m5: num(a.volume_usd?.m5),
      m15: num(a.volume_usd?.m15),
      m30: num(a.volume_usd?.m30),
      h1: num(a.volume_usd?.h1),
      h6: num(a.volume_usd?.h6),
      h24: num(a.volume_usd?.h24),
    },
    priceChangePct: {
      m5: num(a.price_change_percentage?.m5),
      m15: num(a.price_change_percentage?.m15),
      m30: num(a.price_change_percentage?.m30),
      h1: num(a.price_change_percentage?.h1),
      h6: num(a.price_change_percentage?.h6),
      h24: num(a.price_change_percentage?.h24),
    },
    transactions: a.transactions ?? null,
    // Derived (constant-product balance assumption) — see deriveSideReserves.
    baseReserveAmount: sides.baseReserveAmount,
    quoteReserveAmount: sides.quoteReserveAmount,
  };
}

/** Normalize every pool in a megafilter / multi-pools payload. */
export function normalizePools(payload) {
  const included = indexIncluded(payload);
  return (payload?.data ?? []).map((p) => normalizePool(p, included)).filter((p) => p.address);
}
