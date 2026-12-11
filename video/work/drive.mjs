// drive.mjs - drives the LOCAL DrainWatch site (served from this repo against
// a pinned copy of the live data dir, frozen at capture time so the numbers
// on screen are exactly the verified alert records) in headless Chrome and
// captures one PNG per meaningful view into ../frames/.
// Run: node drive.mjs
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const puppeteer = require('/home/hatch/workspace/opengame-jam/test3d/node_modules/puppeteer-core');

const ROOT = '/home/hatch/workspace/long-tail';
const FRAMES = path.join(ROOT, 'video/frames');
const PORT = 8931;
const DATA_QS = 'data=../video/work/data-frozen/';
const JITOPOOL = '5hWJUNTtEtKmKgDXpthJXXRRmJrz5vJ7uJzrUNVdrwLg';
fs.mkdirSync(FRAMES, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = [];

// static server for the repo root (site/ + the frozen data copy)
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
await sleep(1200);

const browser = await puppeteer.launch({
  executablePath: '/home/hatch/workspace/ethglobal/video/tools/chrome-linux64/chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--window-size=1440,810', '--no-proxy-server'],
  userDataDir: '/tmp/dw-profile',
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 810 });
page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE ERROR:', m.text()); });

async function shot(name, scrollFn) {
  if (scrollFn) await scrollFn();
  await sleep(700);
  await page.screenshot({ path: path.join(FRAMES, name + '.png') });
  const y = await page.evaluate(() => window.scrollY);
  log.push({ name, scrollY: y });
  console.log(name, 'scrollY=', y);
}
const scrollToY = (y) => () => page.evaluate((v) => window.scrollTo(0, v), y);
const scrollElTop = (sel, idx = 0, off = -84) => () => page.evaluate((s, i, o) => {
  const el = document.querySelectorAll(s)[i];
  if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + o);
}, sel, idx, off);

// ---------------------------------------------------------------- board
await page.goto(`http://127.0.0.1:${PORT}/site/index.html?${DATA_QS}`, { waitUntil: 'networkidle2', timeout: 60000 });
let ready = false;
for (let i = 0; i < 30; i++) {
  const s = await page.evaluate(() => ({
    stats: document.querySelectorAll('#summary .stat').length,
    rows: document.querySelectorAll('#content tbody tr').length,
    banner: document.querySelector('#banner').textContent.trim(),
  }));
  if (s.stats >= 5 && s.rows === 150) { ready = true; log.push({ boardReady: s }); break; }
  await sleep(1000);
}
if (!ready) { console.log('BOARD NOT READY'); await browser.close(); server.kill(); process.exit(1); }

const boardInfo = await page.evaluate(() => ({
  summary: [...document.querySelectorAll('#summary .stat')].map((d) => d.textContent.replace(/\s+/g, ' ').trim()),
  topRows: [...document.querySelectorAll('#content tbody tr')].slice(0, 4).map((tr) => tr.textContent.replace(/\s+/g, ' ').trim()),
  banner: document.querySelector('#banner').textContent.trim(),
}));
console.log('BOARD:', JSON.stringify(boardInfo, null, 2));
log.push({ board: boardInfo });

await shot('f01-board-top', scrollToY(0));
await shot('f02-board-table', scrollElTop('#content table', 0, -70));

// ---------------------------------------------------------------- alerts
await page.goto(`http://127.0.0.1:${PORT}/site/alerts.html?${DATA_QS}`, { waitUntil: 'networkidle2', timeout: 60000 });
ready = false;
for (let i = 0; i < 30; i++) {
  const n = await page.evaluate(() => document.querySelectorAll('.alert-card').length);
  if (n === 4) { ready = true; break; }
  await sleep(1000);
}
if (!ready) { console.log('ALERTS NOT READY'); await browser.close(); server.kill(); process.exit(1); }

const alertInfo = await page.evaluate(() =>
  [...document.querySelectorAll('.alert-card')].map((c) => ({
    head: c.querySelector('header')?.textContent.replace(/\s+/g, ' ').trim(),
    stats: [...c.querySelectorAll('.alert-stats .v')].map((v) => v.textContent.replace(/\s+/g, ' ').trim()),
    exit: c.querySelector('table')?.textContent.replace(/\s+/g, ' ').trim(),
  })));
console.log('ALERTS:', JSON.stringify(alertInfo, null, 2));
log.push({ alerts: alertInfo });

// card order after the page's stable newest-first sort of equal timestamps:
// 0=ZEC/USDC warning, 1=VIDA/SOL critical, 2=USDC/JitoSOL critical, 3=NVDAx/SOL warning
await shot('f03-ledger-top', scrollToY(0));
await shot('f04-ledger-vida', scrollElTop('.alert-card', 1, -84));
await shot('f05-ledger-jitosol', scrollElTop('.alert-card', 2, -84));

// ---------------------------------------------------------------- pool page
await page.goto(`http://127.0.0.1:${PORT}/site/pool.html?pool=${JITOPOOL}&${DATA_QS}`, { waitUntil: 'networkidle2', timeout: 60000 });
ready = false;
for (let i = 0; i < 30; i++) {
  const ok = await page.evaluate(() => document.querySelector('#content')?.textContent.includes('Reserve history'));
  if (ok) { ready = true; break; }
  await sleep(1000);
}
if (!ready) { console.log('POOL NOT READY'); await browser.close(); server.kill(); process.exit(1); }

const poolInfo = await page.evaluate(() => ({
  title: document.querySelector('#content h3')?.textContent.replace(/\s+/g, ' ').trim(),
  stats: [...document.querySelectorAll('.alert-stats .v')].map((v) => v.textContent.replace(/\s+/g, ' ').trim()),
  chartTexts: [...document.querySelectorAll('svg.chart text')].map((t) => t.textContent.trim()),
  metrics: [...document.querySelectorAll('#content table')].map((t) => t.textContent.replace(/\s+/g, ' ').trim()),
  alertCard: document.querySelector('.alert-card')?.textContent.replace(/\s+/g, ' ').trim(),
  banner: document.querySelector('#banner').textContent.trim(),
}));
console.log('POOL:', JSON.stringify(poolInfo, null, 2));
log.push({ pool: poolInfo });

await shot('f06-pool-top', scrollToY(0));
await shot('f07-pool-chart', scrollElTop('#content section.panel', 1, -70));
await shot('f08-pool-alert', scrollElTop('.alert-card', 0, -84));

// ---------------------------------------------------------------- methodology
await page.goto(`http://127.0.0.1:${PORT}/site/methodology.html?${DATA_QS}`, { waitUntil: 'networkidle2', timeout: 60000 });
await sleep(800);
const methTitle = await page.evaluate(() => document.querySelector('main h2, main h1, main h3')?.textContent.trim());
log.push({ methodologyFirstHeading: methTitle });
await shot('f09-methodology', scrollToY(0));

fs.writeFileSync(path.join(ROOT, 'video/work/state-log.json'), JSON.stringify(log, null, 2));
await browser.close();
server.kill();
console.log('DONE');
