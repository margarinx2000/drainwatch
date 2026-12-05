import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePoolAlert, pickFiredRule } from '../src/alerts.js';
import { makePool, makeConfig } from './helpers.mjs';

const T0 = Date.parse('2026-12-10T01:01:00Z');
const config = makeConfig();

function metricsWith(windows) {
  return { current: { reserveUsd: 138000 }, windows };
}

test('the 1h critical rule beats the 30m warning for the same drain', () => {
  const metrics = metricsWith({
    '30m': { drainPct: -31, drainPerHourPct: -62, oneSidednessPct: 10, baselineReserveUsd: 200000, baselineAt: 'x' },
    '1h': { drainPct: -31, drainPerHourPct: -31, oneSidednessPct: 17, baselineReserveUsd: 200000, baselineAt: 'x' },
    '6h': null,
  });
  const fired = pickFiredRule(metrics, config.alertRules);
  assert.equal(fired.rule.window, '1h');
  assert.equal(fired.rule.severity, 'critical');
});

test('no alert when drains are above thresholds', () => {
  const metrics = metricsWith({
    '30m': { drainPct: -5, drainPerHourPct: -10, oneSidednessPct: 1, baselineReserveUsd: 200000, baselineAt: 'x' },
    '1h': { drainPct: -9, drainPerHourPct: -9, oneSidednessPct: 1, baselineReserveUsd: 200000, baselineAt: 'x' },
    '6h': null,
  });
  const alert = evaluatePoolAlert({ pool: makePool(), metrics, alerts: [], config, nowMs: T0 });
  assert.equal(alert, null);
});

test('cooldown suppresses a repeat alert for the same drain', () => {
  const metrics = metricsWith({
    '30m': null,
    '1h': { drainPct: -27, drainPerHourPct: -27, oneSidednessPct: 5, baselineReserveUsd: 190000, baselineAt: 'x' },
    '6h': null,
  });
  const prior = [
    {
      poolAddress: 'pool-1',
      triggeredAt: new Date(T0 - 30 * 60000).toISOString(),
      drainPct: -26,
    },
  ];
  // Drain deepened by only 1 point: still the same episode, suppressed.
  assert.equal(evaluatePoolAlert({ pool: makePool(), metrics, alerts: prior, config, nowMs: T0 }), null);
});

test('a deepening drain re-alerts inside the cooldown', () => {
  const metrics = metricsWith({
    '30m': null,
    '1h': { drainPct: -41, drainPerHourPct: -41, oneSidednessPct: 9, baselineReserveUsd: 200000, baselineAt: 'x' },
    '6h': null,
  });
  const prior = [
    {
      poolAddress: 'pool-1',
      triggeredAt: new Date(T0 - 30 * 60000).toISOString(),
      drainPct: -26,
    },
  ];
  const alert = evaluatePoolAlert({ pool: makePool(), metrics, alerts: prior, config, nowMs: T0 });
  assert.ok(alert);
  assert.equal(alert.drainPct, -41);
  assert.equal(alert.severity, 'critical');
});

test('an alert after the cooldown fires normally', () => {
  const metrics = metricsWith({
    '30m': null,
    '1h': { drainPct: -27, drainPerHourPct: -27, oneSidednessPct: 5, baselineReserveUsd: 190000, baselineAt: 'x' },
    '6h': null,
  });
  const prior = [
    {
      poolAddress: 'pool-1',
      triggeredAt: new Date(T0 - 7 * 3600000).toISOString(),
      drainPct: -26,
    },
  ];
  const alert = evaluatePoolAlert({ pool: makePool(), metrics, alerts: prior, config, nowMs: T0 });
  assert.ok(alert);
  assert.equal(alert.poolAddress, 'pool-1');
});
