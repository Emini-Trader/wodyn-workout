#!/bin/sh
# Kontrakt projektu wodyn-workout dla APW v3.
# Uruchamiany z korzenia worktree na zatwierdzonym commicie kandydata, stdin zamknięty.
# Kody: 0 = pass, 1 = fail, >= 2 = błąd środowiska.

set -u
exec </dev/null

if [ -z "${APW_CHANGED:-}" ] || [ -z "${APW_LOG:-}" ] || [ -z "${APW_BASE:-}" ]; then
  echo "checks.sh: brak wymaganych zmiennych APW_CHANGED, APW_LOG lub APW_BASE" >&2
  exit 2
fi

log=$APW_LOG
say() { echo "== $*" >> "$log"; }
run() {
  say "$*"
  "$@" >> "$log" 2>&1
}

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  say "node lub npm niedostępny: błąd środowiska"
  exit 2
fi

if [ ! -f package-lock.json ]; then
  say "brak package-lock.json: niemożliwa odtwarzalna instalacja zależności"
  exit 2
fi

status=pass

if [ ! -d node_modules ] || grep -qE '^(package\.json|package-lock\.json)$' "$APW_CHANGED"; then
  if ! run npm ci --prefer-offline --no-audit --no-fund; then
    say "npm ci nie powiodło się"
    exit 2
  fi
fi

run npm run typecheck || status=fail
run npm run build || status=fail

if node -e 'import fs from "node:fs"; const p = JSON.parse(fs.readFileSync("package.json","utf8")); process.exit(p.scripts && p.scripts.test ? 0 : 1)'; then
  run npm test || status=fail
fi

say "WYNIK: $status"
[ "$status" = pass ]
