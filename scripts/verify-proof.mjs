// Recompute every headline proof number from the published JSON alone.
// No API key, no network. Anyone judging DrainWatch can run:
//   node scripts/verify-proof.mjs
// and check the README/submission figures against the raw snapshots.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const index = JSON.parse(readFileSync(join(root, 'data/index.json'), 'utf8'));
const alerts = JSON.parse(readFileSync(join(root, 'data/alerts.json'), 'utf8'));
const rounds = index.rounds.map((e) =>
  JSON.parse(readFileSync(join(root, 'data/snapshots', e.file), 'utf8')));

const gaps = [];
for (let i = 1; i < rounds.length; i++) {
  const mins = (Date.parse(rounds[i].fetchedAt) - Date.parse(rounds[i - 1].fetchedAt)) / 60000;
  if (mins > 25) gaps.push({ after: rounds[i - 1].fetchedAt, minutes: Math.round(mins) });
}
// An alert is a clean catch when its baseline-to-trigger span has no
// snapshot gap over 25 minutes inside it.
const clean = alerts.filter((a) => {
  const t0 = Date.parse(a.baselineAt), t1 = Date.parse(a.triggeredAt);
  return !gaps.some((g) => Date.parse(g.after) >= t0 && Date.parse(g.after) < t1);
});
const implausible = rounds.at(-1).pools.filter((p) => p.reserveUsd > 5e9);

console.log(`Snapshot rounds published: ${rounds.length}`);
console.log(`First round: ${rounds[0].fetchedAt}  Latest: ${rounds.at(-1).fetchedAt}`);
console.log(`Pools in latest round: ${rounds.at(-1).pools.length}`);
console.log(`Alerts in ledger: ${alerts.length} (${alerts.filter((a) => a.severity === 'critical').length} critical)`);
console.log(`Clean catches (no snapshot gap inside baseline window): ${clean.length}`);
console.log(`Snapshot gaps over 25 min: ${gaps.length} (host restarts, disclosed)`);
console.log(`Implausible reserve figures in latest round (flagged on board): ${implausible.length}`);
console.log('\nLargest clean catches:');
for (const a of [...clean].sort((x, y) => x.drainPct - y.drainPct).slice(0, 5)) {
  console.log(`  ${a.poolName} (${a.dex}) ${a.drainPct.toFixed(1)}% in ${a.rule.window}, ` +
    `$${Math.round(a.baselineReserveUsd).toLocaleString('en-US')} -> ` +
    `$${Math.round(a.reserveUsdAtTrigger).toLocaleString('en-US')}, ${a.triggeredAt}`);
}
