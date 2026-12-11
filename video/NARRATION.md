# DrainWatch demo - narration script

Final file: `drainwatch-demo.mp4` - the live product walkthrough with burned-in captions and an English voiceover. 1280x720, H.264 + AAC, total duration 118.9s (1:58), under the 3-minute limit.

Voice: Piper TTS, en_US-ryan-high (natural male US voice), generated locally on this VM with the venv and voice model left over from the EscrowPilot video (`~/workspace/zyrelyx/video/work/narration/`). edge-tts does not work from this VM (egress proxy breaks its WebSocket handshake). Each section was synthesized from its own text file (`work/narration/sec_{A..F2}.txt`); scene lengths were derived from the measured clip lengths (narration starts 0.8s into its scene, plus a tail pad), so no clip overflows into the next scene.

Every figure in the script was checked against `data/alerts.json` and the snapshot round files before recording, and against the rendered pages again at capture time (`work/state-log.json`):

- 150 pools watched: the megafilter universe cap; board stat on screen.
- 4 alerts, 2 critical, all triggered 2026-12-05 02:10 UTC: `alerts.json` (ZEC / USDC and NVDAx / SOL warnings; VIDA / SOL and USDC / JitoSOL criticals).
- VIDA / SOL: drain -82.49 percent in 1h, reserves $2,351,164 to $411,650 (script: "82 and a half percent", "2.35 million dollars", "412 thousand").
- USDC / JitoSOL (Orca): drain -67.01 percent in 1h, reserves $185,473 to $61,184 (script: "67 percent", "around 185 thousand", "61 thousand"); snapshot series 186,088 / 185,473 / 185,473 / 61,184 across the four rounds, baseline snapshot 01:01 UTC to trigger 02:10 UTC is 69 minutes ("about an hour").
- Exit consequence for a $1,000 sell on USDC / JitoSOL: $989.33 returned at baseline, $968.35 at the alert moment, difference -$20.99 (script: "989 dollars", "968 dollars", "twenty dollars and ninety-nine cents less").
- Alert rule quoted in section B: reserves -25 percent in 1h fires a critical alert (`src/alerts.js` / `site/assets/lib.js` ALERT_RULES).

## Sections

| # | Target start | Clip length | Ends | Text |
|---|---|---|---|---|
| A | 0:00.8 | 14.0s | 0:14.8 | This is DrainWatch, a public radar for Solana liquidity pools. It watches 150 pools around the clock, and it is looking for one thing: reserves leaving a pool too fast. That is how a rug starts, and the price chart is the last place you see it. |
| B | 0:17.8 | 16.4s | 0:34.2 | Every ten minutes it snapshots every pool, using CoinGecko onchain data. For each pool it measures how fast reserves fall over thirty minutes, one hour, and six hours, and whether one side is leaving faster than the other. If a pool loses a quarter of its reserves in an hour, an alert fires. |
| C | 0:37.2 | 18.0s | 0:55.2 | On December 5, its first day live, the ledger caught four alerts. Two were critical. VIDA against SOL lost 82 and a half percent of its reserves in an hour, falling from 2.35 million dollars to 412 thousand. A USDC and JitoSOL pool on Orca lost 67 percent. |
| D | 0:58.2 | 14.6s | 1:12.8 | This is that Orca pool page. The chart is drawn from our own snapshots, one point per round. Reserves held around 185 thousand dollars, then fell to 61 thousand in about an hour. Nobody had to wait for the price chart to explain it afterwards. |
| E | 1:15.8 | 18.6s | 1:34.4 | Every alert carries the number a holder actually needs: what the exit was worth. A thousand-dollar sell from this pool returned 989 dollars at the baseline snapshot. At the alert moment, it returned 968 dollars. Twenty dollars and ninety-nine cents less, in one hour, and it only gets worse as a pool empties. |
| F1 | 1:37.4 | 10.2s | 1:47.6 | The method is published, not a black box. The formulas, the thresholds, and the limits of the math are all on the methodology page, and every number traces back to CoinGecko data. |
| F2 | 1:50.6 | 4.7s | 1:55.3 | DrainWatch is live now, at the address on screen. Data by CoinGecko API. |

Total spoken text: 291 words, about 97 seconds of speech across the 118.9 second video.

Audio check on the final file: AAC track present (160 kbps), mean volume -19.3 dB (including the silent gaps between sections), max -2.7 dB. No background music.

Working files: `work/narration/` (section texts and WAVs, the mixed narration track), `work/drive.mjs` (capture), `work/build.mjs` (assembly), `work/state-log.json` (values read off the rendered pages), `work/data-frozen/` (the pinned copy of the live data the capture was served against). One caption note, same as the earlier videos: this ffmpeg build's drawtext drops a caption containing a percent sign, so captions spell out "percent"; the percentages themselves are visible in the site's own tables and are spoken in the narration.
