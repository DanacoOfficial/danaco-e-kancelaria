#!/usr/bin/env bash
# shellcheck disable=SC2029  # ścieżki katalogów na nexusie rozwija celowo strona lokalna
# Wydanie witryny e-kancelaria.app na danaco-server — wyłącznie z zatwierdzonego commita.
#
#   release-website.sh                          podgląd kroków, niczego nie zmienia
#   release-website.sh --bramki                 tylko bramki dla HEAD (eslint, tsc, vitest, Worker, proxy, alarm, monitoring zewnętrzny, generator PDF, retencja)
#   release-website.sh --test-run NAZWA            bramki + budowa + wydanie releases/<data>-NAZWA + instancja próbna :4001
#   release-website.sh --wykonaj NAZWA          jak --test-run, potem atomowe przełączenie current, restart i kontrola;
#                                             nieudana kontrola produkcji = samoczynne wycofanie
#   release-website.sh --przelacz KATALOG       przełączenie current na gotowe wydanie (także ręczne wycofanie)
#   release-website.sh --rollback                powrót do wydania zapisanego w releases/.poprzednie
#   release-website.sh --lista                  wydania: commit, bramki, data
#
# Źródło: HEAD repozytorium REPO (domyślnie repositories/aplikacja; można wskazać kopię roboczą git worktree).
# Drzewo musi być czyste; do budowy idzie `git archive HEAD`, nigdy pliki z dysku.
# Zależności: npm ci na danaco-nexus (tu nie instalujemy narzędzi), pamięć podręczna wg skrótu package-lock.json.
# Bramki i budowa biegną NA danaco-server tym samym node co usługa (zgodność z produkcją: czcionki, ścieżki).
# Zmienne: REPO, ESLINT_MAKS_OSTRZEZEN (33), WYMUS=1 (przełączenie mimo bramek), BEZ_WYPCHNIECIA=1.
set -euo pipefail

KORZEN=/danaco-server/danaco-projects/e-kancelaria-app
REPO=${REPO:-$KORZEN/repositories/aplikacja}
REL=$KORZEN/releases/e-kancelaria
BUD=$KORZEN/build/releases
ZAL=$KORZEN/build/zaleznosci
ENVF=/etc/danaco/secrets/e-kancelaria-app/ekancelaria.env
NODE=/danaco-server/danaco-services/runtimes/node/app/bin/node
PY=/usr/bin/python3
NEXUS=danaco-nexus
CACHE=$KORZEN/environments/production/data/witryna/next-cache
GRUPA=danaco-projekty
USLUGA=e-kancelaria
PORT_PROBY=4001
ESLINT_MAKS_OSTRZEZEN=${ESLINT_MAKS_OSTRZEZEN:-33}
PRODUKCJA=https://e-kancelaria.app
CF_STREFA=77919870cd6654776f6c5e1ede5a39f3
TRYB=${1:-}

krok() { printf '\n== %s\n' "$1"; }
blad() { printf 'BŁĄD: %s\n' "$1" >&2; exit "${2:-2}"; }

# Reguła pamięci Cloudflare (09.10.2026) trzyma strony prerenderowane apex według s-maxage (do roku), więc każda
# zmiana wydania czyści pamięć hosta e-kancelaria.app. Token z /etc/danaco/secrets/api/cloudflare.env na nexusie idzie do curl
# przez stdin (printf jest wbudowany), nie w argumentach procesu.
wyczysc_cloudflare() {
  local proba wynik
  for proba in 1 2 3; do
    wynik=$(ssh "$NEXUS" "set -a; . /etc/danaco/secrets/api/cloudflare.env; set +a; printf 'Authorization: Bearer %s\n' \"\$DANACO_CF_TOKEN_PAMIECI_EKANCELARIA\" \
      | curl -sS --max-time 30 -X POST https://api.cloudflare.com/client/v4/zones/$CF_STREFA/purge_cache \
          -H @- -H 'Content-Type: application/json' --data '{\"hosts\":[\"e-kancelaria.app\"]}'" </dev/null 2>&1 || true)
    if [[ "$wynik" =~ \"success\":[[:space:]]*true ]]; then
      echo "   pamięć Cloudflare wyczyszczona (host e-kancelaria.app, próba $proba)"
      return 0
    fi
  done
  echo "   UWAGA: czyszczenie pamięci Cloudflare nieudane: $(printf '%s' "$wynik" | tr -d '\n' | cut -c1-200)"
  return 1
}

# Adresy kontrolowane po starcie wydania: [kod oczekiwany] ścieżka.
# /apple-icon.png zamiast /apple-icon: przepisanie robi Caddy, instancja próbna go nie ma.
ADRESY=(/ /przepisy /przepisy/kodeks-cywilny/art-118 /cennik /regulamin /rozwod/katowice /porady/alimenty-jak-uzyskac
        /sitemap-index.xml /robots.txt /apple-icon.png /api/health)
GENERATOR_PDF=${GENERATOR_PDF:-http://127.0.0.1:3500}

kontrola() {  # $1 = adres bazowy; zwraca 1 przy pierwszym kodzie innym niż 200
  local baza=$1 zle=0 kod
  for u in "${ADRESY[@]}"; do
    kod=$(curl -s -o /dev/null -w '%{http_code}' --max-time 30 --retry 20 --retry-delay 1 --retry-connrefused "$baza$u" || true)
    printf '   %-45s %s\n' "$u" "$kod"
    [ "$kod" = 200 ] || zle=1
  done
  # Pismo i raport wydajemy tylko jako PDF ze składu generatora (infrastruktura/generator-pdf);
  # trasa pisma bez danych sprawy odpowiada 400, a gotowość generatora sprawdza GET /stan.
  kod=$(curl -s -o /dev/null -w '%{http_code}' --max-time 30 -X POST "$baza/api/pismo" \
        -H "Origin: $PRODUKCJA" -H 'Content-Type: application/json' --data '{}' || true)
  printf '   %-45s %s\n' "POST /api/pismo (bez danych)" "$kod"
  [ "$kod" = 400 ] || zle=1
  kod=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$GENERATOR_PDF/stan" || true)
  printf '   %-45s %s\n' "GET generator PDF /stan" "$kod"
  [ "$kod" = 200 ] || zle=1
  return $zle
}

pole() { sed -n "s/^$2=//p" "$1/WYDANIE" 2>/dev/null | head -1; }

# rollback point wydania (rollback-points.sh: kopia bazowa i przyrosty); jego błąd nie cofa wydania.
rollback_point() {
  "$(dirname "$(readlink -f "$0")")/rollback-points.sh" utworz --zrodlo release-website --opis "$1" \
    || echo "   uwaga: rollback point nie powstał (produkcja bez zmian); ręcznie: rollback-points.sh utworz"
}

# Wydanie dopuszczone do produkcji: dodatni wynik bramek i instancji próbnej tego wydania albo zapis, że już
# działało na produkcji (powrót do wcześniejszej wersji). Brak wpisu, wartość nieznana albo „niezaliczone”
# blokują przełączenie; świadome obejście to WYMUS=1 (audyt 08.10.2026, OPS-02).
dopuszczone() {  # $1 = katalog wydania
  { [ "$(pole "$1" bramki)" = zaliczone ] && [ "$(pole "$1" proba)" = zaliczona ]; } || [ -n "$(pole "$1" produkcja)" ]
}

przelacz() {  # $1 = katalog wydania; przełączenie atomowe (rename dowiązania), restart i kontrola
  local cel; cel=$(readlink -f "$1")
  [ -f "$cel/server.js" ] || blad "$cel nie jest wydaniem (brak server.js)"
  [[ "$(dirname "$cel")" == "$REL" ]] || blad "$cel leży poza $REL"
  [ "$(readlink "$cel/.next/cache" 2>/dev/null)" = "$CACHE" ] \
    || blad "$cel nie ma .next/cache -> $CACHE (ISR pisałby w katalogu tylko do odczytu)"
  if ! dopuszczone "$cel" && [ "${WYMUS:-}" != 1 ]; then
    blad "$cel bez zaliczonych bramek i instancji próbnej (bramki=$(pole "$cel" bramki), proba=$(pole "$cel" proba)); świadome przełączenie: WYMUS=1 $0 --przelacz $cel"
  fi
  local pop; pop=$(readlink -f "$REL/current")
  [ "$pop" = "$cel" ] && { echo "current już wskazuje $cel"; return 0; }
  echo "current: $pop -> $cel"
  ln -sfn "$(basename "$cel")" "$REL/.current.nowy"
  mv -Tf "$REL/.current.nowy" "$REL/current"
  basename "$pop" > "$REL/.poprzednie"
  # Restart i kontrola w jednej gałęzi (OPS-01): nieudany restart przy set -e kończył skrypt przed wycofaniem.
  # Czyszczenie pamięci Cloudflare przed kontrolą; bez niego strony z pamięci wskazywałyby skrypty starego wydania.
  if sudo systemctl restart "$USLUGA" && wyczysc_cloudflare && kontrola "$PRODUKCJA"; then
    echo "produkcja=$(date -u +%FT%TZ)" >> "$cel/WYDANIE" 2>/dev/null || true
    echo "   kontrola produkcji: zaliczona; wycofanie: $0 --rollback"
    return 0
  fi
  echo "   restart, czyszczenie pamięci Cloudflare albo kontrola produkcji NIEUDANE — wracam do $pop"
  ln -sfn "$(basename "$pop")" "$REL/.current.nowy"
  mv -Tf "$REL/.current.nowy" "$REL/current"
  basename "$cel" > "$REL/.poprzednie"
  sudo systemctl restart "$USLUGA" || echo "   UWAGA: restart wydania $(basename "$pop") po wycofaniu także się nie udał"
  wyczysc_cloudflare || echo "   UWAGA: wyczyść ręcznie pamięć Cloudflare hosta e-kancelaria.app (panel: Caching → Purge Cache → hostname)"
  kontrola "$PRODUKCJA" || echo "   UWAGA: kontrola po wycofaniu niezaliczona — sprawdź usługę $USLUGA"
  return 3
}

case "$TRYB" in
  --przelacz)
    [ -n "${2:-}" ] || { echo "podaj katalog wydania:"; ls -1d "$REL"/20*; exit 2; }
    przelacz "$2"; rollback_point "przełączenie na $(basename "$2")"; exit 0 ;;
  --rollback)
    [ -s "$REL/.poprzednie" ] || blad "brak $REL/.poprzednie — użyj --przelacz KATALOG"
    przelacz "$REL/$(cat "$REL/.poprzednie")"; rollback_point "wycofanie aplikacji"; exit 0 ;;
  --lista)
    for w in "$REL"/20*; do
      printf '%-32s %-9s %-14s %s\n' "$(basename "$w")" "$(pole "$w" commit | cut -c1-8)" \
        "$(pole "$w" bramki || true)" "$(pole "$w" data)"
    done
    echo "current -> $(readlink "$REL/current")"; exit 0 ;;
  ""|--bramki|--test-run|--wykonaj) ;;
  *) sed -n '2,19p' "$0"; exit 2 ;;
esac

NAZWA=${2:-}
if [ "$TRYB" = --test-run ] || [ "$TRYB" = --wykonaj ]; then
  [[ "$NAZWA" =~ ^[a-z0-9][a-z0-9-]{1,40}$ ]] || blad "podaj NAZWĘ wydania (małe litery, cyfry, '-')"
fi
SHA=$(git -C "$REPO" rev-parse HEAD)
KROTKI=${SHA:0:8}
W=$REL/$(date -u +%Y-%m-%d)-${NAZWA:-podglad}
ZB=$BUD/$(date -u +%Y%m%d-%H%M%S)-${NAZWA:-bramki}-$KROTKI
DZIENNIK=$ZB.log

krok "0. Źródło: $REPO @ $KROTKI ($(git -C "$REPO" log -1 --format=%s | cut -c1-70))"
[ -z "$(git -C "$REPO" status --porcelain --untracked-files=no)" ] \
  || blad "drzewo $REPO ma niezatwierdzone zmiany — wydanie tylko z zatwierdzonego commita"
if [ "$TRYB" = --wykonaj ] && [ "${BEZ_WYPCHNIECIA:-}" != 1 ] && [ -z "$(git -C "$REPO" branch -r --contains "$SHA")" ]; then
  blad "commit $KROTKI nie jest na origin — wypchnij go (albo BEZ_WYPCHNIECIA=1)"
fi
[ -e "$W" ] && [ -n "$NAZWA" ] && blad "$W już istnieje — podaj inną nazwę"
if [ -z "$TRYB" ]; then
  cat <<EOF
   [podgląd] git archive $KROTKI aplikacja worker infrastruktura -> $ZB
   [podgląd] daty-zmian.mjs na historii commita; npm ci na $NEXUS (pamięć: $ZAL/<część>-<skrót locka>)
   [podgląd] bramki tu, node $($NODE -v): eslint (maks. $ESLINT_MAKS_OSTRZEZEN ostrz.), tsc, vitest; Worker: tsc, vitest; proxy, przepisy-proxy i instytucji, alarm, monitoring zewnętrzny, generator PDF i retencja: unittest
   [podgląd] next build (NEXT_PUBLIC_* z $ENVF) -> $W (standalone + .next/static + public, grupa $GRUPA)
   [podgląd] instancja próbna 127.0.0.1:$PORT_PROBY + kontrola (trasa pisma PDF, generator PDF /stan)
   [podgląd] --wykonaj: mv -T current, systemctl restart $USLUGA, czyszczenie pamięci Cloudflare (host e-kancelaria.app), kontrola $PRODUKCJA, samoczynne wycofanie
EOF
  exit 0
fi

exec 9>"$KORZEN/build/.release.lock"
flock -n 9 || blad "trwa inne wydanie (build/.release.lock)"
mkdir -p "$BUD" "$ZAL"
exec > >(tee -a "$DZIENNIK") 2>&1
echo "   dziennik: $DZIENNIK"

krok "1. Eksport commita $KROTKI"
mkdir -p "$ZB"
git -C "$REPO" archive "$SHA" aplikacja worker infrastruktura | tar -x -C "$ZB"
# daty-zmian.mjs czyta historię git: kopia ma tylko pliki, więc dostaje repozytorium i indeks tego commita.
GD=$(git -C "$REPO" rev-parse --absolute-git-dir)
GIT_INDEX_FILE=$ZB/.indeks GIT_DIR=$GD GIT_WORK_TREE=$ZB git read-tree "$SHA"
(cd "$ZB/aplikacja" && GIT_DIR=$GD GIT_WORK_TREE=$ZB GIT_INDEX_FILE=$ZB/.indeks GIT_OPTIONAL_LOCKS=0 \
  "$NODE" scripts/daty-zmian.mjs)
rm -f "$ZB/.indeks"
cmp -s <(git -C "$REPO" show "$SHA:aplikacja/src/data/daty-zmian.json") "$ZB/aplikacja/src/data/daty-zmian.json" \
  || echo "   uwaga: daty-zmian.json z historii różni się od zatwierdzonego (wydanie ma daty z historii commita)"

zaleznosci() {  # $1 = część (aplikacja|worker); node_modules z pamięci albo npm ci na nexusie
  local czesc=$1 skrot dz zd
  skrot=$(sha256sum "$ZB/$czesc/package-lock.json" | cut -c1-16)
  dz=$ZAL/$czesc-$skrot
  if [ ! -d "$dz/node_modules" ]; then
    echo "   npm ci ($czesc) na $NEXUS"
    zd=$(ssh "$NEXUS" 'mktemp -d /tmp/ekancelaria-zaleznosci.XXXXXX' </dev/null)
    [[ "$zd" == /tmp/ekancelaria-zaleznosci.* ]] || blad "nie powstał katalog na $NEXUS" 3
    rsync -a "$ZB/$czesc/package.json" "$ZB/$czesc/package-lock.json" "$NEXUS:$zd/" </dev/null
    ssh "$NEXUS" "cd $zd && npm ci --ignore-scripts --no-audit --no-fund >/dev/null" </dev/null
    mkdir -p "$dz.tmp"
    rsync -a "$NEXUS:$zd/node_modules" "$dz.tmp/" </dev/null
    ssh "$NEXUS" "rm -rf $zd" </dev/null
    mv -T "$dz.tmp" "$dz"
  else
    echo "   node_modules ($czesc) z pamięci $dz"
  fi
  # Twarde dowiązania: bez kopiowania danych, budowa nie zmienia plików pamięci.
  cp -al "$dz/node_modules" "$ZB/$czesc/node_modules"
}

krok "2. Zależności"
zaleznosci aplikacja
zaleznosci worker

krok "3. Bramki na $(hostname) (node $($NODE -v), python $($PY -V | cut -d' ' -f2))"
WYNIKI=()
bramka() {  # $1 = nazwa, $2 = katalog, reszta = polecenie
  local nazwa=$1 kat=$2; shift 2
  printf -- '-- %s\n' "$nazwa"
  if (cd "$kat" && CI=1 NEXT_TELEMETRY_DISABLED=1 VITE_CONFIG_NATIVE_IGNORE_WARNING=true "$@"); then WYNIKI+=("$nazwa:ok"); else WYNIKI+=("$nazwa:BLAD"); fi
}
PATH=$(dirname "$NODE"):$PATH
export PATH
bramka eslint "$ZB/aplikacja" "$NODE" node_modules/eslint/bin/eslint.js . --max-warnings "$ESLINT_MAKS_OSTRZEZEN"
bramka tsc "$ZB/aplikacja" "$NODE" node_modules/typescript/bin/tsc --noEmit --incremental false
bramka vitest "$ZB/aplikacja" "$NODE" node_modules/vitest/vitest.mjs run
bramka tsc-worker "$ZB/worker" "$NODE" node_modules/typescript/bin/tsc --noEmit
bramka vitest-worker "$ZB/worker" "$NODE" node_modules/vitest/vitest.mjs run
bramka proxy "$ZB" "$PY" -W ignore::ResourceWarning -m unittest discover -s infrastruktura/analysis-proxy -p 'test_*.py'
bramka alarm "$ZB" "$PY" -m unittest discover -s infrastruktura/monitoring -p 'test_*.py'
bramka external-monitor "$ZB" "$PY" -W ignore::ResourceWarning -m unittest discover -s infrastruktura/external-monitor -p 'test_*.py'
bramka generator-pdf "$ZB" "$PY" -W ignore::ResourceWarning -m unittest discover -s infrastruktura/generator-pdf -p 'test_*.py'
bramka retencja "$ZB" "$PY" -m unittest discover -s infrastruktura/retencja -p 'test_*.py'
bramka przepisy-proxy "$ZB" "$PY" -W ignore::ResourceWarning -m unittest discover -s infrastruktura/przepisy-proxy -p 'test_*.py'
bramka instytucje-proxy "$ZB" "$PY" -W ignore::ResourceWarning -m unittest discover -s infrastruktura/instytucje-proxy -p 'test_*.py'
BRAMKI=zaliczone
for w in "${WYNIKI[@]}"; do [[ "$w" == *:ok ]] || BRAMKI=niezaliczone; done
echo "   wynik: ${WYNIKI[*]} => $BRAMKI"
if [ "$TRYB" = --bramki ]; then
  rm -rf "$ZB"
  [ "$BRAMKI" = zaliczone ]; exit $?
fi
if [ "$BRAMKI" != zaliczone ] && [ "$TRYB" = --wykonaj ]; then
  blad "bramki niezaliczone — wydanie produkcyjne przerwane (katalog budowy zostaje: $ZB)" 4
fi

krok "4. Budowa (next build, NEXT_PUBLIC_* z $ENVF)"
# Do budowy idą wyłącznie zmienne NEXT_PUBLIC_* (wkompilowane w klienta, jawne).
# shellcheck disable=SC2024  # sudo tylko do odczytu sekretów; zapis do katalogu budowy konta wdrażającego
sudo grep '^NEXT_PUBLIC_' "$ENVF" > "$ZB/aplikacja/.env.production.local"
(cd "$ZB/aplikacja" && NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 "$NODE" node_modules/next/dist/bin/next build)

krok "5. Wydanie $W"
T=$W.tmp
mkdir -p "$T/.next"
rsync -a "$ZB/aplikacja/.next/standalone/" "$T/"
rsync -a "$ZB/aplikacja/.next/static" "$T/.next/"
# Pliki /_next/static wydań z ostatnich 7 dni: strony z pamięci Cloudflare i Google odwołują się do starych skrótów,
# a bez nich dostawały 404 (GSC 10.10). Nazwy zawierają skrót treści, więc --ignore-existing niczego nie nadpisuje.
# Okno 7 dni liczy się po czasie modyfikacji PLIKÓW (rsync -a zachowuje go przy kopiowaniu), nie katalogu .next/static:
# katalog po scaleniu dziedziczył czas ostatniego źródła i wydanie wypadało z okna wcześniej niż po 7 dniach (audyt W2-09).
for ZRODLO_STATIC in "$REL"/20*/.next/static; do
  [ -d "$ZRODLO_STATIC" ] && [[ "$ZRODLO_STATIC" != *.tmp/* ]] || continue
  (cd "$ZRODLO_STATIC" && find . -type f -mtime -7 -print0) \
    | rsync -a --ignore-existing --from0 --files-from=- "$ZRODLO_STATIC/" "$T/.next/static/"
done
rsync -a "$ZB/aplikacja/public" "$T/"
rm -f "$T"/.env*
# Wydanie jest tylko do odczytu; pamięć podręczna ISR żyje w environments/production/data/witryna.
rm -rf "$T/.next/cache"
ln -s "$CACHE" "$T/.next/cache"
[ -f "$T/server.js" ] && [ -f "$T/.next/BUILD_ID" ] && [ -d "$T/.next/static" ] || blad "niekompletne wydanie w $T" 3
cat > "$T/WYDANIE" <<EOF
commit=$SHA
opis=$(git -C "$REPO" log -1 --format=%s "$SHA" | tr -d '\n' | cut -c1-200)
galaz=$(git -C "$REPO" rev-parse --abbrev-ref HEAD)
data=$(date -u +%FT%TZ)
budowa=$(hostname) $ZB (git archive, czyste drzewo)
node=$($NODE -v)
build_id=$(cat "$T/.next/BUILD_ID")
bramki=$BRAMKI
bramki_szczegoly=${WYNIKI[*]}
dziennik=$DZIENNIK
EOF
chgrp -R "$GRUPA" "$T"
chmod -R u+rwX,g=rX,o=rX "$T"   # BEZ-5: kod wydania bez zapisu dla grupy
chmod 3755 "$T"
mv -T "$T" "$W"
echo "   $(du -sh "$W" | cut -f1)  $W"

krok "6. Instancja próbna 127.0.0.1:$PORT_PROBY (osobna pamięć ISR)"
! ss -ltn "sport = :$PORT_PROBY" | grep -q LISTEN || blad "port $PORT_PROBY zajęty" 3
PC=$ZB/proba-cache
install -d -m 2777 "$PC"
ln -sfn "$PC" "$W/.next/cache"
# shellcheck disable=SC2024  # dziennik próby w katalogu budowy konta wdrażającego
sudo -u danaco-e-kancelaria-site setsid bash -c "set -a; . '$ENVF'; set +a; cd '$W' && \
  PORT=$PORT_PROBY HOSTNAME=127.0.0.1 NODE_ENV=production exec '$NODE' server.js" >"$ZB/proba.log" 2>&1 < /dev/null &
PROBA=zaliczona
kontrola "http://127.0.0.1:$PORT_PROBY" || PROBA=nieudana
sudo fuser -k -TERM "$PORT_PROBY/tcp" >/dev/null 2>&1 || true
ln -sfn "$CACHE" "$W/.next/cache"
echo "proba=$PROBA" >> "$W/WYDANIE"
echo "   instancja próbna: $PROBA (dziennik $ZB/proba.log)"
grep -iE 'error|ENOENT' "$ZB/proba.log" | head -5 || true

if [ "$TRYB" = --test-run ]; then
  cp "$ZB/proba.log" "$ZB.proba.log"
  sudo rm -rf "$ZB"
  echo
  echo "Wydanie gotowe, produkcja bez zmian. Bramki: $BRAMKI, próba: $PROBA."
  if [ "$BRAMKI" = zaliczone ] && [ "$PROBA" = zaliczona ]; then
    echo "Przełączenie: $0 --przelacz $W"
  else
    echo "Przełączenie zablokowane (bramki/próba). Dzienniki: $DZIENNIK, $ZB.proba.log"
  fi
  exit 0
fi
[ "$PROBA" = zaliczona ] || blad "instancja próbna nie przeszła kontroli — produkcja bez zmian ($ZB)" 4

krok "7. Przełączenie produkcji"
cp "$ZB/proba.log" "$ZB.proba.log"
przelacz "$W"
sudo rm -rf "$ZB"
rollback_point "wydanie $(basename "$W") @ $KROTKI"
echo "Wycofanie: $0 --rollback"
