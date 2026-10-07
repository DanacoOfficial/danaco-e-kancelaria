#!/usr/bin/env bash
# Wydanie witryny e-kancelaria.app na danaco-server. Budowa na danaco-nexus (tu nie ma node_modules).
# Tryby:  (bez flag)          — wypisuje kroki, niczego nie zmienia
#         --proba [nazwa]     — buduje wydanie w releases/ i uruchamia je na 127.0.0.1:4001 (produkcja bez zmian)
#         --wykonaj [nazwa]   — buduje wydanie, przełącza releases/current, restartuje usługę e-kancelaria
#         --przelacz KATALOG  — przełącza current na zbudowane wcześniej wydanie (także wycofanie)
set -euo pipefail

KORZEN=/danaco-projects/e-kancelaria-app
REPO=$KORZEN/repozytorium-aplikacja
APP=$REPO/aplikacja
REL=$KORZEN/releases
ENVF=/etc/danaco/ekancelaria.env
NODE=/danaco-services/runtimes/node/app/bin/node
NEXUS=danaco-nexus
CACHE=/var/lib/ekancelaria/next-cache
TRYB=${1:-}
NAZWA=${2:-wydanie}
SHA=$(git -C "$REPO" rev-parse HEAD)
W=$REL/$(date -u +%Y-%m-%d)-$NAZWA

krok() { printf '\n== %s\n' "$1"; }
zrob() { if [ "$TRYB" = "--wykonaj" ] || [ "$TRYB" = "--proba" ]; then eval "$@"; else printf '   [podgląd] %s\n' "$*"; fi; }

kontrola() {
  for u in / /przepisy /przepisy/kodeks-cywilny/art-118 /rozwod /rozwod/katowice /porady/alimenty-jak-uzyskac \
           /sitemap-index.xml /robots.txt /apple-icon /silnik/stan; do
    printf '   %-45s %s\n' "$u" "$(curl -s -o /dev/null -w '%{http_code}' "$1$u")"
  done
}

przelacz() {
  local cel; cel=$(readlink -f "$1")
  [ -f "$cel/server.js" ] || { echo "$cel nie jest wydaniem (brak server.js)"; exit 2; }
  echo "current: $(readlink -f "$REL/current") -> $cel"
  sudo ln -sfn "$(basename "$cel")" "$REL/current"
  sudo systemctl restart e-kancelaria
  sleep 5
  kontrola https://e-kancelaria.app
}

if [ "$TRYB" = "--przelacz" ]; then
  [ -n "${2:-}" ] || { echo "podaj katalog wydania; dostępne:"; ls -1d "$REL"/20*; exit 2; }
  przelacz "$2"; exit 0
fi

krok "0. Stan repozytorium"
if [ "$TRYB" = "--wykonaj" ] && [ -n "$(git -C "$REPO" status --porcelain -- aplikacja)" ]; then
  echo "aplikacja/ ma niezapisane zmiany — wydanie produkcyjne tylko z zapisanego stanu"; exit 2
fi
[ -e "$W" ] && [ "$TRYB" != "" ] && { echo "$W już istnieje — podaj inną nazwę"; exit 2; }
echo "   commit $SHA -> $W"

krok "1. Daty zmian treści (git jest tylko tutaj)"
zrob "(cd '$APP' && '$NODE' scripts/daty-zmian.mjs)"

krok "2. Budowa na $NEXUS (bramki: tsc, vitest, next build)"
ZD=/tmp/ekancelaria-budowa.XXXXXX
if [ "$TRYB" = "--wykonaj" ] || [ "$TRYB" = "--proba" ]; then
  ZD=$(ssh "$NEXUS" 'mktemp -d /tmp/ekancelaria-budowa.XXXXXX')
  [[ "$ZD" == /tmp/ekancelaria-budowa.* ]] || { echo "nie powstał katalog budowy na $NEXUS"; exit 3; }
fi
zrob "rsync -a --delete --exclude node_modules --exclude .next --exclude '.env*' '$APP/' '$NEXUS:$ZD/'"
# Do budowy idą wyłącznie zmienne NEXT_PUBLIC_* (wkompilowane w klienta, jawne).
zrob "sudo grep '^NEXT_PUBLIC_' '$ENVF' | ssh '$NEXUS' 'cat > $ZD/.env.production.local'"
zrob "ssh '$NEXUS' 'cd $ZD && npm ci --no-audit --no-fund >/dev/null && npx tsc --noEmit --incremental false && npx vitest run --reporter=dot && npx next build'"

krok "3. Katalog wydania $W"
zrob "mkdir -p '$W/.next'"
zrob "rsync -a '$NEXUS:$ZD/.next/standalone/' '$W/'"
zrob "rsync -a '$NEXUS:$ZD/.next/static' '$W/.next/'"
zrob "rsync -a '$NEXUS:$ZD/public' '$W/'"
zrob "rm -f '$W'/.env*"
# Wydanie jest tylko do odczytu; pamięć podręczna ISR żyje w /var/lib/ekancelaria.
zrob "rm -rf '$W/.next/cache' && ln -s '$CACHE' '$W/.next/cache'"
zrob "printf 'commit=%s\ndata=%s\n' '$SHA' \"\$(date -u +%FT%TZ)\" > '$W/WYDANIE'"
zrob "ssh '$NEXUS' 'rm -rf $ZD'"

if [ "$TRYB" = "--proba" ]; then
  krok "4. Instancja próbna 127.0.0.1:4001"
  sudo -u ekancelaria bash -c "set -a; . '$ENVF'; set +a; cd '$W' && PORT=4001 HOSTNAME=127.0.0.1 NODE_ENV=production nohup '$NODE' server.js >/dev/null 2>&1 &"
  sleep 5
  kontrola http://127.0.0.1:4001
  echo "   zatrzymanie: sudo fuser -k 4001/tcp"
  echo "   przełączenie produkcji na to wydanie: $0 --przelacz $W"
  exit 0
fi

krok "4. Przełączenie i kontrola"
if [ "$TRYB" = "--wykonaj" ]; then
  POP=$(readlink -f "$REL/current")
  przelacz "$W"
  echo; echo "Wycofanie: $0 --przelacz $POP"
else
  echo "   [podgląd] ln -sfn $(basename "$W") $REL/current && systemctl restart e-kancelaria"
fi
