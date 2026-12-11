# DrainWatch demo - scene map

Final file: `drainwatch-demo.mp4` - 1280x720, 30 fps, H.264 with AAC voiceover, total **118.9s (1:58)**.
All footage is real screen capture of the DrainWatch site driven in headless Chrome. The site was served locally from this repo against a pinned copy of the live `data/` directory (frozen at capture time, 2026-12-05 ~02:17 UTC, so the figures on screen are exactly the verified alert records; the copy is byte-identical to the live data, all four rounds have source `live`, and no demo banner appears anywhere). Captions are burned in. Voiceover: Piper TTS, en_US-ryan-high, generated locally (see NARRATION.md).

## Timeline

| Time | Length | What is on screen |
|---|---|---|
| 0:00-0:17 | 17.0s | The Drain Board as it loads: header with the CoinGecko attribution, summary stats (150 pools watched, 4 snapshot rounds, 4 alerts in the ledger, 2 pools in critical alert, board updated 2026-12-05 02:10 UTC), and the top of the ranked table: VIDA / SOL at -82.5 percent CRITICAL, USDC / JitoSOL at -67.0 percent CRITICAL. |
| 0:17-0:36 | 19.4s | The Drain Board table: every watched pool ranked by its worst drain across the 30m / 1h / 6h windows, with reserves, per-window drain, 1h one-sidedness, price, 24h volume and status chips. |
| 0:36-0:57 | 21.0s | The Alert Ledger showing both CRITICAL cards from the 2026-12-05 02:10 UTC round: VIDA / SOL (pumpswap) drain -82.5 percent, reserves $2,351,164 to $411,650, one-sidedness +459.0 percent; below it USDC / JitoSOL (Orca) drain -67.0 percent, reserves $185,473 to $61,184, with its exit-consequence table. |
| 0:57-1:15 | 17.6s | The USDC / JitoSOL pool page: current stats (reserves now $61,184, 4 snapshots) and the reserve-history chart drawn from DrainWatch snapshots - flat near $185-186 thousand across the first three rounds, last point $61,184 at 02:10 UTC - plus the base-side and quote-side amount charts. |
| 1:15-1:36 | 21.6s | The same pool page scrolled to its drain-metrics table (30m and 1h drain -67.0 percent, -58.2 percent per hour, 6h window not yet available) and its CRITICAL alert card with the exit-consequence table: a $1,000 sell returned $989.33 at the baseline snapshot and $968.35 at the alert moment, a difference of -$20.99. Footer attribution visible. |
| 1:36-1:49 | 13.2s | The Methodology page: the snapshot cadence (every ~10 minutes, CoinGecko onchain multi-pools endpoint), the drain-velocity formula, and the side-reserve derivation with its constant-product assumption, all published so anyone can check the numbers. |
| 1:49-1:58 | 9.0s | Closing frame: the Drain Board again, with the live URL and the CoinGecko attribution in the caption and in the page header. |

## Structure

- Board first: what DrainWatch is and how the watch works (150 pools, ~10 minute snapshots, CoinGecko onchain data, the -25 percent in 1h critical rule).
- Then the proof: the two real CRITICAL alerts of 2026-12-05 02:10 UTC in the ledger, the USDC / JitoSOL reserve chart built from our own snapshots, and the exit-consequence table ($989.33 baseline vs $968.35 at the alert for a $1,000 sell).
- Close on the published methodology and the live URL with the CoinGecko attribution.

Raw frames: `frames/` (9 PNG screenshots). Capture driver: `work/drive.mjs` (with `work/state-log.json` recording the exact values read off the rendered pages). Assembly: `work/build.mjs`. Frozen data copy: `work/data-frozen/`.
