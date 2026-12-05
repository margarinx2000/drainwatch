#!/usr/bin/env node
// DrainWatch snapshot runner — executes exactly ONE snapshot cycle and
// exits. A scheduler (cron, systemd timer, …) runs it every ~10 minutes.
//
//   node scripts/run-snapshot.mjs            one live cycle (needs API key)
//   node scripts/run-snapshot.mjs --once     same, explicit
//   node scripts/run-snapshot.mjs --dry-run  offline demo on fixtures:
//                                            two cycles 61 minutes apart
//                                            (fixture clock), the second
//                                            with a draining pool, so the
//                                            alert + exit-consequence path
//                                            runs end to end with no key
//                                            and no network. Output goes to
//                                            data/scratch/dry-run/.
//
// Example crontab line (NOT installed by this repo — install it where the
// API key environment lives):
//   */10 * * * * cd /path/to/drainwatch && /usr/bin/node scripts/run-snapshot.mjs >> data/scratch/snapshot.log 2>&1
//
// The CoinGecko API key is read from the environment / .env only
// (see .env.example). It is never printed by this script.

import { rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadConfig, loadDotEnv, PROJECT_ROOT } from '../src/config.js';
import { CoinGeckoClient } from '../src/coingecko.js';
import { SnapshotStore } from '../src/store.js';
import { runSnapshotCycle } from '../src/pipeline.js';

const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');

async function liveCycle() {
  loadDotEnv();
  const config = loadConfig();
  if (!config.apiKey) {
    console.error(
      'ERROR: COINGECKO_API_KEY is not set. Copy .env.example to .env and add your key, ' +
        'or run with --dry-run to try the pipeline on fixtures without a key.',
    );
    process.exit(2);
  }
  const client = new CoinGeckoClient({
    apiKey: config.apiKey,
    baseUrl: config.baseUrl,
    apiKeyHeader: config.apiKeyHeader,
  });
  const store = new SnapshotStore(config.dataDir);
  const summary = await runSnapshotCycle({ client, store, config, source: 'live' });
  console.log(
    `[done] round ${summary.roundId}: ${summary.poolsFetched} pools, ${summary.callsUsed} API calls, ${summary.alertsRaised.length} alert(s)`,
  );
}

async function dryRunCycles() {
  const config = loadConfig({ ...process.env, COINGECKO_API_KEY: '' });
  const dataDir = resolve(PROJECT_ROOT, 'data/scratch/dry-run');
  rmSync(dataDir, { recursive: true, force: true });
  config.dataDir = dataDir;
  const store = new SnapshotStore(dataDir);

  // Fixture clock: cycle A at T0, cycle B at T0 + 61 minutes so the 1h
  // drain window has a real baseline. Fixture pools' created_at values are
  // relative to this date.
  const t0 = Date.parse('2026-12-10T00:00:00Z');

  const clientA = new CoinGeckoClient({ fixtureDir: join(PROJECT_ROOT, 'fixtures') });
  const a = await runSnapshotCycle({ client: clientA, store, config, nowMs: t0, source: 'fixture' });
  console.log(`[dry-run] cycle A: ${a.poolsFetched} pools, ${a.alertsRaised.length} alert(s)`);

  const clientB = new CoinGeckoClient({ fixtureDir: join(PROJECT_ROOT, 'fixtures/round2') });
  const b = await runSnapshotCycle({
    client: clientB,
    store,
    config,
    nowMs: t0 + 61 * 60 * 1000,
    source: 'fixture',
  });
  console.log(`[dry-run] cycle B: ${b.poolsFetched} pools, ${b.alertsRaised.length} alert(s)`);
  for (const alert of b.alertsRaised) {
    const sell = alert.exitConsequence?.find((e) => e.sellUsd === 1000);
    console.log(
      `[dry-run] ALERT ${alert.poolName}: reserves ${alert.drainPct.toFixed(1)}% in ${alert.rule.window}, ` +
        `one-sidedness ${alert.oneSidednessPct?.toFixed(1)} pts, ` +
        (sell?.now ? `$1000 sell returns $${sell.now.usdOut.toFixed(2)} (was $${sell.then.usdOut.toFixed(2)})` : 'no exit data'),
    );
  }
  console.log(`[dry-run] data written to ${dataDir}`);
}

try {
  if (dryRun) await dryRunCycles();
  else await liveCycle();
} catch (err) {
  console.error(`ERROR: ${err.message}`);
  process.exit(1);
}
