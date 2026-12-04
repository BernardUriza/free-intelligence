#!/usr/bin/env bash
# Packs the published TS packages and lints the tarballs: publint (package.json vs shipped files)
# and arethetypeswrong (types per resolution mode; esm-only profile because both packages are ESM-only).
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT

publint="$root/node_modules/.bin/publint"
attw="$root/node_modules/.bin/attw"

status=0
check() {
  local dir="$1"; shift
  local log tgz
  if ! log="$(cd "$root/$dir" && pnpm pack --pack-destination "$out" 2>&1)"; then
    echo "== $dir: pnpm pack failed"; echo "$log"; status=1; return
  fi
  tgz="$(echo "$log" | tail -1)"
  echo "== $dir ($(basename "$tgz"))"
  "$publint" --strict "$tgz" || status=1
  "$attw" "$tgz" --profile esm-only --format ascii "$@" || status=1
  rm -f "$tgz"
}

check apps/packages/free-intelligence-core
# CSS subpaths: attw only resolves TS/JS modules, so a .css export is always "no-resolution"; publint checks the files exist.
check apps/packages/fi-glass --exclude-entrypoints ./theme.css ./glass-chat.css ./calendar.css

exit "$status"
