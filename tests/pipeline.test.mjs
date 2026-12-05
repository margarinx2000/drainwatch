import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CoinGeckoClient } from '../src/coingecko.js';
import { selectUniverse } from '../src/universe.js';
import { runSnapshotCycle } from '../src/pipeline.js';
import { makeConfig, makeTempStore } from './helpers.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixturesDir = join(root, 'fixtures');
const round2Dir = join(fixturesDir, 'round2');
const T0 = Date.parse('2026-12-10T00:00:00Z');
const silent = { log() {}, warn() {} };

test('universe selection applies the age and floor filters client-side', async () => {
  const config = makeConfig();
  const client = new CoinGeckoClient({ fixtureDir: fixturesDir });
  const { pools } = await selectUniverse(client, config, { nowMs: T0, logger: silent });
  const names = pools.map((p) => p.name).sort();
  // YOUNG / SOL is in the megafilter fixture but is only 6h old at T0:
  // the client-side age re-check must drop it.
  assert.deepEqual(names, ['CALM / SOL', 'DRAIN / SOL']);
});

test('two fixture cycles: the draining pool alerts with an exit consequence', async () => {
  const config = makeConfig();
  const { store } = makeTempStore();

  const clientA = new CoinGeckoClient({ fixtureDir: fixturesDir });
  const a = await runSnapshotCycle({ client: clientA, store, config, nowMs: T0, logger: silent, source: 'fixture' });
  assert.equal(a.poolsFetched, 2);
  assert.equal(a.alertsRaised.length, 0);

  const clientB = new CoinGeckoClient({ fixtureDir: round2Dir });
  const b = await runSnapshotCycle({
    client: clientB,
    store,
    config,
    nowMs: T0 + 61 * 60 * 1000,
    logger: silent,
    source: 'fixture',
  });
  assert.equal(b.poolsFetched, 2);
  assert.equal(b.alertsRaised.length, 1);

  const alert = b.alertsRaised[0];
  assert.equal(alert.poolName, 'DRAIN / SOL');
  assert.equal(alert.severity, 'critical');
  assert.equal(alert.rule.window, '1h');
  assert.ok(Math.abs(alert.drainPct - -31) < 1e-9);
  assert.ok(Math.abs(alert.oneSidednessPct - 17.25) < 1e-9);
  assert.equal(alert.reserveUsdAtTrigger, 138000);
  assert.equal(alert.baselineReserveUsd, 200000);

  const sell = alert.exitConsequence.find((e) => e.sellUsd === 1000);
  assert.ok(sell.then && sell.now);
  assert.ok(sell.now.usdOut < sell.then.usdOut, 'exit value must fall as the pool drains');

  const ledger = store.loadAlerts();
  assert.equal(ledger.length, 1);
  assert.equal(ledger[0].poolAddress, alert.poolAddress);

  // A third identical cycle inside the cooldown raises nothing new.
  const clientC = new CoinGeckoClient({ fixtureDir: round2Dir });
  const c = await runSnapshotCycle({
    client: clientC,
    store,
    config,
    nowMs: T0 + 71 * 60 * 1000,
    logger: silent,
    source: 'fixture',
  });
  assert.equal(c.alertsRaised.length, 0);
});
