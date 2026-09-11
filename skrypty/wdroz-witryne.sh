#!/usr/bin/env bash
# Wydanie witryny e-kancelaria.app z repozytorium głównego (ścieżki po scaleniu 10.09.2026).
# Tryby:  (bez flag)  — wypisuje kroki, niczego nie zmienia
#         --proba     — buduje i uruchamia instancję próbną na 127.0.0.1:4001 (produkcja bez zmian)
#         --wykonaj   — buduje, tworzy wydanie z plikiem WYDANIE (SHA), przełącza current, restartuje usługę
# Nazwa wydania: drugi argument (np. --wykonaj dokonczenie-prac). Wycofanie: --wycofaj.
set -euo pipefail

KORZEN=/srv/danaco/e-kancelaria
APP=$KORZEN/aplikacja
SERWIS=$KORZEN/serwis
TRYB=${1:-}
NAZWA=${2:-wydanie}
W=$SERWIS/releases/$(date -u +%Y-%m-%d)-$NAZWA
SHA=$(git -C "$KORZEN" rev-parse HEAD)
GALAZ=$(git -C "$KORZEN" branch --show-current)

krok() { printf '\n== %s\n' "$1"; }
zrob() { if [ "$TRYB" = "--wykonaj" ] || [ "$TRYB" = "--proba" ]; then eval "$@"; else printf '   [podgląd] %s\n' "$*"; fi; }

if [ "$TRYB" = "--wycofaj" ]; then
  if [ ! -e "$SERWIS/prev" ]; then
    echo "Brak wydania poprzedniego — wycofanie niemożliwe. Zbuduj wydanie z wcześniejszego commitu."; exit 2
  fi
  POP=$(readlink -f "$SERWIS/prev")
  echo "Przełączam current na $POP"
  sudo ln -sfn "$POP" "$SERWIS/current" && sudo systemctl restart e-kancelaria
  exit 0
fi

krok "0. Stan repozytorium"
if [ "$TRYB" = "--wykonaj" ] && [ -n "$(git -C "$KORZEN" status --porcelain -- aplikacja)" ]; then
  echo "aplikacja/ ma niezapisane zmiany — wydanie tylko z zapisanego stanu"; exit 2
fi
echo "   gałąź $GALAZ, commit $SHA"

krok "1. Bramki kodu"
zrob "cd '$APP' && npx tsc --noEmit --incremental false"
zrob "cd '$APP' && npx vitest run --reporter=dot"
zrob "cd '$APP' && npm run build"

if [ "$TRYB" = "--proba" ]; then
  krok "2. Instancja próbna 127.0.0.1:4001 (dziennik: $KORZEN/logi/proba-4001.log)"
  P=$APP/.next/standalone
  mkdir -p "$KORZEN/logi"
  cp -r "$APP/.next/static" "$P/.next/static" 2>/dev/null || true
  cp -r "$APP/public" "$P/public" 2>/dev/null || true
  sudo -u ekancelaria bash -c "set -a; . '$SERWIS/.env.production'; set +a; cd '$P' && PORT=4001 HOSTNAME=127.0.0.1 NODE_ENV=production nohup node server.js > '$KORZEN/logi/proba-4001.log' 2>&1 &"
  echo "   uruchomiona; kontrola: curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4001/"
  exit 0
fi

krok "2. Katalog wydania $W"
zrob "sudo mkdir -p '$W/.next'"
zrob "sudo cp -r '$APP/.next/standalone/.' '$W/'"
zrob "sudo cp -r '$APP/.next/static' '$W/.next/static'"
zrob "sudo cp -r '$APP/public' '$W/public'"
zrob "sudo rm -f '$W/.env.production'"
zrob "printf 'commit=%s\ngalaz=%s\ndata=%s\n' '$SHA' '$GALAZ' \"\$(date -u +%FT%TZ)\" | sudo tee '$W/WYDANIE' >/dev/null"
zrob "sudo chown -R ekancelaria:ekancelaria '$W'"

krok "3. Przełączenie"
zrob "sudo ln -sfn \"\$(readlink -f '$SERWIS/current')\" '$SERWIS/prev'"
zrob "sudo ln -sfn '$W' '$SERWIS/current'"
zrob "sudo systemctl restart e-kancelaria"

krok "4. Kontrola powdrożeniowa"
zrob "sleep 4"
for u in / /przepisy /przepisy/kodeks-cywilny/art-118 /rozwod /rozwod/katowice /porady/alimenty-jak-uzyskac /sitemap-index.xml /robots.txt /apple-icon /silnik/stan; do
  zrob "printf '   %-45s %s\n' '$u' \"\$(curl -s -o /dev/null -w '%{http_code}' https://e-kancelaria.app$u)\""
done
echo
echo "Wycofanie: $0 --wycofaj"
