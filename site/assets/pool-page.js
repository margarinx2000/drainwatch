import {
  loadData,
  dataBaseFromLocation,
  pageLink,
  buildPoolHistory,
  computeDrainMetrics,
  WINDOWS,
  lineChartSvg,
  sideChartsSvg,
  alertCardHtml,
  fmtUsd,
  fmtPct,
  fmtAmount,
  fmtTime,
  esc,
  drainClock,
  fmtClock,
  reserveSanity,
} from './lib.js';

const search = window.location.search;
const params = new URLSearchParams(search);
const address = params.get('pool');
const content = document.getElementById('content');
const banner = document.getElementById('banner');
document.getElementById('nav-board').href = pageLink('index.html', search);
document.getElementById('nav-alerts').href = pageLink('alerts.html', search);

try {
  if (!address) throw new Error('No pool address given (?pool=<address>).');
  const data = await loadData(dataBaseFromLocation(search));
  const latest = data.rounds[data.rounds.length - 1];
  if (latest?.source === 'fixture') {
    banner.innerHTML = `<div class="demo-banner">Demo data: recorded fixture snapshots,
      shaped like the real CoinGecko API responses.</div>`;
  }

  const history = buildPoolHistory(data.rounds, address);
  if (history.length === 0) throw new Error(`Pool ${address} is not in the stored snapshot history.`);
  const current = history[history.length - 1];
  const pool = current.pool;
  const nowMs = Date.parse(latest.fetchedAt);
  const metrics = computeDrainMetrics(history, WINDOWS, nowMs);
  const poolAlerts = data.alerts
    .filter((a) => a.poolAddress === address)
    .sort((a, b) => b.triggeredAt.localeCompare(a.triggeredAt));

  document.title = `DrainWatch — ${pool.name}`;

  const windowRows = WINDOWS.map((w) => {
    const m = metrics.windows[w.id];
    if (!m) return `<tr><td>${w.id}</td><td class="num na" colspan="5">history does not reach back across this window yet</td></tr>`;
    return `<tr>
      <td>${w.id}</td>
      <td class="num">${fmtPct(m.drainPct)}</td>
      <td class="num">${fmtPct(m.drainPerHourPct)}</td>
      <td class="num">${fmtPct(m.baseChangePct)}</td>
      <td class="num">${fmtPct(m.quoteChangePct)}</td>
      <td class="num">${fmtPct(m.oneSidednessPct)}</td>
    </tr>`;
  }).join('\n');

  const reservePoints = history.map((h) => ({ ts: h.ts, value: h.reserveUsd }));

  content.innerHTML = `
  <section class="panel">
    <h3>${esc(pool.name)} <span class="sub">on ${esc(pool.dex)} &middot; Solana</span></h3>
    <p class="sub">Pool <span class="mono">${esc(pool.address)}</span><br />
    Base ${esc(pool.baseToken.symbol)} <span class="mono">${esc(pool.baseToken.address)}</span> &middot;
    Quote ${esc(pool.quoteToken.symbol)} <span class="mono">${esc(pool.quoteToken.address)}</span><br />
    Pool created ${fmtTime(pool.createdAt)} &middot;
    <a href="https://www.geckoterminal.com/solana/pools/${encodeURIComponent(pool.address)}" rel="noopener">View on GeckoTerminal</a></p>
    <div class="alert-stats">
      <div><span class="k">Reserves now</span><span class="v">${fmtUsd(pool.reserveUsd)}</span></div>
      <div><span class="k">Base price</span><span class="v">${fmtUsd(pool.basePriceUsd, { decimals: pool.basePriceUsd < 1 ? 4 : 2 })}</span></div>
      <div><span class="k">Quote price</span><span class="v">${fmtUsd(pool.quotePriceUsd)}</span></div>
      <div><span class="k">Volume 24h</span><span class="v">${fmtUsd(pool.volumeUsd?.h24)}</span></div>
      <div><span class="k">Price change 1h</span><span class="v">${fmtPct(pool.priceChangePct?.h1)}</span></div>
      <div><span class="k">Snapshots</span><span class="v">${history.length}</span></div>
    </div>
  </section>

  <section class="panel">
    <h3>Reserve history (USD)</h3>
    ${lineChartSvg(reservePoints, { label: `${pool.name} reserves in USD` })}
    <p class="note">One point per snapshot round stored by DrainWatch.
    Last snapshot ${fmtTime(current.fetchedAt)}. Data by CoinGecko API.</p>
    ${sideChartsSvg(history)}
    <p class="note">Side amounts are derived under the constant-product balance
    assumption (each side holds half the pool's USD value); see Methodology.
    Base now ${fmtAmount(current.baseReserveAmount)} ${esc(pool.baseToken.symbol)} &middot;
    Quote now ${fmtAmount(current.quoteReserveAmount)} ${esc(pool.quoteToken.symbol)}.</p>
  </section>

  <section class="panel">
    <h3>Drain metrics</h3>
    <table>
      <thead><tr><th>Window</th><th class="num">Drain</th><th class="num">Per hour</th>
      <th class="num">Base side</th><th class="num">Quote side</th><th class="num">One-sidedness</th></tr></thead>
      <tbody>${windowRows}</tbody>
    </table>
  </section>

  <section class="panel">
    <h3>Drain Clock: your exit window</h3>
    <p>Other monitors tell you reserves fell. This tells you how long you
    still have. Enter your position size: at this pool's fastest recent
    drain rate, the clock counts down to the moment exiting that position
    costs over 5% in slippage, reserves scaled down together, price held
    constant. An extrapolation from our CoinGecko snapshots, not a
    prediction, and it resets every snapshot round.</p>
    <p class="search-row"><label>Your position $ <input id="clock-pos" type="number" value="1000" min="10" step="10"></label></p>
    <div class="alert-stats" id="clock-out"></div>
    <p class="search-row">
      <button id="clock-copy" type="button">Copy this Drain Clock link</button>
      <a id="clock-share" href="#" target="_blank" rel="noopener">Share your exit window on X</a>
      <span class="sub" id="clock-copied"></span>
    </p>
  </section>

  <section>
    <h3>Alerts for this pool (${poolAlerts.length})</h3>
    ${poolAlerts.length ? poolAlerts.map((a) => alertCardHtml(a, search)).join('\n') : '<p class="empty">This pool has not raised an alert.</p>'}
  </section>`;
const clockPos = document.getElementById('clock-pos');
const clockOut = document.getElementById('clock-out');
const clockShare = document.getElementById('clock-share');
const clockCopy = document.getElementById('clock-copy');
const clockCopied = document.getElementById('clock-copied');
function renderClock() {
  const pos = Math.max(10, Number(clockPos.value) || 1000);
  const clock = reserveSanity(pool) === 'ok' ? drainClock(pool, metrics, pos) : null;
  clockOut.innerHTML = clock ? '<div><span class="k">Exit window</span><span class="v">' + fmtClock(clock) + '</span></div>'
    + '<div><span class="k">Exit cost now</span><span class="v">' + clock.shortfallNowPct.toFixed(2) + '% slippage</span></div>'
    + '<div><span class="k">Drain rate used</span><span class="v">' + (clock.ratePerHourPct === null ? 'none, pool stable' : fmtPct(clock.ratePerHourPct) + ' per hour') + '</span></div>'
    : '<p class="empty">Not enough pool data for a clock.</p>';
  const pageUrl = window.location.origin + window.location.pathname + '?pool=' + encodeURIComponent(pool.address);
  const windowText = clock ? fmtClock(clock) : 'unknown';
  const shareText = 'My $' + pos.toLocaleString('en-US') + ' exit window in ' + pool.name
    + ' on Solana: ' + windowText + ' before exiting costs over 5% in slippage. '
    + 'Check your own pool with DrainWatch Drain Clock.';
  if (clockShare) {
    clockShare.href = 'https://x.com/intent/post?text=' + encodeURIComponent(shareText)
      + '&url=' + encodeURIComponent(pageUrl);
  }
  if (clockCopy) clockCopy.dataset.url = pageUrl;
}
if (clockPos) { clockPos.addEventListener('input', renderClock); renderClock(); }
if (clockCopy) {
  clockCopy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(clockCopy.dataset.url || window.location.href);
      if (clockCopied) clockCopied.textContent = 'Copied.';
    } catch {
      if (clockCopied) clockCopied.textContent = clockCopy.dataset.url || window.location.href;
    }
  });
}
} catch (err) {
  content.innerHTML = `<p class="error">Could not load this pool: ${esc(err.message)}</p>`;
}

