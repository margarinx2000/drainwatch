#!/bin/sh
# DrainWatch snapshot cron wrapper.
#
# Runs one snapshot cycle and appends output to the log. The CoinGecko API
# key must be available to this script's environment (export it in the
# crontab, a sourced env file, or the project .env — see .env.example).
#
# Example crontab entry (every 10 minutes) — NOT installed automatically:
#   */10 * * * * /path/to/drainwatch/scripts/snapshot-cron.sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p data/scratch
exec node scripts/run-snapshot.mjs >> data/scratch/snapshot.log 2>&1
