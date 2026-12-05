// CoinGecko API client for DrainWatch.
//
// Two modes:
//  - live: HTTPS calls to the CoinGecko API. The API key comes from the
//    constructor (config fills it from the environment) and is sent as a
//    header — never in the URL, never logged.
//  - fixture: reads recorded-shape JSON responses from a fixtures directory
//    instead of the network. Used by tests and by `--dry-run`. Fixture files:
//      megafilter-page-<n>.json   one megafilter page payload
//      multi-pools.json            combined multi-pools payload (the client
//                                  filters it to the requested addresses)
//      ohlcv-<poolAddress>.json    per-pool OHLCV payload (or ohlcv.json)
//    Fixture mode requires no key and makes no network calls.
//
// Rate limits are respected, not worked around: on HTTP 429 the client
// honors Retry-After (falling back to exponential backoff) and gives up
// after a few attempts.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export class CoinGeckoError extends Error {
  constructor(message, { status = null, path = null } = {}) {
    super(message);
    this.name = 'CoinGeckoError';
    this.status = status;
    this.path = path;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class CoinGeckoClient {
  constructor({
    apiKey = '',
    baseUrl = 'https://pro-api.coingecko.com/api/v3',
    apiKeyHeader = 'x-cg-pro-api-key',
    fetchImpl = globalThis.fetch,
    fixtureDir = null,
    logger = console,
    maxRetries = 3,
  } = {}) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.apiKeyHeader = apiKeyHeader;
    this.fetchImpl = fetchImpl;
    this.fixtureDir = fixtureDir;
    this.logger = logger;
    this.maxRetries = maxRetries;
    this.callsMade = 0; // live HTTP calls only; fixture reads do not count
  }

  get isFixtureMode() {
    return Boolean(this.fixtureDir);
  }

  // ------------------------------------------------------------------ live

  async #getLive(path, params = {}) {
    if (!this.apiKey) {
      throw new CoinGeckoError(
        'No CoinGecko API key configured. Set COINGECKO_API_KEY in the environment (see .env.example).',
        { path },
      );
    }
    const url = new URL(this.baseUrl + path);
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    }
    let lastError = null;
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      this.callsMade++;
      let res;
      try {
        res = await this.fetchImpl(url, {
          headers: { accept: 'application/json', [this.apiKeyHeader]: this.apiKey },
        });
      } catch (err) {
        lastError = new CoinGeckoError(`Network error calling ${path}: ${err.message}`, { path });
        if (attempt < this.maxRetries) await sleep(1000 * 2 ** attempt);
        continue;
      }
      if (res.status === 429) {
        const retryAfterSec = Number(res.headers?.get?.('retry-after')) || 0;
        const waitMs = retryAfterSec > 0 ? retryAfterSec * 1000 : 2000 * 2 ** attempt;
        lastError = new CoinGeckoError(`CoinGecko rate limit (429) on ${path}`, { status: 429, path });
        if (attempt < this.maxRetries) {
          this.logger.warn?.(`[coingecko] 429 on ${path}; backing off ${waitMs}ms`);
          await sleep(waitMs);
        }
        continue;
      }
      if (!res.ok) {
        // Deliberately do not include the response body verbatim beyond a
        // short slice, and never the request headers (which carry the key).
        let detail = '';
        try {
          detail = (await res.text()).slice(0, 200);
        } catch {
          /* ignore */
        }
        throw new CoinGeckoError(`CoinGecko HTTP ${res.status} on ${path}: ${detail}`, {
          status: res.status,
          path,
        });
      }
      return res.json();
    }
    throw lastError;
  }

  // --------------------------------------------------------------- fixture

  #readFixture(file) {
    const full = join(this.fixtureDir, file);
    if (!existsSync(full)) return null;
    return JSON.parse(readFileSync(full, 'utf8'));
  }

  // -------------------------------------------------------------- endpoints

  /**
   * GET /onchain/pools/megafilter — one page of pools matching the filters.
   * Returns the raw JSON:API payload ({ data: [...], included: [...] }).
   */
  async megafilter(params = {}) {
    if (this.isFixtureMode) {
      const page = Number(params.page || 1);
      return this.#readFixture(`megafilter-page-${page}.json`) ?? { data: [], included: [] };
    }
    return this.#getLive('/onchain/pools/megafilter', { include: 'base_token,quote_token,dex', ...params });
  }

  /**
   * GET /onchain/networks/{network}/pools/multi/{addresses} — batched pool
   * snapshots, addresses comma-separated in the path (GeckoTerminal-style).
   * Confirmed live 2026-12-05: the query-style /multi/pools path 404s.
   * `addresses` must already be chunked to <= 30 by the caller.
   */
  async multiPools(network, addresses) {
    if (this.isFixtureMode) {
      const payload = this.#readFixture('multi-pools.json') ?? { data: [], included: [] };
      const wanted = new Set(addresses);
      return {
        ...payload,
        data: (payload.data || []).filter((p) => wanted.has(p?.attributes?.address)),
      };
    }
    return this.#getLive(`/onchain/networks/${network}/pools/multi/${addresses.join(',')}`, {
      include: 'base_token,quote_token,dex',
    });
  }

  /**
   * GET /onchain/networks/{network}/pools/{poolAddress}/ohlcv/{timeframe}
   * Returns rows of [timestampSec, open, high, low, close, volumeUsd].
   */
  async poolOhlcv(network, poolAddress, timeframe = 'hour', { aggregate = 1, limit = 100 } = {}) {
    let payload;
    if (this.isFixtureMode) {
      payload =
        this.#readFixture(`ohlcv-${poolAddress}.json`) ?? this.#readFixture('ohlcv.json') ?? { data: { attributes: { ohlcv_list: [] } } };
    } else {
      payload = await this.#getLive(`/onchain/networks/${network}/pools/${poolAddress}/ohlcv/${timeframe}`, {
        aggregate,
        limit,
      });
    }
    return payload?.data?.attributes?.ohlcv_list ?? [];
  }
}
