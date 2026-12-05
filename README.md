# DrainWatch

A public radar that watches the reserves of Solana long-tail DEX pools around
the clock and catches liquidity draining **as it happens**, before the price
chart tells the story.

When a pool's reserves leave fast — the classic rug signature — the price
chart is the *last* place it shows. DrainWatch snapshots the watch universe
every ~10 minutes, measures how fast each pool's reserves are leaving
(drain velocity) and whether the drain is one-sided (quote side leaving
faster than the token side), and raises an alert the moment a threshold is
crossed. Every alert carries its exit consequence: what a $100 / $1,000 sell
would have returned at the alert moment versus an hour earlier.

Data by CoinGecko API.

<!-- screenshots: TODO Day 3 — 2-4 screenshots/GIFs of the Drain Board, an
     alert, and a pool page go here. -->

## Live app

<!-- TODO Day 2/3: GitHub Pages URL -->

## Setup (run it yourself)

Requirements: Node.js 18 or newer. No dependencies to install.

1. Clone this repo.
2. Get a CoinGecko API key. DrainWatch's universe selection uses the onchain
   **megafilter** endpoint, which needs an **Analyst plan or above**
   (Long Tail hackathon builders receive a complimentary Analyst key).
   A free demo key will not work for universe selection.
3. Copy `.env.example` to `.env` and set `COINGECKO_API_KEY` (and
   `COINGECKO_API_PLAN=pro` for Analyst/paid keys). The key is read only
   from the environment; it is never committed and never shipped to the
   browser.
4. Run one snapshot cycle:

   ```
   node scripts/run-snapshot.mjs --once
   ```

   This selects the watch universe (first run), fetches a batched snapshot
   of every watched pool, stores it under `data/snapshots/`, computes drain
   metrics, and appends any new alerts to `data/alerts.json`.
5. Run it continuously with any scheduler, e.g. cron every 10 minutes:

   ```
   */10 * * * * cd /path/to/drainwatch && /usr/bin/node scripts/run-snapshot.mjs >> data/scratch/snapshot.log 2>&1
   ```

6. Offline development / verification without a key (uses recorded fixture
   responses shaped like the real API, writes to `data/scratch/dry-run/`):

   ```
   node scripts/run-snapshot.mjs --dry-run
   npm test
   ```

## How CoinGecko API is used

CoinGecko is the product's only data source; every number on the board is
derived from CoinGecko responses and is reproducible from them.

- **Universe selection** — `GET /onchain/pools/megafilter`
  (`networks=solana`, minimum reserve and 24h-volume floors,
  `pool_created_hour_min=24` so newborn pools stay out, sorted by 24h
  volume). Refreshed at most every 6 hours; ~150 pools.
- **Snapshots** — `GET /onchain/networks/solana/multi/pools`
  (up to 30 pool addresses per call, ~5 calls per round) every ~10 minutes.
  Reserves, token prices, volume and transaction counts per pool are stored
  verbatim (normalized) as one JSON file per round plus a rolling index.
- **Pool pages** — `GET /onchain/networks/solana/pools/{pool}/ohlcv/{timeframe}`
  for price context next to our own reserve history.
- **Call budget** — ≈720 calls/day at the default cadence, far inside the
  Analyst plan's 500k calls / 500 RPM. No rate-limit workarounds: on HTTP
  429 the client honors `Retry-After` and backs off.

## How Solana is used

Every data point is a Solana onchain pool, served by CoinGecko's onchain
endpoints for network `solana` (Raydium, Orca, Meteora, pump.fun and other
Solana DEXes). Pool and token addresses throughout the data are Solana
addresses; the drain metrics are computed over Solana pool reserves, and
each alert links back to the Solana pool it fired on. (Optional, time-boxed:
connect a Solana wallet and pools you hold float to the top of your board —
read-only, nothing is signed.)

## Methodology

Short version (full text: [docs/METHODOLOGY.md](docs/METHODOLOGY.md)):

- **Drain velocity** = percentage change of a pool's total reserves (USD)
  over 30m / 1h / 6h, computed between our own snapshots, also expressed
  per hour.
- **One-sidedness** = the difference between the two sides' reserve changes
  over the same window. Side reserves are derived from CoinGecko's pool
  totals under the constant-product balance assumption (each side holds
  half the pool's USD value); for concentrated-liquidity pools CoinGecko
  reports pool-level aggregates, so percentages are comparable across our
  own snapshots rather than exact per-position figures.
- **Alerts** fire when reserves fall ≥25% in 1h (critical), ≥15% in 30m
  (warning), or ≥40% in 6h (critical), with a per-pool cooldown so one
  drain does not spam the ledger.
- **Exit consequence** uses constant-product math on the pool's reserves:
  a sell of $X of the base token returns `quoteReserve * dx / (baseReserve + dx)`
  of the quote token. The alert compares that return at the alert moment
  against an hour earlier.

## Repository layout

- `src/` — the data pipeline (CoinGecko client, universe selection,
  snapshot store, drain metrics, alert rules, exit math).
- `scripts/run-snapshot.mjs` — the scheduler entrypoint (one cycle per run).
- `fixtures/` — recorded-shape API responses used by tests and `--dry-run`.
- `tests/` — unit + end-to-end tests (`npm test`), no network, no key.
- `data/` — published snapshot history (`snapshots/`, `index.json`),
  the watch universe (`universe.json`) and the alert ledger (`alerts.json`).
  The public site reads only these files.

## Attribution

Data by CoinGecko API. Every screen of the public site carries this credit,
per CoinGecko's attribution requirements.
