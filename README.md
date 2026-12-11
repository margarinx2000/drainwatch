# DrainWatch

![DrainWatch cover](docs/cover.png)

**Liquidity leaves first. DrainWatch catches it.**

DrainWatch watches 150 Solana DEX pools every 10 minutes and alerts holders
and LPs when reserves drain fast, with the exit value they would have lost.

When a pool's reserves leave fast, the price chart is the *last* place it
shows. DrainWatch snapshots the watch universe every ~10 minutes, measures
how fast each pool's reserves are leaving (drain velocity) and whether the
drain is one-sided (the money side leaving faster than the token side), and
raises an alert the moment a threshold is crossed. Every alert shows two
numbers: what a holder position worth $1,000 at the baseline was worth at
the alert, same token amount, and the slippage cost of selling $100 / $1,000
at each moment. A drain is not a verdict: liquidity can leave for honest
reasons, and the exit shrinks either way. That shrinking exit is what we
measure.

Data by CoinGecko API.

## Proof it runs (checked 11 Dec 2026)

- Live since 5 Dec 2026, **233 snapshot rounds** stored and published in
  `data/` as of 11 Dec 2026 12:00 UTC, 150 pools per round, median
  interval 10 minutes. Gaps happen when the host restarts; the board
  shows the last round time instead of hiding them.
- **135 alerts** in the ledger, 76 critical. 29 are clean catches with
  no snapshot gap inside their baseline window; the rest span a host
  gap and are labelled by their timestamps, not presented as clean.
- Clean catches include AU79 / SOL reserves **-99.5% in 30m**
  ($265,648 to $1,259, 11 Dec), VIDA / SOL **-82.5% in 1h**
  ($2,351,164 to $411,650, 5 Dec), and USDC / JitoSOL **-67.0% in 1h**.
- Check every number yourself, no key, no network:
  `node scripts/verify-proof.mjs` recomputes rounds, alerts, clean
  catches and gaps from the published JSON alone.
- `npm test`: 36/36 pass, offline, no key needed.

## Judging criteria, how DrainWatch maps

- **Usefulness:** an LP or holder checks their pool on the board, or reads
  the alert ledger, before deciding to exit, add liquidity, or stay out.
- **CoinGecko data at work:** megafilter selects the universe, multi-pool
  snapshots are the product's memory, OHLCV gives price context. Without
  CoinGecko there is no DrainWatch.
- **Execution:** live site, public repo, offline dry run and tests a judge
  can run without a key (below), then the full pipeline with a key.
- **Solana integration:** every data point is a Solana onchain DEX pool
  (Raydium, Orca, Meteora, pump.fun and more) with Solana pool and token
  addresses throughout.
- **Design and demo:** one board ranked by drain, one ledger, one page per
  pool, and a demo led by a real caught drain.

## Assumptions and limits, read before trusting the numbers

- Side reserves are derived from CoinGecko pool totals under the
  constant-product balance assumption. For concentrated-liquidity pools
  the percentages are comparable across our own snapshots, not exact
  per-position figures.
- Exit figures are constant-product math, pre-fee, same method at both
  moments. The held-position line is a price-move value before slippage.
- One-sidedness above 100% means the money side's percentage drop was more
  than double the token side's; the alert card says so in plain words.
- Snapshot gaps exist (host restarts). Alerts spanning a gap stay in the
  ledger with their real timestamps; proof numbers above separate them.
- A drain alert means reserves left fast. It does not prove a rug.
- A few upstream records report reserve figures larger than the whole
  Solana DEX market (virtual CLMM reserves, bad records). Reserves
  above $5B are labelled "untrusted figure" on the board and excluded
  from the Drain Clock; the raw value stays in the published JSON.

## The Drain Clock

Monitors tell you reserves fell. Holders need the opposite number: how
long they still have. Every pool on the board carries a Drain Clock, and
every pool page lets you enter your own position size. At the pool's
fastest recent drain rate, the clock counts down to the moment exiting
that position costs over 5% in slippage, both reserve sides scaled down
together at the observed rate, price held constant, constant-product
math. It is an extrapolation from our own CoinGecko snapshots, labelled
as one, and it resets every snapshot round. On 11 Dec 2026, 120 of the
150 watched pools carried a live clock and 2 were already past the point
where a $1,000 exit costs over 5%.

## Screenshots

All screenshots are of the live site running on live CoinGecko data,
recaptured 11 Dec 2026; live numbers have since grown past the screenshots.

![Drain Board](docs/screenshots/drain-board.png)
*The Drain Board: 150 watched Solana pools ranked by drain velocity, with pool search and a Drain Clock per pool.*

![Alert Ledger](docs/screenshots/alert-ledger.png)
*The Alert Ledger: every alert with its rule, drain, one-sidedness in plain words, held-position value, and exit slippage.*

![Pool page: USDC / JitoSOL](docs/screenshots/pool-usdc-jitosol.png)
*Pool page for USDC / JitoSOL (Orca): reserve history from our own snapshots, per-side amounts, drain metrics, and its CRITICAL alert (reserves −67.0% in 1h).*

![Methodology page](docs/screenshots/methodology.png)
*The Methodology page: the formulas behind every number on the board, published so anyone can check them.*

## Live app

**Live site: https://margarinx2000.github.io/drainwatch/site/**

The public site lives in [`site/`](site/) and is published with GitHub Pages.
It reads only the published snapshot JSON under `data/` — the browser never
sees the API key, and live snapshots drop into the same files unchanged.

## The public site (`site/`)

Four static pages, no build step, no dependencies, no framework:

- **Drain Board** (`site/index.html`) — every watched pool ranked by its
  worst current drain across the 30m / 1h / 6h windows, with reserves,
  per-window drain, 1h one-sidedness, price, 24h volume and a status chip
  (CRITICAL / WARNING from the alert ledger, DRAINING, STABLE).
- **Alert Ledger** (`site/alerts.html`) — every alert the pipeline has
  appended, newest first, each with its rule, drain, one-sidedness, the
  reserve drop, and the full exit-consequence table ($100 / $1,000 sell:
  returned at the window baseline vs at the alert moment, and the difference).
- **Pool page** (`site/pool.html?pool=<address>`) — one pool's reserve
  history chart (hand-drawn SVG from our own snapshots), base/quote side
  amount charts, the per-window drain-metrics table, and that pool's alerts
  with their exit consequences.
- **Methodology** (`site/methodology.html`) — the formulas behind every
  number, including the constant-product side-derivation and its CLMM
  limitation. Full text in [docs/METHODOLOGY.md](docs/METHODOLOGY.md).

Every page carries "Data by CoinGecko API" attribution (header and footer,
plus under the data tables), per CoinGecko's attribution requirements. When
the stored data comes from recorded fixtures rather than live snapshots, the
site says so in a visible demo-data banner — it never presents fixture data
as live.

Run it locally with any static file server from the repo root, e.g.:

```
python3 -m http.server 8931
# board:        http://127.0.0.1:8931/site/
# fixture demo: http://127.0.0.1:8931/site/?data=../data/scratch/dry-run/
```

The `?data=<path>` query parameter points the site at another data
directory with the same layout (used for the fixture demo above, after
`node scripts/run-snapshot.mjs --dry-run`); it defaults to `../data/`, and
page links propagate it. The front end's metrics are a faithful port of
`src/metrics.js` (same baseline rule, same null-when-history-is-short
rule), unit-tested against the pipeline's own fixture output in
`tests/site.test.mjs`.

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
- `site/` — the public static site (Drain Board, Alert Ledger, pool pages,
  methodology). `site/assets/lib.js` holds the shared data loading, the
  metrics port, formatting, HTML builders and the SVG chart; it is
  importable from Node so the tests exercise the exact rendering code.
- `scripts/run-snapshot.mjs` — the scheduler entrypoint (one cycle per run).
- `fixtures/` — recorded-shape API responses used by tests and `--dry-run`.
- `tests/` — unit + end-to-end tests (`npm test`), no network, no key.
- `data/` — published snapshot history (`snapshots/`, `index.json`),
  the watch universe (`universe.json`) and the alert ledger (`alerts.json`).
  The public site reads only these files.

## Attribution

Data by CoinGecko API. Every screen of the public site carries this credit,
per CoinGecko's attribution requirements.
