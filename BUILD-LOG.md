# DrainWatch — BUILD LOG

## Day 1 (this run) — data pipeline + repo setup

Built per `~/workspace/goals/long-tail-hackathon-entry/PREP.md` (Long Tail
hackathon, CoinGecko x Superteam, Trading & Financial Markets track,
deadline 15 Dec 2026 23:59 UTC).

### Built

- **Project scaffold** in `~/workspace/long-tail/`: zero-dependency Node
  (ESM, Node ≥18, uses only the standard library + global fetch).
- **`src/config.js`** — configuration; the CoinGecko API key is read only
  from the environment / git-ignored `.env`. `.env.example` documents
  `COINGECKO_API_KEY` and `COINGECKO_API_PLAN` (pro vs demo host/header).
  No real key exists anywhere in this repo (verified by grep before the
  first commit).
- **`src/coingecko.js`** — CoinGecko client with two modes:
  - *live*: megafilter, multi-pools batch, pool OHLCV. Key sent as a
    header (`x-cg-pro-api-key` / `x-cg-demo-api-key`), never in the URL,
    never logged. On HTTP 429 it honors `Retry-After` with exponential
    backoff (max 3 retries) — respecting limits, not circumventing them.
  - *fixture*: serves recorded-shape JSON from `fixtures/`; makes no
    network calls and counts zero API calls.
- **`src/pooldata.js`** — JSON:API payload normalization (megafilter /
  multi-pools shape: `data[].attributes` + `included` tokens) and
  per-side reserve derivation under the constant-product balance
  assumption (labelled derived everywhere it is used).
- **`src/universe.js`** — megafilter universe selection: Solana,
  `reserve_in_usd_min`, `h24_volume_usd_min`, `pool_created_hour_min=24`,
  sorted by 24h volume, capped at 150 pools; floors and the 24h age rule
  are re-checked client-side on normalized records.
- **`src/store.js`** — snapshot store: `data/universe.json`,
  `data/index.json` (rolling index), `data/snapshots/round-<ts>.json`
  (one JSON file per round), `data/alerts.json` (append-only ledger),
  per-pool history series.
- **`src/metrics.js`** — drain velocity (reserve % change over 30m / 1h /
  6h against the latest snapshot at or before the window start; window is
  null, never extrapolated, when history is too short) and one-sidedness
  (base-side % change − quote-side % change over the window).
- **`src/alerts.js`** — alert rules (1h ≤ −25% critical, 30m ≤ −15%
  warning, 6h ≤ −40% critical), most-severe-rule selection, 6h per-pool
  cooldown with re-alert only on a further 10-point deepening.
- **`src/exit.js`** — exit consequence: constant-product sell simulation
  ($100 / $1,000) compared between the window baseline and the alert
  moment.
- **`src/pipeline.js`** — one full cycle: universe (refresh ≤ every 6h)
  → batched multi-pools fetch (chunks of 30) → store round → metrics →
  alerts with exit consequences attached. Clock, client and store are
  injected for testing.
- **`scripts/run-snapshot.mjs`** — scheduler entrypoint: one cycle per
  invocation, `--dry-run` offline demo, clear exit code 2 + message when
  no key is configured. Header documents the cron line;
  **`scripts/snapshot-cron.sh`** is a ready wrapper. **The cron is NOT
  installed** (per instructions — the API key is not here yet).
- **`fixtures/`** — synthetic payloads built to the documented API
  shapes: megafilter pages 1–2 (3 pools incl. one 6h-old pool that the
  age filter must drop), multi-pools for round 1, a `round2/` set where
  one pool loses 31% of reserves in an hour with the quote side leaving
  faster, and a generic OHLCV payload. All fixture values are invented;
  nothing here is live data.
- **`docs/METHODOLOGY.md`** + README methodology section: formulas,
  the CP-balance derivation and its CLMM limitation, the fee exclusion
  in exit figures.
- **README.md** skeleton with all required sections: setup a judge can
  run, "How CoinGecko API is used", "How Solana is used", methodology,
  attribution. Live-app link and screenshots are marked TODO for Day 2/3.

### Tested (all offline, no key, no network)

- `npm test`: **26/26 pass** — normalization + side-reserve derivation,
  fixture client behavior, live-client URL/header construction with a
  stubbed fetch (asserts the key is in the header and NOT in the URL),
  missing-key and HTTP-error handling, store round-trip + history,
  drain windows + baseline selection + one-sidedness sign (+17.25 pts on
  the designed fixture drain), constant-product sell math against
  hand-computed values, alert rule precedence + cooldown + deepening
  re-alert, and an end-to-end two-cycle pipeline run that raises exactly
  one critical alert with an exit consequence.
- `node scripts/run-snapshot.mjs --dry-run`: two fixture cycles 61
  minutes apart produce the designed result — universe of 2 pools
  (young pool excluded), CRITICAL alert on DRAIN / SOL (reserves −31.0%
  in 1h, one-sidedness +17.2 pts, $1,000 sell returns $985.71 vs $990.10
  at the baseline). Output inspected in `data/scratch/dry-run/`.
- Live mode without a key exits 2 with a clear setup message and makes
  no request.
- **Name collision check (PREP Day-1 item):** web search found no
  product named "DrainWatch". Generic liquidity-drain detector *guides*
  exist on other data sources (DexPaprika streaming blog post, Bitquery
  Kafka PoC) — different name, different data source, different model
  (per-block streams vs CoinGecko snapshot history). "DrainWatch" kept.

### NOT done / waiting on the Analyst key

**No live CoinGecko call has been made and no live data exists in this
repo.** Everything above is verified against fixtures and stubs only.

Once the key arrives (emailed after the access-form claim, form deadline
12 Dec 23:59 UTC):

1. Put the key in the environment (or `.env` from `.env.example`) on the
   machine that will run the cron. Never commit it.
2. Run ONE live cycle by hand: `node scripts/run-snapshot.mjs --once`.
3. Verify the stored round against the raw CoinGecko responses for 3
   known pools (reserves, prices) — the PREP Day-1 verification step.
4. Confirm the open API-shape questions below; adjust the client if the
   real responses differ.
5. Install the cron (`*/10 * * * *` via `scripts/snapshot-cron.sh`) so
   snapshot history starts accumulating.
6. Create/push the public GitHub repo (local git repo is initialized;
   remote creation needs the GitHub account holder — see below).

### API shapes to confirm on the first live call

These were built from CoinGecko's published docs/guides (megafilter
learn article + API reference summaries), not from a live response:

1. **Megafilter page size and pagination semantics** — the code pages
   until an empty page, the pool cap, or 25 pages. Confirm how many
   pools a page actually returns and whether `links`/`meta` pagination
   fields exist that should drive the loop instead.
2. **Megafilter response envelope** — assumed identical JSON:API shape
   to other onchain endpoints (`data` + `included` with
   `include=base_token,quote_token,dex`). Confirm `included` is returned
   for megafilter with those include values.
3. **Exact megafilter filter parameter names** — used
   `reserve_in_usd_min`, `h24_volume_usd_min`, `pool_created_hour_min`,
   `sort=h24_volume_usd_desc`. These match the documented parameter list;
   confirm the live endpoint accepts them as spelled (one third-party
   summary used `min_reserve_in_usd`-style names — if the live call
   400s or ignores filters, the client-side re-checks still protect the
   universe, and the parameter names are the first thing to fix).
4. **Multi-pools batch limit** — assumed 30 addresses per call
   (documented for the multi endpoints). Confirm with ~150 addresses
   chunked at 30; if Analyst allows 100, batching can be relaxed.
5. **Analyst key host/header** — assumed the hackathon key is a Pro-style
   key: `https://pro-api.coingecko.com/api/v3` + `x-cg-pro-api-key`.
   If the emailed key turns out to be demo-style, set
   `COINGECKO_API_PLAN=demo` — but note megafilter is Analyst+, so a
   demo-style key would mean the claim produced the wrong key type.
6. **OHLCV row shape** — assumed `data.attributes.ohlcv_list` rows of
   `[timestampSec, open, high, low, close, volumeUsd]`. Only used by
   Day-2 pool pages; confirm then.

### Repo state

Local git repository initialized with an initial commit of the Day-1
pipeline. The public GitHub repo (creation + push) is still outstanding:
it needs the account holder's GitHub session, and PREP Step 0 pairs it
with the API-key claim.

## Day 2 — public front end

Built per PREP.md Day 2: the static site in `site/`, reading only the
published snapshot JSON. No build step, no dependencies, no API key in the
browser.

### Built

- **`site/assets/lib.js`** — shared front-end library (pure ES module,
  importable from Node so tests run the exact rendering code):
  - `loadData(base)` — fetches `index.json`, `universe.json`,
    `alerts.json` and the round files from any data directory with the
    store's layout (bounded to the most recent 288 rounds). Data base
    defaults to `../data/`; a `?data=<path>` query parameter overrides it
    and is propagated through page links (used for the fixture demo).
  - Drain metrics ported faithfully from `src/metrics.js` (same baseline
    rule, same null-when-too-short rule, same one-sidedness definition),
    with "now" taken as the latest round's timestamp so recorded data
    renders exactly as it did live.
  - Board model (pools ranked by worst drain across windows, status from
    the alert ledger), HTML builders for board rows and alert cards
    (including the exit-consequence table), formatting helpers, and a
    deterministic hand-drawn SVG line chart (no chart library).
- **`site/index.html` + `assets/board.js`** — Drain Board: summary stats
  (pools watched, rounds, alerts, pools in critical alert, board update
  time, total reserves) and the ranked table (reserves, drain 30m/1h/6h,
  1h one-sidedness, price, 24h volume, status chip).
- **`site/alerts.html` + `assets/alerts-page.js`** — Alert Ledger: every
  alert in `alerts.json`, newest first, with rule, drain and per-hour
  rate, one-sidedness, the reserve drop, and the $100/$1,000
  exit-consequence table each alert carried.
- **`site/pool.html` + `assets/pool-page.js`** — per-pool view
  (`?pool=<address>`): pool/token addresses, GeckoTerminal link, current
  stats, reserve-history SVG chart, base/quote side-amount charts,
  per-window metrics table, and the pool's own alerts with exit tables.
- **`site/methodology.html`** — the methodology page (snapshots, drain
  velocity, side derivation + CLMM limitation, alert rules, exit math),
  mirroring `docs/METHODOLOGY.md`.
- **Attribution:** "Data by CoinGecko API" in the header and footer of
  every page and under the data tables, per the rules. When the latest
  round's source is `fixture`, every data page shows a visible demo-data
  banner; fixture data is never presented as live.
- The optional wallet-connect float from PREP Day 2 was **cut** (the
  time-boxed extra) to keep the core views solid; the board needs no
  wallet for its story.
- README gained a "The public site" section (pages, data loading,
  `?data=` override, local run commands) and the layout list now covers
  `site/`.

### Tested (offline, fixture data only — no key, no live data)

- `npm test`: **31/31 pass** (26 Day-1 + 5 new in `tests/site.test.mjs`).
  The site tests run the pipeline's own two fixture cycles into a temp
  store and assert the front end reproduces the pipeline's numbers
  exactly: board ranks DRAIN / SOL first (reserves $138,000, 1h drain
  −31.0%, one-sidedness +17.2%, 6h window null, CRITICAL status), CALM /
  SOL at −1.0% STABLE; the alert card shows $200,000 → $138,000 reserves,
  −30.5%/h, and the $1,000 exit consequence $990.10 (baseline) vs $985.71
  (alert), −$4.38; the reserve chart's padded axis reads max $204,960 /
  min $133,040 / last $138,000 with the second point plotted lower.
- **Real-browser verification** (headless Chromium, `python3 -m
  http.server` on the repo root, site pointed at the Day-1 dry-run data
  via `?data=../data/scratch/dry-run/`): all four views loaded with no
  errors; DOM checks confirmed the same fixture values on the board
  (including the $256,800 total-reserves stat), the alert ledger, the
  DRAIN pool page (chart "last $138,000", side amounts 43,125 / 460,
  its 1 alert) and the CALM pool page ($118,800, −1.0%, no alerts);
  "Data by CoinGecko API" present on every page. Screenshots of the
  board and pool pages were inspected: layout clean; two defects found
  and fixed — the chart's min label overlapped the first timestamp
  (moved), and the side-amount charts labelled token amounts with "$"
  (now formatted as plain amounts). Tests re-run green after the fixes.

### Still NOT done (Day 3)

- Public GitHub repo creation + push and GitHub Pages enablement (needs
  the account holder's GitHub session — not done here).
- Live data: the Analyst key has not arrived in this workspace, so the
  site has only ever rendered fixture data. Once the key lands: one live
  cycle, verification against raw responses, cron install — then the
  board shows live snapshots with no code change (same data files).
- README screenshots/GIFs (need the live site), demo video ≤3 min, and
  the Superteam Earn submission (Trading & Financial Markets only,
  target 15 Dec 12:00 WIB, hard deadline 15 Dec 23:59 UTC).

### Day 2 addendum (same morning) — live data landed during this run

While Day 2 was being built, the Analyst key arrived in the parent
workspace and a parallel live bring-up ran (commit `507e57d`): it fixed
the multi-pools endpoint path in `src/coingecko.js` and stored the first
**live** round — 150 pools, `data/snapshots/round-2026-12-05T00-59-01-173Z.json`,
source `live`. That commit also swept up the in-progress `site/` files;
the Day-2 commit `9edd42c` on top carries the finished front end
(chart fixes, README, this log). The Day-2 text above saying "the key
has not arrived" was true when written and is superseded by this note.

Verified after the fact: the board pointed at the default `data/`
renders the live round unchanged — 150 pools watched, 150 rows, every
pool "NO HISTORY" (correct: a single round has no baselines yet), no
demo banner, no load errors. Drain windows will populate as rounds
accumulate.

## Live bring-up — 2026-12-05

The CoinGecko Analyst key arrived by email (Brian, CoinGecko, "Your
Coingecko API key for the Long Tail hackathon", 2026-12-05 00:56 UTC).

- **Key stored:** yes — in ~/workspace/long-tail/.env (mode 600, built
  from .env.example), COINGECKO_API_PLAN=pro. The key is a Pro-style
  Analyst key exactly as the email specifies: base
  https://pro-api.coingecko.com/api/v3, header x-cg-pro-api-key,
  Analyst access until 31 Dec 2026. (Key value never printed anywhere.)
- **First live cycle:** `node scripts/run-snapshot.mjs --once`
  - Universe: 150 pools selected from 8 megafilter pages (cap hit).
  - Round `2026-12-05T00-59-01-173Z` stored: 150 pools, 5 API calls,
    0 alerts (expected — no prior round to diff drains against).
- **Endpoint fix (open question proven different by the live API):**
  the multi-pools endpoint is NOT `/onchain/networks/{network}/multi/pools`
  with a query param (live 404). The working shape is GeckoTerminal-style:
  `/onchain/networks/{network}/pools/multi/{comma-separated addresses}`
  with `include` as the only query param. src/coingecko.js updated;
  fixture tests still pass (fail 0). Committed.
- **Verification (3 pools, stored vs raw single-pool responses):**
  reserve_in_usd matched exactly on all three —
  Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE (SOL/USDC) 13,558,171.4815;
  9ToMYnmEeYKc1AWYAFo8yjPKM1bt3vPhgw1U6qh9RxBd 401,059.5582;
  27x6aSxcAm6SoazoxmmTtFg6fWMQuNmdKJmHagq1DUZy 212,642.2883.
- **Schedule installed:** this VM has no crontab binary, so the
  every-10-minutes schedule from scripts/snapshot-cron.sh runs as a
  systemd timer instead: drainwatch-snapshot.timer (OnCalendar=*:0/10,
  Persistent=true) activating drainwatch-snapshot.service, which execs
  scripts/snapshot-cron.sh unchanged. Two environment gotchas, both
  fixed via EnvironmentFile=/etc/drainwatch/env (mode 600): the VM's
  egress proxy variables (https_proxy etc. + NODE_USE_ENV_PROXY=1) and
  NODE_EXTRA_CA_CERTS for the proxy's TLS CA — without the CA var,
  node fetch fails with SELF_SIGNED_CERT_IN_CHAIN (this is why the
  first two timer fires failed; the rounds they missed are covered by
  the manual runs). Verified end to end: `systemctl start
  drainwatch-snapshot.service` exits 0 and stores a round. Note: the
  proxy credential and CA path live under /run/hatch and may rotate on
  a VM rebuild; if snapshot rounds stop, refresh /etc/drainwatch/env
  from a live shell's environment first.
- **Open questions answered by the live calls:**
  1. Megafilter pagination: pages return pools until the 150 cap;
     8 pages were consumed for 150 pools (~20/page); paging-until-empty
     loop works as built.
  2. Megafilter envelope: confirmed JSON:API `data` + `included` with
     include=base_token,quote_token,dex.
  3. Filter parameter names as built (reserve_in_usd_min,
     h24_volume_usd_min, pool_created_hour_min, sort=h24_volume_usd_desc)
     are accepted — the filtered universe came back as designed.
  4. Multi-pools batch: 30 addresses per call confirmed working
     (150 pools = 5 calls); only the path shape differed (above).
  5. Analyst key style: confirmed Pro-style, per the email.
  6. OHLCV row shape: still unconfirmed (Day-2 pool pages only).

- **VM-replacement recovery (5 Dec 09:10 WIB):** the VM was replaced and the systemd units + /etc/drainwatch/env were lost; rounds stopped at 08:01 WIB. Recreated the EnvironmentFile from the live shell env (proxy vars + NODE_EXTRA_CA_CERTS, mode 600), the service and timer units, daemon-reload, enable --now. First catch-up round (02:10:50Z) stored 150 pools and raised the FIRST REAL ALERTS: 4 total, incl. CRITICAL USDC/JitoSOL reserves -67.0% over 1h and WARNING NVDAx/SOL -20.5% over 30m. Timer active again.

- **README screenshots (5 Dec, Day 3):** captured with headless Chromium (1440px desktop width) from the local site served on the live local data (round 2026-12-05T02:10Z, richest available): docs/screenshots/drain-board.png (board: 150 pools, both CRITICAL alerts on top), alert-ledger.png (all 4 real alerts with exit-consequence tables), pool-usdc-jitosol.png (USDC/JitoSOL pool page: reserve chart, side-amount charts, drain metrics, its CRITICAL -67.0% alert card), methodology.png. No demo banner in any shot (latest round source is live). README gained a Screenshots section directly after the intro (one-line caption per image) and the Live app section now carries the Pages URL; required sections unchanged. Tests 31/31 pass. Commit 4fe3139 pushed to master (also carried the pending data/alerts.json + the 02:10 round so the pushed data matches the screenshots); README rendering and image resolution verified on github.com (HEAD 4fe3139, all 4 images render).
