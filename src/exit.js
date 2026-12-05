// Exit-consequence math: what a sell actually returns from a pool, using
// constant-product math on the pool's reserves.
//
// For a constant-product pool with base reserve X (tokens) and quote
// reserve Y (tokens), selling dx base tokens returns
//   dy = Y * dx / (X + dx)
// quote tokens (before any DEX fee; CoinGecko does not report a per-pool
// fee tier in the payloads we store, so fees are excluded and the
// methodology says so). All USD figures use the pool's own CoinGecko
// token prices, so results are reproducible from CoinGecko responses.

/**
 * Simulate selling `sellUsd` worth of the base token into a pool record.
 * pool: normalized pool record with derived side reserves.
 * Returns null when the pool lacks the data to simulate.
 */
export function simulateSell(pool, sellUsd) {
  const X = pool?.baseReserveAmount;
  const Y = pool?.quoteReserveAmount;
  const basePrice = pool?.basePriceUsd;
  const quotePrice = pool?.quotePriceUsd;
  if (!X || !Y || !basePrice || !quotePrice || X <= 0 || Y <= 0 || sellUsd <= 0) return null;

  const dx = sellUsd / basePrice; // base tokens sold
  const dy = (Y * dx) / (X + dx); // quote tokens received
  const usdOut = dy * quotePrice;
  const spotUsd = dx * basePrice; // == sellUsd by construction
  return {
    sellUsd,
    baseTokensSold: dx,
    quoteTokensOut: dy,
    usdOut,
    effectivePriceUsd: usdOut / dx,
    // How much less than the spot value the seller actually receives.
    shortfallPct: ((spotUsd - usdOut) / spotUsd) * 100,
  };
}

/**
 * Compare exit outcomes between two pool states (e.g. an hour ago vs the
 * alert moment) for each sell size.
 * Returns [{ sellUsd, then, now, deltaUsd, deltaPct }] where then/now are
 * simulateSell results (either may be null if a state is unsimulatable).
 */
export function exitConsequence(poolThen, poolNow, sellSizesUsd) {
  return sellSizesUsd.map((sellUsd) => {
    const then = poolThen ? simulateSell(poolThen, sellUsd) : null;
    const now = poolNow ? simulateSell(poolNow, sellUsd) : null;
    const deltaUsd = then && now ? now.usdOut - then.usdOut : null;
    return {
      sellUsd,
      then,
      now,
      deltaUsd,
      deltaPct: deltaUsd !== null && then.usdOut !== 0 ? (deltaUsd / then.usdOut) * 100 : null,
    };
  });
}
