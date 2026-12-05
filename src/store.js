// Snapshot store: plain JSON files under the data directory.
//
//   data/
//     universe.json            current watch universe (address list + meta)
//     index.json               rolling index of snapshot rounds
//     snapshots/round-<ts>.json  one file per snapshot round
//     alerts.json              the alert ledger (array, append-only)
//
// A "round" is one full snapshot of the universe:
//   { roundId, fetchedAt, source: 'live'|'fixture', callsUsed,
//     pools: [normalized pool records] }
//
// The public site reads only these files — never the API.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function readJson(path, fallback) {
  if (!existsSync(path)) return fallback;
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(path, value) {
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
}

/** Filesystem-safe round id from an ISO timestamp: 2026-12-10T03-40-00-000Z */
export function roundIdFromDate(date) {
  return date.toISOString().replace(/[:.]/g, '-');
}

export class SnapshotStore {
  constructor(dataDir) {
    this.dataDir = dataDir;
    this.snapshotsDir = join(dataDir, 'snapshots');
    this.indexPath = join(dataDir, 'index.json');
    this.universePath = join(dataDir, 'universe.json');
    this.alertsPath = join(dataDir, 'alerts.json');
    mkdirSync(this.snapshotsDir, { recursive: true });
  }

  // ------------------------------------------------------------- universe

  saveUniverse(universe) {
    writeJson(this.universePath, universe);
  }

  loadUniverse() {
    return readJson(this.universePath, null);
  }

  // ---------------------------------------------------------------- rounds

  loadIndex() {
    return readJson(this.indexPath, { rounds: [] });
  }

  saveRound(round) {
    const file = `round-${round.roundId}.json`;
    writeJson(join(this.snapshotsDir, file), round);
    const index = this.loadIndex();
    index.rounds = index.rounds.filter((r) => r.roundId !== round.roundId);
    index.rounds.push({
      roundId: round.roundId,
      fetchedAt: round.fetchedAt,
      file,
      poolCount: round.pools.length,
      source: round.source,
    });
    index.rounds.sort((a, b) => a.fetchedAt.localeCompare(b.fetchedAt));
    index.updatedAt = round.fetchedAt;
    writeJson(this.indexPath, index);
    return file;
  }

  loadRound(roundId) {
    return readJson(join(this.snapshotsDir, `round-${roundId}.json`), null);
  }

  /** All rounds with fetchedAt >= sinceMs, oldest first. */
  loadRoundsSince(sinceMs) {
    const index = this.loadIndex();
    const rounds = [];
    for (const entry of index.rounds) {
      if (Date.parse(entry.fetchedAt) >= sinceMs) {
        const round = this.loadRound(entry.roundId);
        if (round) rounds.push(round);
      }
    }
    return rounds;
  }

  /**
   * Time series for one pool across stored rounds:
   * [{ ts (ms), fetchedAt, reserveUsd, basePriceUsd, quotePriceUsd,
   *    baseReserveAmount, quoteReserveAmount, pool }] oldest first.
   */
  getPoolHistory(poolAddress, { sinceMs = 0 } = {}) {
    const series = [];
    for (const round of this.loadRoundsSince(sinceMs)) {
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

  // ---------------------------------------------------------------- alerts

  loadAlerts() {
    return readJson(this.alertsPath, []);
  }

  appendAlert(alert) {
    const alerts = this.loadAlerts();
    alerts.push(alert);
    writeJson(this.alertsPath, alerts);
    return alerts;
  }
}
