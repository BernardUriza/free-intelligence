#!/usr/bin/env bash
# Runs ON the droplet before a deploy restarts the engine: a restart cuts every open
# stream and background turn, so wait (bounded) for the turns in flight to finish.
set -euo pipefail

WAIT_S="${AIRE_DRAIN_WAIT_S:-180}"
set -a; . /etc/aire/env; set +a

busy() {
  curl -s -m 5 -H "Authorization: Bearer ${AIRE_AUTH_TOKEN:-}" http://127.0.0.1:8088/health \
    | jq -r '.slots_busy // 0' 2>/dev/null || echo 0
}

deadline=$(( $(date +%s) + WAIT_S ))
while n="$(busy)"; [[ "$n" != "0" ]]; do
  if (( $(date +%s) >= deadline )); then
    echo "drain: ${n} turns still in flight after ${WAIT_S}s — restarting anyway, they will be cut"
    exit 0
  fi
  echo "drain: ${n} turns in flight, waiting"
  sleep 5
done
echo "drain: no turn in flight"
