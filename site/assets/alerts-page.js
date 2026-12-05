import { loadData, dataBaseFromLocation, pageLink, alertCardHtml, esc } from './lib.js';

const search = window.location.search;
const content = document.getElementById('content');
const banner = document.getElementById('banner');
document.getElementById('nav-board').href = pageLink('index.html', search);

try {
  const data = await loadData(dataBaseFromLocation(search));
  const latest = data.rounds[data.rounds.length - 1];
  if (latest?.source === 'fixture') {
    banner.innerHTML = `<div class="demo-banner">Demo data: this ledger is rendering
      alerts raised on recorded fixture snapshots. Live alerts append to the same ledger.</div>`;
  }
  const alerts = [...data.alerts].sort((a, b) => b.triggeredAt.localeCompare(a.triggeredAt));
  if (alerts.length === 0) {
    content.innerHTML = `<p class="empty">No alerts yet. An alert is appended here the
      moment a watched pool crosses a drain threshold.</p>`;
  } else {
    content.innerHTML = alerts.map((a) => alertCardHtml(a, search)).join('\n');
  }
} catch (err) {
  content.innerHTML = `<p class="error">Could not load the alert ledger: ${esc(err.message)}</p>`;
}
