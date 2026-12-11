import {
  loadData,
  dataBaseFromLocation,
  pageLink,
  buildBoardModel,
  boardRowHtml,
  fmtTime,
  fmtUsd,
  esc,
} from './lib.js';

const search = window.location.search;
const content = document.getElementById('content');
const summary = document.getElementById('summary');
const banner = document.getElementById('banner');
document.getElementById('nav-alerts').href = pageLink('alerts.html', search);

function stat(k, v) {
  return `<div class="stat"><span class="k">${esc(k)}</span><span class="v">${v}</span></div>`;
}

try {
  const data = await loadData(dataBaseFromLocation(search));
  const model = buildBoardModel(data);

  if (model.source === 'fixture') {
    banner.innerHTML = `<div class="demo-banner">Demo data: this board is rendering
      recorded fixture snapshots shaped like the real CoinGecko API responses.
      Live snapshots drop into the same data files unchanged.</div>`;
  }

  const critCount = model.rows.filter((r) => r.lastAlert?.severity === 'critical').length;
  summary.innerHTML =
    stat('Pools watched', String(model.rows.length)) +
    stat('Snapshot rounds', String(data.rounds.length)) +
    stat('Alerts in ledger', String(data.alerts.length)) +
    stat('Pools in critical alert', String(critCount)) +
    stat('Board updated', model.updatedAt ? fmtTime(model.updatedAt) : 'n/a');

  if (model.rows.length === 0) {
    content.innerHTML = `<p class="empty">No snapshot rounds stored yet. Run
      <code>node scripts/run-snapshot.mjs --once</code> to take the first snapshot.</p>`;
  } else {
    const rows = model.rows.map((r) => boardRowHtml(r, search)).join('\n');
    content.innerHTML = `<p class="search-row"><input id="pool-search" type="search"
      placeholder="Check your pool: name, DEX, or address" aria-label="Search pools"></p>
    <table aria-label="Drain board" id="board-table">
      <thead><tr>
        <th>Pool</th><th>DEX</th><th class="num">Reserves</th>
        <th class="num">Drain 30m</th><th class="num">Drain 1h</th><th class="num">Drain 6h</th>
        <th class="num">One-sided 1h</th><th class="num">Price</th>
        <th class="num hide-s">Vol 24h</th><th class="num">Drain Clock $1k</th><th>Status</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="note">Drain Clock: at the pool's fastest recent drain rate, how long until exiting a $1,000 position costs over 5% in slippage. An extrapolation from our snapshots, not a prediction. Ranked by the worst drain across the available windows.
    Drain = change in total pool reserves between our own snapshots.
    One-sidedness &gt; 0 means the quote side (the money) is leaving faster than
    the token side. A window shows n/a until the snapshot history reaches back
    across it. Snapshots run every 10 minutes; gaps happen and the board shows the
    last round time above instead of hiding them. Data by CoinGecko API.</p>`;
    const input = document.getElementById('pool-search');
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      for (const tr of document.querySelectorAll('#board-table tbody tr')) {
        tr.style.display = !q || tr.textContent.toLowerCase().includes(q) ? '' : 'none';
      }
    });
  }
} catch (err) {
  content.innerHTML = `<p class="error">Could not load snapshot data: ${esc(err.message)}</p>`;
}
