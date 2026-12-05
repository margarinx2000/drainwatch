import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CoinGeckoClient, CoinGeckoError } from '../src/coingecko.js';

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures');

test('fixture client serves megafilter pages and an empty page past the end', async () => {
  const client = new CoinGeckoClient({ fixtureDir: fixturesDir });
  const page1 = await client.megafilter({ page: 1 });
  assert.equal(page1.data.length, 3);
  const page9 = await client.megafilter({ page: 9 });
  assert.deepEqual(page9.data, []);
  assert.equal(client.callsMade, 0); // fixture reads are not API calls
});

test('fixture multiPools filters the combined payload to requested addresses', async () => {
  const client = new CoinGeckoClient({ fixtureDir: fixturesDir });
  const payload = await client.multiPools('solana', ['pooLCa1m11111111111111111111111111111111111']);
  assert.equal(payload.data.length, 1);
  assert.equal(payload.data[0].attributes.name, 'CALM / SOL');
});

test('fixture poolOhlcv returns parsed rows', async () => {
  const client = new CoinGeckoClient({ fixtureDir: fixturesDir });
  const rows = await client.poolOhlcv('solana', 'any-address', 'hour');
  assert.equal(rows.length, 3);
  assert.equal(rows[0][4], 2.0); // close of first row
});

test('live client builds the right URL and sends the key as a header only', async () => {
  let seenUrl = null;
  let seenHeaders = null;
  const fetchStub = async (url, opts) => {
    seenUrl = String(url);
    seenHeaders = opts.headers;
    return { ok: true, status: 200, json: async () => ({ data: [], included: [] }) };
  };
  const client = new CoinGeckoClient({
    apiKey: 'SECRET-KEY-FOR-TEST',
    baseUrl: 'https://pro-api.coingecko.com/api/v3',
    apiKeyHeader: 'x-cg-pro-api-key',
    fetchImpl: fetchStub,
  });
  await client.megafilter({ networks: 'solana', page: 1 });
  assert.ok(seenUrl.startsWith('https://pro-api.coingecko.com/api/v3/onchain/pools/megafilter'));
  assert.ok(seenUrl.includes('networks=solana'));
  assert.ok(!seenUrl.includes('SECRET-KEY-FOR-TEST'), 'API key must never appear in the URL');
  assert.equal(seenHeaders['x-cg-pro-api-key'], 'SECRET-KEY-FOR-TEST');
  assert.equal(client.callsMade, 1);
});

test('live client without a key fails with a clear error before any request', async () => {
  const client = new CoinGeckoClient({
    apiKey: '',
    fetchImpl: async () => {
      throw new Error('fetch must not be called');
    },
  });
  await assert.rejects(() => client.megafilter({}), CoinGeckoError);
});

test('live client surfaces HTTP errors with status', async () => {
  const client = new CoinGeckoClient({
    apiKey: 'k',
    fetchImpl: async () => ({ ok: false, status: 401, text: async () => 'unauthorized' }),
  });
  await assert.rejects(
    () => client.multiPools('solana', ['a']),
    (err) => err instanceof CoinGeckoError && err.status === 401,
  );
});
