// build.mjs - assembles frames + captions into the DrainWatch demo MP4 with
// a Piper voiceover, and writes SCENES.md. Run: node build.mjs
// Frames: ../frames (captured from the LOCAL site served against a pinned
// copy of the live data dir by drive.mjs - real live data, no fixtures).
// Narration clips: work/narration/sec_{A..F2}.wav (Piper, en_US-ryan-high).
// Scene durations are derived from the measured clip lengths: narration
// starts 0.8s into its scene and each scene adds a tail pad, so no clip can
// overflow into the next scene.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = '/home/hatch/workspace/long-tail/video';
const FRAMES = path.join(ROOT, 'frames');
const WORK = path.join(ROOT, 'work');
const SEGS = path.join(WORK, 'segs');
const CAPS = path.join(WORK, 'caps');
const NARR = path.join(WORK, 'narration');
fs.mkdirSync(SEGS, { recursive: true });
fs.mkdirSync(CAPS, { recursive: true });

const FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';

// frame, narration section, caption lines (NO percent sign - this ffmpeg
// build's drawtext drops captions containing one), tail pad seconds,
// scene description for SCENES.md
const SCENES = [
  ['f01-board-top', 'A', ['DrainWatch: a public radar for Solana pool reserves.', 'It catches liquidity drains as they happen.'], 2.2,
    'The Drain Board as it loads: header with the CoinGecko attribution, summary stats (150 pools watched, 4 snapshot rounds, 4 alerts in the ledger, 2 pools in critical alert, board updated 2026-12-05 02:10 UTC), and the top of the ranked table: VIDA / SOL at -82.5 percent CRITICAL, USDC / JitoSOL at -67.0 percent CRITICAL.'],
  ['f02-board-table', 'B', ['Snapshots every ten minutes, all from CoinGecko onchain data.', 'Lose a quarter of the reserves in an hour, and an alert fires.'], 2.2,
    'The Drain Board table: every watched pool ranked by its worst drain across the 30m / 1h / 6h windows, with reserves, per-window drain, 1h one-sidedness, price, 24h volume and status chips.'],
  ['f04-ledger-vida', 'C', ['December 5, the first day live: four alerts, two critical.', 'VIDA / SOL lost 82.5 percent of its reserves in one hour.'], 2.2,
    'The Alert Ledger showing both CRITICAL cards from the 2026-12-05 02:10 UTC round: VIDA / SOL (pumpswap) drain -82.5 percent, reserves $2,351,164 to $411,650, one-sidedness +459.0 percent; below it USDC / JitoSOL (Orca) drain -67.0 percent, reserves $185,473 to $61,184, with its exit-consequence table.'],
  ['f07-pool-chart', 'D', ['USDC / JitoSOL on Orca: reserves fell from 185 thousand', 'to 61 thousand dollars in about an hour.'], 2.2,
    'The USDC / JitoSOL pool page: current stats (reserves now $61,184, 4 snapshots) and the reserve-history chart drawn from DrainWatch snapshots - flat near $185-186 thousand across the first three rounds, last point $61,184 at 02:10 UTC - plus the base-side and quote-side amount charts.'],
  ['f08-pool-alert', 'E', ['Exit consequence: a 1,000 dollar sell returned 989 dollars', 'at baseline, 968 dollars at the alert. 20.99 dollars less.'], 2.2,
    'The same pool page scrolled to its drain-metrics table (30m and 1h drain -67.0 percent, -58.2 percent per hour, 6h window not yet available) and its CRITICAL alert card with the exit-consequence table: a $1,000 sell returned $989.33 at the baseline snapshot and $968.35 at the alert moment, a difference of -$20.99. Footer attribution visible.'],
  ['f09-methodology', 'F1', ['Every formula and threshold is published', 'on the methodology page.'], 2.2,
    'The Methodology page: the snapshot cadence (every ~10 minutes, CoinGecko onchain multi-pools endpoint), the drain-velocity formula, and the side-reserve derivation with its constant-product assumption, all published so anyone can check the numbers.'],
  ['f01-board-top', 'F2', ['Live at margarinx2000.github.io/drainwatch/site/', 'Data by CoinGecko API'], 3.5,
    'Closing frame: the Drain Board again, with the live URL and the CoinGecko attribution in the caption and in the page header.'],
];

function dur(file) {
  return parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim());
}
const mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---- pass 1: scene timeline from clip lengths ----
let t = 0;
const plan = SCENES.map(([name, sec, lines, pad, desc]) => {
  const clip = dur(path.join(NARR, `sec_${sec}.wav`));
  const sceneDur = 0.8 + clip + pad;
  const row = { name, sec, lines, desc, clip, start: t, dur: sceneDur, narrStart: t + 0.8, narrEnd: t + 0.8 + clip };
  t += sceneDur;
  return row;
});
const TOTAL = t;
console.log('TOTAL', TOTAL.toFixed(1), 'seconds =', mm(TOTAL));

// ---- pass 2: video segments with burned-in captions ----
const listLines = [];
for (const [i, row] of plan.entries()) {
  const capFile = path.join(CAPS, `${row.name}-${i}.txt`);
  fs.writeFileSync(capFile, row.lines.join('\n') + '\n');
  const segFile = path.join(SEGS, `seg-${String(i).padStart(2, '0')}.mp4`);
  const vf = `scale=1280:720,drawtext=fontfile=${FONT}:textfile=${capFile}:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.72:boxborderw=18:x=28:y=h-th-28`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-framerate', '30',
    '-i', path.join(FRAMES, row.name + '.png'), '-vf', vf, '-t', row.dur.toFixed(3), '-r', '30',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-an', segFile]);
  listLines.push(`file '${segFile}'`);
  console.log(row.name, 'scene', mm(row.start), '-', mm(row.start + row.dur), `(${row.dur.toFixed(1)}s)`, 'narration', row.sec, mm(row.narrStart), '+', row.clip.toFixed(1) + 's');
}
fs.writeFileSync(path.join(WORK, 'concat.txt'), listLines.join('\n') + '\n');
const SILENT = path.join(WORK, 'silent.mp4');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0',
  '-i', path.join(WORK, 'concat.txt'), '-c', 'copy', SILENT]);

// ---- narration track: each clip at its scene start + 0.8s over silence ----
const ffArgs = ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo'];
for (const row of plan) ffArgs.push('-i', path.join(NARR, `sec_${row.sec}.wav`));
const filters = [];
plan.forEach((row, i) => {
  filters.push(`[${i + 1}:a]aresample=44100,adelay=${Math.round(row.narrStart * 1000)}:all=1[s${i}]`);
});
const mixIns = plan.map((_, i) => `[s${i}]`).join('');
filters.push(`[0:a]${mixIns}amix=inputs=${plan.length + 1}:normalize=0:duration=first[aout]`);
ffArgs.push('-filter_complex', filters.join(';'), '-map', '[aout]', '-t', TOTAL.toFixed(3), '-c:a', 'pcm_s16le', path.join(NARR, 'narration_track.wav'));
execFileSync('ffmpeg', ffArgs);

const OUT = path.join(ROOT, 'drainwatch-demo.mp4');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', SILENT, '-i', path.join(NARR, 'narration_track.wav'),
  '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', OUT]);
console.log('FINAL ->', OUT);

const md = [
  '# DrainWatch demo - scene map',
  '',
  `Final file: \`drainwatch-demo.mp4\` - 1280x720, 30 fps, H.264 with AAC voiceover, total **${TOTAL.toFixed(1)}s (${mm(TOTAL)})**.`,
  'All footage is real screen capture of the DrainWatch site driven in headless Chrome. The site was served locally from this repo against a pinned copy of the live `data/` directory (frozen at capture time, 2026-12-05 ~02:17 UTC, so the figures on screen are exactly the verified alert records; the copy is byte-identical to the live data, all four rounds have source `live`, and no demo banner appears anywhere). Captions are burned in. Voiceover: Piper TTS, en_US-ryan-high, generated locally (see NARRATION.md).',
  '',
  '## Timeline',
  '',
  '| Time | Length | What is on screen |',
  '|---|---|---|',
  ...plan.map((r) => `| ${mm(r.start)}-${mm(r.start + r.dur)} | ${r.dur.toFixed(1)}s | ${r.desc} |`),
  '',
  '## Structure',
  '',
  '- Board first: what DrainWatch is and how the watch works (150 pools, ~10 minute snapshots, CoinGecko onchain data, the -25 percent in 1h critical rule).',
  '- Then the proof: the two real CRITICAL alerts of 2026-12-05 02:10 UTC in the ledger, the USDC / JitoSOL reserve chart built from our own snapshots, and the exit-consequence table ($989.33 baseline vs $968.35 at the alert for a $1,000 sell).',
  '- Close on the published methodology and the live URL with the CoinGecko attribution.',
  '',
  'Raw frames: `frames/` (9 PNG screenshots). Capture driver: `work/drive.mjs` (with `work/state-log.json` recording the exact values read off the rendered pages). Assembly: `work/build.mjs`. Frozen data copy: `work/data-frozen/`.',
  '',
].join('\n');
fs.writeFileSync(path.join(ROOT, 'SCENES.md'), md);
console.log('SCENES.md written');
