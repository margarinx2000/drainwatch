// Drain metrics over a pool's snapshot history.
//
// Drain velocity: percentage change of total reserves (USD) over a window
// (30m / 1h / 6h), computed between our own snapshots. The baseline for a
// window is the latest snapshot at or before (now - window); if the history
// does not reach back that far, the window reports null (never a guess).
//
// One-sidedness: how unevenly the two sides of the pool moved over the
// window. Side reserves are the derived amounts stored on each pool record
// (constant-product balance assumption). We report
//   oneSidednessPct = baseChangePct - quoteChangePct
// A strongly positive value means the base (token) side piled up while the
// quote side (SOL / stablecoin — the money) left: the classic sell-off /
// rug signature. A drain where both sides fall together (an LP pulling
// their position) shows one-sidedness near zero and is visible in the raw
// drain velocity instead.

function pctChange(from, to) {
  if (from === null || from === undefined || to === null || to === undefined || from === 0) return null;
  return ((to - from) / from) * 100;
}

/** Latest history point at or before targetMs, or null. */
export function baselineAt(history, targetMs) {
  let best = null;
  for (const point of history) {
    if (point.ts <= targetMs && (best === null || point.ts > best.ts)) best = point;
  }
  return best;
}

/**
 * Compute drain metrics for one pool.
 * history: series from SnapshotStore.getPoolHistory (oldest first), whose
 * last point is the current snapshot. windows: config.windows.
 * Returns { current, windows: { '30m': {...}|null, '1h': ..., '6h': ... } }
 * where each window entry is
 * { drainPct, drainPerHourPct, elapsedSeconds,
 *   baseChangePct, quoteChangePct, oneSidednessPct,
 *   baselineAt, baselineReserveUsd }.
 */
export function computeDrainMetrics(history, windows, nowMs = Date.now()) {
  const result = { current: null, windows: {} };
  if (!history || history.length === 0) return result;
  const current = history[history.length - 1];
  result.current = current;

  for (const w of windows) {
    const baseline = baselineAt(history, nowMs - w.seconds * 1000);
    if (!baseline || baseline.ts === current.ts) {
      result.windows[w.id] = null;
      continue;
    }
    const elapsedSeconds = (current.ts - baseline.ts) / 1000;
    const drainPct = pctChange(baseline.reserveUsd, current.reserveUsd);
    const baseChangePct = pctChange(baseline.baseReserveAmount, current.baseReserveAmount);
    const quoteChangePct = pctChange(baseline.quoteReserveAmount, current.quoteReserveAmount);
    result.windows[w.id] = {
      drainPct,
      drainPerHourPct: drainPct === null || elapsedSeconds === 0 ? null : drainPct / (elapsedSeconds / 3600),
      elapsedSeconds,
      baseChangePct,
      quoteChangePct,
      oneSidednessPct:
        baseChangePct === null || quoteChangePct === null ? null : baseChangePct - quoteChangePct,
      baselineAt: baseline.fetchedAt,
      baselineReserveUsd: baseline.reserveUsd,
    };
  }
  return result;
}
