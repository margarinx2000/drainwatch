// Alert rules: turn drain metrics into alert-ledger entries.
//
// A rule fires when a window's drainPct is at or below its (negative)
// threshold. Rules are evaluated in config order and the single most
// severe matching rule wins (critical before warning; within a severity,
// the largest absolute drain). A per-pool cooldown suppresses repeat
// alerts for the same drain: a pool inside its cooldown re-alerts only if
// the drain has deepened by config.alertDeepenPct additional points past
// the drain recorded on its last alert.

const SEVERITY_RANK = { warning: 1, critical: 2 };

export function pickFiredRule(metrics, rules) {
  let best = null;
  for (const rule of rules) {
    const w = metrics?.windows?.[rule.window];
    if (!w || w.drainPct === null || w.drainPct > rule.thresholdPct) continue;
    const candidate = { rule, windowMetrics: w };
    if (
      !best ||
      SEVERITY_RANK[rule.severity] > SEVERITY_RANK[best.rule.severity] ||
      (SEVERITY_RANK[rule.severity] === SEVERITY_RANK[best.rule.severity] &&
        Math.abs(w.drainPct) > Math.abs(best.windowMetrics.drainPct))
    ) {
      best = candidate;
    }
  }
  return best;
}

export function isInCooldown(poolAddress, alerts, nowMs, cooldownMs) {
  let last = null;
  for (const a of alerts) {
    if (a.poolAddress === poolAddress && (!last || Date.parse(a.triggeredAt) > Date.parse(last.triggeredAt))) {
      last = a;
    }
  }
  if (!last) return { inCooldown: false, last: null };
  return { inCooldown: nowMs - Date.parse(last.triggeredAt) < cooldownMs, last };
}

/**
 * Evaluate one pool. Returns an alert object (without exit consequences —
 * the pipeline attaches those) or null.
 */
export function evaluatePoolAlert({ pool, metrics, alerts, config, nowMs }) {
  const fired = pickFiredRule(metrics, config.alertRules);
  if (!fired) return null;
  const { rule, windowMetrics } = fired;

  const { inCooldown, last } = isInCooldown(pool.address, alerts, nowMs, config.alertCooldownMs);
  if (inCooldown) {
    const deepened =
      last.drainPct !== null &&
      last.drainPct !== undefined &&
      windowMetrics.drainPct <= last.drainPct - config.alertDeepenPct;
    if (!deepened) return null;
  }

  return {
    poolAddress: pool.address,
    poolName: pool.name,
    dex: pool.dex,
    baseToken: pool.baseToken ? { address: pool.baseToken.address, symbol: pool.baseToken.symbol } : null,
    quoteToken: pool.quoteToken ? { address: pool.quoteToken.address, symbol: pool.quoteToken.symbol } : null,
    triggeredAt: new Date(nowMs).toISOString(),
    rule: { window: rule.window, thresholdPct: rule.thresholdPct, severity: rule.severity },
    severity: rule.severity,
    drainPct: windowMetrics.drainPct,
    drainPerHourPct: windowMetrics.drainPerHourPct,
    oneSidednessPct: windowMetrics.oneSidednessPct,
    reserveUsdAtTrigger: metrics.current?.reserveUsd ?? null,
    baselineReserveUsd: windowMetrics.baselineReserveUsd,
    baselineAt: windowMetrics.baselineAt,
    exitConsequence: null, // filled in by the pipeline
  };
}
