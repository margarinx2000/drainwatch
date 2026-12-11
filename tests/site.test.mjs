// Front-end tests: the site library (site/assets/lib.js) driven by the
// exact data the Day-1 pipeline produces on its fixture dry-run — two
// snapshot cycles, the second showing DRAIN / SOL losing 31% of reserves.
// All expected numbers below are the pipeline's own fixture values.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { CoinGeckoClient } from '../src/coingecko.js';
import { runSnapshotCycle } from '../src/pipeline.js';
import { SnapshotStore } from '../src/store.js';
import { makeConfig, makeTempStore } from './helpers.mjs';
import {
  buildBoardModel,
  buildPoolHistory,
  boardRowHtml,
  alertCardHtml,
  lineChartSvg,
  fmtUsd,
  fmtPct,
  pageLink,
  dataBaseFromLocation,
} from '../site/assets/lib.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixturesDir = join(root, 'fixtures');
const T0 = Date.parse('2026-12-10T00:00:00Z');
const silent = { log() {}, warn() {} };

/** Run the two fixture cycles and return the store contents shaped like loadData's result. */
async function fixtureData() {
  const config = makeConfig();
  const { dir, store } = makeTempStore();
  const clientA = new CoinGeckoClient({ fixtureDir: fixturesDir });
  await runSnapshotCycle({ client: clientA, store, config, nowMs: T0, logger: silent, source: 'fixture' });
  const clientB = new CoinGeckoClient({ fixtureDir: join(fixturesDir, 'round2') });
  await runSnapshotCycle({
    client: clientB,
    store,
    config,
    nowMs: T0 + 61 * 60 * 1000,
    logger: silent,
    source: 'fixture',
  });
  const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));
  const rounds = index.rounds.map((e) =>
    JSON.parse(readFileSync(join(dir, 'snapshots', e.file), 'utf8')),
  );
  const alerts = store.loadAlerts();
  return { index, universe: store.loadUniverse(), alerts, rounds };
}

test('board model: draining pool ranks first with the pipeline numbers', async () => {
  const data = await fixtureData();
  const model = buildBoardModel(data);
  assert.equal(model.rows.length, 2);
  assert.equal(model.source, 'fixture');
  assert.equal(model.updatedAt, '2026-12-10T01:01:00.000Z');

  const [drain, calm] = model.rows;
  assert.equal(drain.pool.name, 'DRAIN / SOL');
  assert.equal(drain.pool.reserveUsd, 138000);
  assert.equal(drain.metrics.windows['1h'].drainPct, -31);
  assert.ok(Math.abs(drain.metrics.windows['1h'].oneSidednessPct - 17.25) < 1e-9);
  assert.equal(drain.metrics.windows['6h'], null, '6h window must be null: history too short');
  assert.equal(drain.lastAlert?.severity, 'critical');

  assert.equal(calm.pool.name, 'CALM / SOL');
  assert.equal(calm.metrics.windows['1h'].drainPct, -1);
  assert.equal(calm.lastAlert, null);
});

test('board row HTML carries the exact fixture values', async () => {
  const data = await fixtureData();
  const model = buildBoardModel(data);
  const html = boardRowHtml(model.rows[0], '');
  assert.ok(html.includes('DRAIN / SOL'));
  assert.ok(html.includes('$138,000'), 'current reserves');
  assert.ok(html.includes('-31.0%'), 'drain over 1h (and 30m)');
  assert.ok(html.includes('+17.2%'), 'one-sidedness at 1 decimal');
  assert.ok(html.includes('CRITICAL'));
  assert.ok(html.includes('pool.html?pool=pooLDra1n'), 'row links to the pool page');

  const calmHtml = boardRowHtml(model.rows[1], '');
  assert.ok(calmHtml.includes('-1.0%'));
  assert.ok(calmHtml.includes('STABLE'));
});

test('alert card HTML carries the exit-consequence numbers', async () => {
  const data = await fixtureData();
  assert.equal(data.alerts.length, 1);
  const html = alertCardHtml(data.alerts[0], '');
  assert.ok(html.includes('CRITICAL'));
  assert.ok(html.includes('-31.0%'));
  assert.ok(html.includes('-30.5%'), 'drain per hour');
  assert.ok(html.includes('$200,000'), 'baseline reserves');
  assert.ok(html.includes('$138,000'), 'reserves at trigger');
  // $1,000 sell: $990.10 at baseline vs $985.71 at the alert, -$4.38 difference.
  assert.ok(html.includes('$990.10'));
  assert.ok(html.includes('$985.71'));
  assert.ok(html.includes('-$4.38'));
  // $100 sell: $99.90 vs $99.86.
  assert.ok(html.includes('$99.90'));
  assert.ok(html.includes('$99.86'));
});

test('reserve chart SVG plots the two fixture snapshots', async () => {
  const data = await fixtureData();
  const history = buildPoolHistory(data.rounds, data.alerts[0].poolAddress);
  assert.equal(history.length, 2);
  const svg = lineChartSvg(history.map((h) => ({ ts: h.ts, value: h.reserveUsd })), { label: 'reserves' });
  assert.ok(svg.includes('last $138,000'));
  assert.ok(svg.includes('max $204,960'), 'padded axis max (200,000 + 8% of span)');
  assert.ok(svg.includes('min $133,040'), 'padded axis min (138,000 - 8% of span)');
  const path = svg.match(/<path d="([^"]+)"/)[1];
  const pts = [...path.matchAll(/[ML]([\d.]+),([\d.]+)/g)].map((m) => ({ x: +m[1], y: +m[2] }));
  assert.equal(pts.length, 2);
  assert.ok(pts[1].y > pts[0].y, 'reserves fell, so the second point sits lower on the chart');
});

test('formatting and link helpers', () => {
  assert.equal(fmtUsd(138000), '$138,000');
  assert.equal(fmtUsd(985.7142857), '$985.71');
  assert.equal(fmtUsd(-4.3847), '-$4.38');
  assert.equal(fmtUsd(null), 'n/a');
  assert.equal(fmtPct(-31), '-31.0%');
  assert.equal(fmtPct(17.249999999999993), '+17.2%', 'the fixture one-sidedness value');
  assert.equal(fmtPct(17.26), '+17.3%');
  assert.equal(fmtPct(null), 'n/a');
  assert.equal(dataBaseFromLocation(''), '../data/');
  assert.equal(dataBaseFromLocation('?data=../data/scratch/dry-run/'), '../data/scratch/dry-run/');
  assert.equal(
    pageLink('pool.html', '?data=../data/scratch/dry-run/', { pool: 'abc' }),
    'pool.html?data=..%2Fdata%2Fscratch%2Fdry-run%2F&pool=abc',
  );
  assert.equal(pageLink('alerts.html', ''), 'alerts.html');
});

test('implausible reserve figures are flagged and get no Drain Clock', async () => {
  const { reserveSanity, buildBoardModel: build } = await import('../site/assets/lib.js');
  assert.equal(reserveSanity({ reserveUsd: 550_000_000_000 }), 'implausible');
  assert.equal(reserveSanity({ reserveUsd: 1_000_000 }), 'ok');
  assert.equal(reserveSanity({ reserveUsd: null }), 'missing');
  const pool = { address: 'X', name: 'FAKE / SOL', dex: 'meteora', reserveUsd: 550e9,
    basePriceUsd: 1, quotePriceUsd: 1, baseReserveAmount: 1e11, quoteReserveAmount: 1e11,
    volumeUsd: { h24: 1 } };
  const model = build({ rounds: [{ fetchedAt: '2026-12-11T12:00:00Z', source: 'live', pools: [pool] }], alerts: [] });
  assert.equal(model.rows[0].sanity, 'implausible');
  assert.equal(model.rows[0].clock, null);
  assert.ok(boardRowHtml(model.rows[0], '').includes('untrusted figure'));
});
