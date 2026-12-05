# DrainWatch methodology

Every number DrainWatch publishes is computed from CoinGecko API responses
stored in this repo's snapshot history, and can be recomputed from them.
Data by CoinGecko API.

## Snapshots

Every ~10 minutes the pipeline stores one snapshot round: for every pool in
the watch universe, the pool's reserves (USD), base/quote token prices
(USD), volumes and transaction counts, exactly as returned by CoinGecko's
onchain multi-pools endpoint (values normalized from strings to numbers).

The watch universe is selected with CoinGecko's onchain megafilter:
network `solana`, minimum reserve and 24h-volume floors, and pools at least
24 hours old (newborn pools are excluded by design; their reserves are too
erratic to drain-watch meaningfully).

## Drain velocity

For a window W (30m, 1h, 6h) and the latest snapshot S:

```
drainPct(W) = (reserves(S) - reserves(baseline)) / reserves(baseline) * 100
```

where `baseline` is the latest snapshot at or before (now − W). If the
history does not reach back across the full window, the metric is reported
as unavailable rather than extrapolated. Drain velocity per hour is
`drainPct / elapsedHours` using the actual elapsed time between the two
snapshots.

## Side reserves and one-sidedness

CoinGecko's pool payload reports total reserves in USD and each token's
USD price, not per-token reserve amounts. DrainWatch derives per-side
amounts under the constant-product balance assumption — in a balanced
constant-product pool each side holds half the pool's USD value:

```
baseAmount  = (reserveUsd / 2) / basePriceUsd
quoteAmount = (reserveUsd / 2) / quotePriceUsd
```

One-sidedness over a window is then:

```
oneSidednessPct = baseChangePct - quoteChangePct
```

- Strongly **positive**: the token side piled up while the quote side
  (SOL / stablecoin — the money) left. This is the classic sell-off / rug
  signature.
- Near **zero** with a large negative drain: both sides left together,
  typical of a liquidity provider removing their position.
- **Negative**: the quote side grew relative to the token side (buying
  pressure / liquidity being added on the quote side).

Limitations, stated plainly: for concentrated-liquidity pools (Orca /
Meteora CLMM), CoinGecko reports pool-level aggregate reserves, and real
positions are not balanced 50/50 by value across the whole pool. The
derived side amounts are therefore approximations; drain *percentages*
remain comparable across our own snapshots of the same pool, which is
what the alerts use.

## Alerts

A pool alerts when any rule crosses (defaults, configurable):

| Window | Reserve change | Severity |
| ------ | -------------- | -------- |
| 1h     | ≤ −25%         | critical |
| 30m    | ≤ −15%         | warning  |
| 6h     | ≤ −40%         | critical |

One alert per pool per drain episode: after an alert, the pool is in a
6-hour cooldown and re-alerts only if the drain deepens by a further 10
percentage points past the drain recorded on its last alert.

## Exit consequence

Each alert states what a sell of $100 / $1,000 of the pool's base token
would have returned at the alert moment versus at the window baseline,
using constant-product math on the derived reserves:

```
quoteOut = quoteReserve * dx / (baseReserve + dx),  dx = sellUsd / basePriceUsd
usdOut   = quoteOut * quotePriceUsd
shortfallPct = (sellUsd - usdOut) / sellUsd * 100
```

DEX fees are excluded (CoinGecko's pool payload does not carry a per-pool
fee tier in the fields we store), so published exit figures are the
pre-fee constant-product values — an upper bound on what a seller would
receive, and identical in method for the "then" and "now" figures being
compared.
