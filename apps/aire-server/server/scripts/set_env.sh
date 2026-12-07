#!/usr/bin/env bash
# Runs ON the droplet: replaces ONE allow-listed line of /etc/aire/env with the value on
# stdin, so rotating a failover credential is a workflow run and not a hand on the box.
set -euo pipefail

NAME="${1:?usage: set_env.sh <NAME> < value}"
ENV_FILE="${AIRE_ENV_FILE:-/etc/aire/env}"

case "$NAME" in
  CLAUDE_CODE_OAUTH_TOKEN_BACKUP|ANTHROPIC_API_KEY_FALLBACK) ;;
  *) echo "set_env: ${NAME} is not a rotatable slot" >&2; exit 2 ;;
esac

VALUE="$(cat)"
if [[ -z "$VALUE" || "$VALUE" =~ [[:space:]] ]]; then
  echo "set_env: an empty value or one with whitespace is refused" >&2
  exit 2
fi

umask 077
cp -p "$ENV_FILE" "${ENV_FILE}.prev"
tmp="$(mktemp "${ENV_FILE}.XXXXXX")"
grep -v "^${NAME}=" "$ENV_FILE" > "$tmp" || true
printf '%s=%s\n' "$NAME" "$VALUE" >> "$tmp"
mv "$tmp" "$ENV_FILE"
echo "set_env: ${NAME} replaced, $(wc -l < "$ENV_FILE" | tr -d ' ') lines, previous file kept as ${ENV_FILE}.prev"
