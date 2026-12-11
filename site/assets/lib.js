// DrainWatch front-end library: data loading, drain metrics, formatting,
// HTML builders and the SVG reserve chart.
//
// This module is deliberately pure (no DOM access except in loadData's
// fetch) so the exact same code that renders the site can be unit-tested
// in Node against the pipeline's fixture output. The metrics functions
// are a faithful port of src/metrics.js — same baseline rule (latest
// snapshot at or before now - window), same null-when-too-short rule,
// same one-sidedness definition. If the pipeline's math changes, change
// both places and keep tests/site.test.mjs green.

export const WINDOWS = [
  { id: '30m', seconds: 30 * 60 },
  { id: '1h', seconds: 60 * 60 },
  { id: '6h', seconds: 6 * 60 * 60 },
];

export const ALERT_RULES = [
  { window: '1h', thresholdPct: -25, severity: 'critical' },
  { window: '30m', thresholdPct: -15, severity: 'warning' },
  { window: '6h', thresholdPct: -40, severity: 'critical' },
];

// Data-quality guard. A handful of upstream pool records report reserve
// figures larger than the whole Solana DEX market (virtual CLMM reserves
// and outright bad records, e.g. a $550B pool on 11 Dec 2026). Showing
// that number as fact would destroy trust in every other number on the
// board, so implausible reserves are flagged as reported-but-untrusted
// and never feed the Drain Clock. The raw value stays in the published
// JSON; nothing is hidden, it is labelled.
export const RESERVE_PLAUSIBLE_MAX_USD = 5_000_000_000;
export function reserveSanity(pool) {
  const r = pool?.reserveUsd;
  if (r === null || r === undefined || Number.isNaN(r) || r <= 0) return 'missing';
  return r > RESERVE_PLAUSIBLE_MAX_USD ? 'implausible' : 'ok';
}

// ---------------------------------------------------------------- metrics

function pctChange(from, to) {
  if (from === null || from === undefined || to === null || to === undefined || from === 0) return null;
  return ((to - from) / from) * 100;
}

export function baselineAt(history, targetMs) {
  let best = null;
  for (const point of history) {
    if (point.ts <= targetMs && (best === null || point.ts > best.ts)) best = point;
  }
  return best;
}

/**
 * Port of src/metrics.js computeDrainMetrics.
 * history: [{ ts, fetchedAt, reserveUsd, baseReserveAmount,
 *             quoteReserveAmount, pool }] oldest first.
 */
export function computeDrainMetrics(history, windows = WINDOWS, nowMs) {
  const result = { current: null, windows: {} };
  if (!history || history.length === 0) return result;
  const current = history[history.length - 1];
  result.current = current;
  const now = nowMs ?? current.ts;

  for (const w of windows) {
    const baseline = baselineAt(history, now - w.seconds * 1000);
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

/** Time series for one pool across rounds — mirrors SnapshotStore.getPoolHistory. */
export function buildPoolHistory(rounds, poolAddress) {
  const series = [];
  for (const round of rounds) {
    const pool = round.pools.find((p) => p.address === poolAddress);
    if (!pool) continue;
    series.push({
      ts: Date.parse(round.fetchedAt),
      fetchedAt: round.fetchedAt,
      reserveUsd: pool.reserveUsd,
      basePriceUsd: pool.basePriceUsd,
      quotePriceUsd: pool.quotePriceUsd,
      baseReserveAmount: pool.baseReserveAmount,
      quoteReserveAmount: pool.quoteReserveAmount,
      pool,
    });
  }
  return series.sort((a, b) => a.ts - b.ts);
}

// ------------------------------------------------------------------- data

/**
 * Load the published snapshot data from a data directory (the pipeline's
 * data/ or any directory with the same layout: index.json, universe.json,
 * alerts.json, snapshots/round-<id>.json). Fetches the most recent
 * `maxRounds` rounds so a long live history stays bounded.
 */
export async function loadData(base, { maxRounds = 288 } = {}) {
  const b = base.endsWith('/') ? base : base + '/';
  const getJson = async (path) => {
    const res = await fetch(b + path);
    if (!res.ok) throw new Error(`Failed to load ${path}: HTTP ${res.status}`);
    return res.json();
  };
  const [index, universe, alerts] = await Promise.all([
    getJson('index.json'),
    getJson('universe.json').catch(() => null),
    getJson('alerts.json').catch(() => []),
  ]);
  const entries = [...(index.rounds ?? [])].slice(-maxRounds);
  const rounds = [];
  for (const entry of entries) {
    rounds.push(await getJson('snapshots/' + entry.file));
  }
  rounds.sort((a, c) => a.fetchedAt.localeCompare(c.fetchedAt));
  return { index, universe, alerts: alerts ?? [], rounds };
}

/** Resolve the data base from the page URL: ?data=<path> wins, else ../data/ */
export function dataBaseFromLocation(search = '') {
  const params = new URLSearchParams(search);
  return params.get('data') || '../data/';
}

/** Build a link to another site page, propagating ?data= when non-default. */
export function pageLink(page, search = '', extra = {}) {
  const params = new URLSearchParams(search);
  const out = new URLSearchParams();
  const data = params.get('data');
  if (data) out.set('data', data);
  for (const [k, v] of Object.entries(extra)) out.set(k, v);
  const qs = out.toString();
  return qs ? `${page}?${qs}` : page;
}

// --------------------------------------------------------------- board model

/**
 * Build the Drain Board model: one row per pool in the latest round, with
 * drain metrics computed against "now" = the latest round's timestamp
 * (so recorded/demo data renders exactly as it did when it was live).
 * Rows are ranked by worst (most negative) drain across available windows.
 */
export function buildBoardModel({ rounds, alerts }) {
  if (!rounds || rounds.length === 0) return { updatedAt: null, source: null, rows: [] };
  const latest = rounds[rounds.length - 1];
  const nowMs = Date.parse(latest.fetchedAt);
  const alertsByPool = new Map();
  for (const alert of alerts ?? []) {
    if (!alertsByPool.has(alert.poolAddress)) alertsByPool.set(alert.poolAddress, []);
    alertsByPool.get(alert.poolAddress).push(alert);
  }

  const rows = latest.pools.map((pool) => {
    const history = buildPoolHistory(rounds, pool.address);
    const metrics = computeDrainMetrics(history, WINDOWS, nowMs);
    const drains = Object.values(metrics.windows)
      .filter((w) => w && w.drainPct !== null)
      .map((w) => w.drainPct);
    const worstDrainPct = drains.length ? Math.min(...drains) : null;
    const poolAlerts = (alertsByPool.get(pool.address) ?? []).sort((a, c) =>
      c.triggeredAt.localeCompare(a.triggeredAt),
    );
    return {
      pool,
      sanity: reserveSanity(pool),
      clock: reserveSanity(pool) === 'ok' ? drainClock(pool, metrics, 1000) : null,
      metrics,
      worstDrainPct,
      alerts: poolAlerts,
      lastAlert: poolAlerts[0] ?? null,
    };
  });

  rows.sort((a, b) => {
    const av = a.worstDrainPct ?? Infinity;
    const bv = b.worstDrainPct ?? Infinity;
    if (av !== bv) return av - bv;
    return (b.pool.reserveUsd ?? 0) - (a.pool.reserveUsd ?? 0);
  });

  return { updatedAt: latest.fetchedAt, source: latest.source, rows };
}

export function rowStatus(row) {
  if (row.lastAlert) return { kind: row.lastAlert.severity, label: row.lastAlert.severity.toUpperCase() };
  if (row.worstDrainPct !== null && row.worstDrainPct <= -10) return { kind: 'warning', label: 'DRAINING' };
  if (row.worstDrainPct === null) return { kind: 'nodata', label: 'NO HISTORY' };
  return { kind: 'ok', label: 'STABLE' };
}

// -------------------------------------------------------------- formatting

export function fmtUsd(value, { decimals } = {}) {
  if (value === null || value === undefined || Number.isNaN(value)) return 'n/a';
  const dp = decimals ?? (Math.abs(value) >= 1000 ? 0 : 2);
  return (
    (value < 0 ? '-$' : '$') +
    Math.abs(value).toLocaleString('en-US', {
      minimumFractionDigits: dp,
      maximumFractionDigits: dp,
    })
  );
}

export function fmtPct(value, { digits = 1 } = {}) {
  if (value === null || value === undefined || Number.isNaN(value)) return 'n/a';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(digits)}%`;
}

export function fmtAmount(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return 'n/a';
  return value.toLocaleString('en-US', { maximumFractionDigits: 4 });
}

/** "2026-12-10T01:01:00.000Z" -> "2026-12-10 01:01 UTC" */
export function fmtTime(iso) {
  if (!iso) return 'n/a';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} UTC`;
}

export function shortAddr(address) {
  if (!address) return '';
  return address.length > 14 ? `${address.slice(0, 6)}...${address.slice(-4)}` : address;
}

export function esc(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function drainClass(pct) {
  if (pct === null || pct === undefined) return 'na';
  if (pct <= -25) return 'crit';
  if (pct <= -10) return 'warn';
  if (pct < 0) return 'down';
  return 'up';
}

// ------------------------------------------------------------ HTML builders

export function boardRowHtml(row, search = '') {
  const p = row.pool;
  const w = row.metrics.windows;
  const status = rowStatus(row);
  const link = pageLink('pool.html', search, { pool: p.address });
  const cell = (win) =>
    `<td class="num ${drainClass(win?.drainPct)}">${win ? fmtPct(win.drainPct) : 'n/a'}</td>`;
  return `<tr>
    <td><a class="pool-link" href="${link}">${esc(p.name)}</a>
      <div class="sub">${esc(shortAddr(p.address))}</div></td>
    <td>${esc(p.dex)}</td>
    <td class="num">${row.sanity === 'implausible'
      ? `<span title="Upstream reports ${fmtUsd(p.reserveUsd)}; larger than the Solana DEX market, treated as bad data and excluded from the Drain Clock">untrusted figure</span>`
      : fmtUsd(p.reserveUsd)}</td>
    ${cell(w['30m'])}
    ${cell(w['1h'])}
    ${cell(w['6h'])}
    <td class="num">${w['1h'] ? fmtPct(w['1h'].oneSidednessPct) : 'n/a'}</td>
    <td class="num">${fmtUsd(p.basePriceUsd, { decimals: p.basePriceUsd < 1 ? 4 : 2 })}</td>
    <td class="num">${fmtUsd(p.volumeUsd?.h24)}</td>
    <td class="num ${row.clock?.state === 'trapped' || row.clock?.state === 'closing' ? 'crit' : ''}">${fmtClock(row.clock)}</td>
    <td><span class="chip ${status.kind}">${status.label}</span></td>
  </tr>`;
}

export function exitTableHtml(alert) {
  const rows = (alert.exitConsequence ?? [])
    .map((e) => {
      const deltaCls = e.deltaUsd < 0 ? 'crit' : 'up';
      return `<tr>
        <td class="num">${fmtUsd(e.sellUsd)}</td>
        <td class="num">${fmtUsd(e.then.usdOut)}</td>
        <td class="num">${fmtUsd(e.now.usdOut)}</td>
        <td class="num ${deltaCls}">${fmtUsd(e.deltaUsd)} (${fmtPct(e.deltaPct, { digits: 2 })})</td>
        <td class="num">${fmtPct(e.then.shortfallPct, { digits: 2 })}</td>
        <td class="num">${fmtPct(e.now.shortfallPct, { digits: 2 })}</td>
      </tr>`;
    })
    .join('\n');
  const small = (alert.exitConsequence ?? [])[0];
  const held = small && small.then.effectivePriceUsd > 0
    ? 1000 * (small.now.effectivePriceUsd / small.then.effectivePriceUsd)
    : null;
  const heldLine = held !== null
    ? `<p class="held-line">A holder position worth <strong>$1,000</strong> at the baseline
       was worth about <strong class="${held < 1000 ? 'crit' : 'up'}">${fmtUsd(held)}</strong>
       at the alert, same token amount, before exit slippage. The table below is the
       separate slippage cost of selling a fixed dollar amount.</p>`
    : '';
  return `${heldLine}<table class="exit-table">
    <thead><tr><th>Sell</th><th>Returned at baseline</th><th>Returned at alert</th>
    <th>Difference</th><th>Shortfall then</th><th>Shortfall now</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="note">Exit figures use constant-product math on the pool's reserves,
  pre-fee, identical method for both moments. Baseline: ${fmtTime(alert.baselineAt)}.</p>`;
}

export function alertCardHtml(alert, search = '') {
  const link = pageLink('pool.html', search, { pool: alert.poolAddress });
  return `<article class="alert-card ${esc(alert.severity)}">
    <header>
      <span class="chip ${esc(alert.severity)}">${esc(alert.severity.toUpperCase())}</span>
      <a class="pool-link" href="${link}">${esc(alert.poolName)}</a>
      <span class="sub">${esc(alert.dex)} &middot; ${fmtTime(alert.triggeredAt)}</span>
    </header>
    <div class="alert-stats">
      <div><span class="k">Rule</span><span class="v">reserves ${fmtPct(alert.rule.thresholdPct, { digits: 0 })} in ${esc(alert.rule.window)}</span></div>
      <div><span class="k">Drain</span><span class="v crit">${fmtPct(alert.drainPct)} (${fmtPct(alert.drainPerHourPct)}/h)</span></div>
      <div><span class="k">One-sidedness</span><span class="v">${fmtPct(alert.oneSidednessPct)}</span>
      <span class="sub">${alert.oneSidednessPct > 0 ? 'the money side left faster than the token side' : 'both sides left together'}</span></div>
      <div><span class="k">Reserves</span><span class="v">${fmtUsd(alert.baselineReserveUsd)} &rarr; ${fmtUsd(alert.reserveUsdAtTrigger)}</span></div>
    </div>
    <h4>Exit consequence</h4>
    ${exitTableHtml(alert)}
  </article>`;
}

// ------------------------------------------------------------ SVG charting

/**
 * Deterministic SVG line chart for a numeric series.
 * points: [{ ts, value }] oldest first. Returns an SVG string with the
 * line, end dots, min/max labels and first/last time labels.
 */
export function lineChartSvg(points, { width = 720, height = 220, label = 'value', stroke = '#e5484d', format = fmtUsd } = {}) {
  const padL = 8;
  const padR = 8;
  const padT = 22;
  const padB = 26;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  if (!points || points.length === 0) {
    return `<svg viewBox="0 0 ${width} ${height}" class="chart" role="img" aria-label="${esc(label)}: no data"><text x="${padL}" y="${padT}" class="chart-na">No data yet</text></svg>`;
  }
  const values = points.map((p) => p.value).filter((v) => v !== null && v !== undefined);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) {
    min *= 0.95;
    max *= 1.05;
  }
  const span = max - min;
  min -= span * 0.08;
  max += span * 0.08;
  const t0 = points[0].ts;
  const t1 = points[points.length - 1].ts;
  const tSpan = Math.max(1, t1 - t0);
  const x = (ts) => padL + ((ts - t0) / tSpan) * innerW;
  const y = (v) => padT + (1 - (v - min) / (max - min)) * innerH;

  const line = points
    .filter((p) => p.value !== null && p.value !== undefined)
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.ts).toFixed(1)},${y(p.value).toFixed(1)}`)
    .join(' ');
  const dots = points
    .filter((p) => p.value !== null && p.value !== undefined)
    .map((p) => `<circle cx="${x(p.ts).toFixed(1)}" cy="${y(p.value).toFixed(1)}" r="3" class="chart-dot" />`)
    .join('');
  const grid = [0.25, 0.5, 0.75]
    .map((f) => {
      const gy = padT + f * innerH;
      return `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${width - padR}" y2="${gy.toFixed(1)}" class="chart-grid" />`;
    })
    .join('');
  const first = points[0];
  const last = points[points.length - 1];
  return `<svg viewBox="0 0 ${width} ${height}" class="chart" role="img" aria-label="${esc(label)}">
    ${grid}
    <path d="${line}" fill="none" stroke="${stroke}" stroke-width="2" />
    ${dots}
    <text x="${padL}" y="14" class="chart-max">max ${format(max)}</text>
    <text x="${padL}" y="${height - 20}" class="chart-min">min ${format(min)}</text>
    <text x="${width - padR}" y="14" text-anchor="end" class="chart-last">last ${format(last.value)}</text>
    <text x="${width - padR}" y="${height - 8}" text-anchor="end" class="chart-time">${fmtTime(new Date(last.ts).toISOString())}</text>
    <text x="${padL}" y="${height - 8}" class="chart-time">${fmtTime(new Date(first.ts).toISOString())}</text>
  </svg>`;
}

/** Two-series chart (base vs quote side amounts) sharing one scale per series is
 * misleading, so this renders two stacked mini-panels in one SVG string. */
export function sideChartsSvg(history) {
  const base = history.map((h) => ({ ts: h.ts, value: h.baseReserveAmount }));
  const quote = history.map((h) => ({ ts: h.ts, value: h.quoteReserveAmount }));
  return (
    `<h4>Base side (token amount)</h4>` +
    lineChartSvg(base, { height: 150, label: 'base side reserve amount', stroke: '#8e6fd8', format: fmtAmount }) +
    `<h4>Quote side (money amount)</h4>` +
    lineChartSvg(quote, { height: 150, label: 'quote side reserve amount', stroke: '#30a46c', format: fmtAmount })
  );
}

// ------------------------------------------------------------ drain clock
// The Drain Clock: monitors tell you reserves fell. Holders need the
// opposite number, how long they still have. From the pool's own recent
// drain rate we extrapolate exponential reserve decay and compute the
// minutes until exiting a given position stops being cheap: the moment
// constant-product slippage on that sell crosses 5%. Both pool sides are
// scaled down together at the observed rate, price held constant, so the
// clock isolates liquidity loss from price moves. It is an extrapolation,
// labelled as one everywhere it renders, never a prediction.

export function simulateSellUsd(pool, sellUsd, reserveScale = 1) {
  const X = pool?.baseReserveAmount * reserveScale;
  const Y = pool?.quoteReserveAmount * reserveScale;
  if (!X || !Y || !pool.basePriceUsd || !pool.quotePriceUsd || sellUsd <= 0) return null;
  const dx = sellUsd / pool.basePriceUsd;
  const dy = (Y * dx) / (X + dx);
  const usdOut = dy * pool.quotePriceUsd;
  return { usdOut, shortfallPct: ((sellUsd - usdOut) / sellUsd) * 100 };
}

export function drainClock(pool, metrics, positionUsd = 1000) {
  const rates = ['30m', '1h', '6h']
    .map((id) => metrics?.windows?.[id]?.drainPerHourPct)
    .filter((r) => r !== null && r !== undefined && r < 0);
  const now = simulateSellUsd(pool, positionUsd, 1);
  if (!now) return null;
  if (now.shortfallPct >= 5) {
    return { state: 'trapped', minutesLeft: 0, ratePerHourPct: rates.length ? Math.min(...rates) : null, shortfallNowPct: now.shortfallPct, positionUsd };
  }
  if (!rates.length) {
    return { state: 'stable', minutesLeft: null, ratePerHourPct: null, shortfallNowPct: now.shortfallPct, positionUsd };
  }
  const ratePerHourPct = Math.min(...rates); // fastest recent drain, conservative
  const decayPerHour = Math.min(0.99, -ratePerHourPct / 100);
  // Reserve scale at which slippage crosses 5%: binary search on scale.
  let lo = 0.0001, hi = 1;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    const s = simulateSellUsd(pool, positionUsd, mid);
    if (s.shortfallPct >= 5) lo = mid; else hi = mid;
  }
  const trapScale = (lo + hi) / 2;
  const hours = Math.log(trapScale) / Math.log(1 - decayPerHour);
  return {
    state: hours <= 1 ? 'closing' : 'open',
    minutesLeft: Math.round(hours * 60),
    ratePerHourPct,
    shortfallNowPct: now.shortfallPct,
    positionUsd,
  };
}

export function fmtClock(clock) {
  if (!clock) return 'n/a';
  if (clock.state === 'trapped') return 'exit already costly';
  if (clock.state === 'stable') return 'no drain clock';
  const m = clock.minutesLeft;
  if (m < 60) return `${m} min to exit`;
  if (m < 60 * 48) return `${(m / 60).toFixed(1)} h to exit`;
  return `${Math.round(m / 1440)} d to exit`;
}
