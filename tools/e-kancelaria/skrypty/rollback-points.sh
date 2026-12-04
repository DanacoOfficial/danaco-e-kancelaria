#!/usr/bin/env bash
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
# rollback points wydań e-kancelaria.app: jedna kopia bazowa i przyrosty (twarde dowiązania), jeden punkt na wydanie.
#
#   rollback-points.sh utworz [opcje]          punkt z obecnego stanu produkcji (domyślnie id = data i godzina UTC
#                                                  RRRR-MM-DD-GGMMSS; podane istniejące id jest aktualizowane), potem przytnij
#   rollback-points.sh lista                   punkty: stan, wydania, Worker, przyrost na dysku
#   rollback-points.sh przywroc ID [--wykonaj] [--tylko aplikacja|engine|worker] [--z-workerem] [--do KATALOG]
#                                                  bez --wykonaj tylko podgląd; --do KATALOG = pełna kopia punktu
#                                                  do KATALOG/ID bez dotykania produkcji
#   rollback-points.sh przytnij [--zostaw N]   usuwa punkty starsze niż N najnowszych (bez kosza, patrz usun_drzewo); N >= 90
#
# Opcje utworz: --id RRRR-MM-DD[-etykieta]  --opis TEKST  --zrodlo NAZWA  --stan-z CZAS_ISO
#   --aplikacja KATALOG  --engine-production KATALOG|brak  --engine-staging KATALOG|brak
#   --worker-commit SHA  --worker-wersja ID_WERSJI_CLOUDFLARE  (bez nich: przejęte z poprzedniego punktu)
#
# Punkt: punkty/<id>/PUNKT (opis stanu) i wydania/{aplikacja,engine}/<nazwa wydania>/ (pliki tylko do odczytu).
# Pliki niezmienione względem innych punktów są twardymi dowiązaniami (rsync --link-dest, hardlink -t),
# więc każdy punkt jest kompletny, a na dysku zajmuje tylko przyrost. Kod źródłowy jest w git (commity w PUNKT).
#
# Katalog cofnięcia engine z plugin (Danaco Core LexAI Pro): te same zasady, osobny katalog
# build/rollback-points-analysis/, jedna wersja engine albo plugin na punkt:
#   rollback-points.sh --engine utworz --release KATALOG [--rodzaj engine|plugin] [--rola TEKST]
#                                          [--id ID] [--opis TEKST] [--zrodlo NAZWA] [--stan-z CZAS_ISO]
#   rollback-points.sh --engine lista | przytnij [--zostaw N]
#   rollback-points.sh --engine przywroc ID [--wykonaj] [--do KATALOG]
#                                                  engine: odtworzenie wydania i --rollback; plugin: tylko --do KATALOG
# Od P11.7 (monorepo) wydania witryny i engine robi danaco-managed-deploy --program website|analysis: punkt przechowuje
# kopie wydań, a przywrócenie witryny albo engine idzie przez --rollback --release silnika (rejestr releases/<program>/rollback).
# Punkty leżą w build/rollback-points{,-analysis} (releases/<program>/ należy do silnika).
set -euo pipefail

KORZEN=/srv/projects/danaco-e-kancelaria
PP=${PUNKTY_KATALOG:-$KORZEN/build/rollback-points}
PUNKTY=$PP/punkty
REL_APL=${PUNKTY_RELEASES:-$KORZEN/releases/website}
REL_SIL=${PUNKTY_RELEASES_ENGINE:-$KORZEN/releases/analysis}
SRODOWISKA=$KORZEN/environments
APL_PRODUKCJA=$SRODOWISKA/production/website/current
SIL_PRODUKCJA=$SRODOWISKA/production/analysis/current
SIL_STAGING=$SRODOWISKA/staging/analysis/current
SILNIK_WYDAN=/danaco-server/danaco-config/danaco-code-cli-config/deploy/danaco-managed-deploy
SKRYPTY=$(dirname "$(readlink -f "$0")")
REPO=${REPO:-$KORZEN/repository}
GRUPA=danaco-projekty
MINIMUM=90
MAKS_LINK_DEST=19
SKLAD=pelny
if [ "${1:-}" = --engine ]; then
  SKLAD=engine
  PP=${PUNKTY_KATALOG_ENGINE:-$KORZEN/build/rollback-points-analysis}
  PUNKTY=$PP/punkty
  shift
fi

blad() { printf 'BŁĄD: %s\n' "$1" >&2; exit "${2:-2}"; }

# Usunięcie drzewa punktu bez kosza: kosz odmawia przyjęcia plików tylko do odczytu współdzielonych twardymi
# dowiązaniami, a ich treść zostaje w innych punktach albo w releases/.
usun_drzewo() {  # $1 = katalog
  local pusty
  [ -d "$1" ] || return 0
  pusty=$(mktemp -d "${TMPDIR:-/tmp}/punkt-pusty.XXXXXX")
  # Katalogi wydań mają bit lepki (3755), a pliki bywają własnością root (twarde dowiązania wydań budowanych przez sudo):
  # usunąć je może tylko root. Treść zostaje w innych punktach albo w releases/.
  sudo rsync -a --delete "$pusty/" "$1/"
  sudo rmdir "$1"
  rmdir "$pusty"
}
pole() { sed -n "s/^$2=//p" "$1" 2>/dev/null | head -1; }
# Katalog kodu engine w wydaniu: od P11.7 services/e-kancelaria/analysis (z WYDANIE), wcześniej korzeń wydania.
kod_engine() { if [ -f "$1/services/e-kancelaria/analysis/engine/server.py" ]; then echo "$1/services/e-kancelaria/analysis"; else echo "$1"; fi; }

# Punkty od najnowszego: porządek wg stan_z (czas stanu produkcji), potem id.
punkty_od_najnowszego() {
  local p
  [ -d "$PUNKTY" ] || return 0
  for p in "$PUNKTY"/*/; do
    [ -f "$p/PUNKT" ] || continue
    printf '%s\t%s\n' "$(pole "$p/PUNKT" stan_z)" "$(basename "$p")"
  done | sort -r | cut -f2
}

blokada() {
  mkdir -p "$PUNKTY"
  exec 8>"$PP/.blokada"
  flock -w 600 8 || blad "inny proces pracuje na punktach ($PP/.blokada)"
}

# Kopia wydania do punktu z dowiązaniami do wydań tego samego rodzaju w innych punktach.
kopiuj_release() {  # $1 = rodzaj (aplikacja|engine), $2 = katalog wydania, $3 = katalog punktu
  local rodzaj=$1 zrodlo=$2 punkt=$3 nazwa cel p d n=0 opcje=()
  nazwa=$(basename "$zrodlo")
  cel=$punkt/releases/$rodzaj/$nazwa
  for p in $(punkty_od_najnowszego); do
    for d in "$PUNKTY/$p/releases/$rodzaj"/*/; do
      [ -d "$d" ] && [ "$(readlink -f "$d")" != "$(readlink -f "$cel" 2>/dev/null || true)" ] || continue
      opcje+=(--link-dest="${d%/}")
      n=$((n + 1)); [ "$n" -lt "$MAKS_LINK_DEST" ] || break 2
    done
  done
  # Pliki tylko do odczytu (twarde dowiązanie jest wspólne dla wielu punktów), katalogi zapisywalne dla właściciela.
  mkdir -p "$cel"
  rsync -a --delete --chmod=Fa-w,Du+w "${opcje[@]}" "$zrodlo/" "$cel/"
}

utworz() {
  local id="" opis="" zrodlo=reczne stan_z="" apl="" sp="" sprz="" wc="" ww="" poprzedni nowy
  while [ $# -gt 0 ]; do
    case "$1" in
      --id) id=$2; shift 2 ;;
      --opis) opis=$2; shift 2 ;;
      --zrodlo) zrodlo=$2; shift 2 ;;
      --stan-z) stan_z=$2; shift 2 ;;
      --aplikacja) apl=$2; shift 2 ;;
      --engine-production) sp=$2; shift 2 ;;
      --engine-staging) sprz=$2; shift 2 ;;
      --worker-commit) wc=$2; shift 2 ;;
      --worker-wersja) ww=$2; shift 2 ;;
      *) blad "nieznana opcja utworz: $1" ;;
    esac
  done
  id=${id:-$(date -u +%F-%H%M%S)}
  [[ "$id" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}(-[a-z0-9][a-z0-9-]{0,40})?$ ]] || blad "id: RRRR-MM-DD[-etykieta]"
  stan_z=${stan_z:-$(date -u +%FT%TZ)}
  apl=$(readlink -f "${apl:-$APL_PRODUKCJA}")
  [ -f "$apl/server.js" ] && [ -f "$apl/WYDANIE" ] || blad "$apl nie jest wydaniem aplikacji"
  [ "$sp" = brak ] || { sp=$(readlink -f "${sp:-$SIL_PRODUKCJA}"); [ -f "$(kod_engine "$sp")/engine/server.py" ] || blad "$sp nie jest wydaniem engine"; }
  [ "$sprz" = brak ] || { sprz=$(readlink -f "${sprz:-$SIL_STAGING}"); [ -f "$(kod_engine "$sprz")/engine/server.py" ] || blad "$sprz nie jest wydaniem engine"; }

  blokada
  # Wersja Workera bez podania: z aktualizowanego punktu o tym id, a gdy go nie ma — z najnowszego punktu.
  poprzedni=$id
  [ -f "$PUNKTY/$id/PUNKT" ] || poprzedni=$(punkty_od_najnowszego | head -1 || true)
  if [ -z "$wc" ] && [ -z "$ww" ] && [ -n "$poprzedni" ]; then
    wc=$(pole "$PUNKTY/$poprzedni/PUNKT" worker_commit); ww=$(pole "$PUNKTY/$poprzedni/PUNKT" worker_wersja)
  fi
  nowy=$PUNKTY/$id
  [ -d "$nowy" ] && echo "== aktualizacja punktu $id" || echo "== nowy punkt $id"
  mkdir -p "$nowy/releases"
  chmod u+w "$nowy" "$nowy/releases" "$nowy"/releases/* 2>/dev/null || true
  # Wydania spoza obecnego stanu znikają z punktu (aktualizacja punktu o podanym id).
  local zostaja=("$(basename "$apl")") w
  [ "$sp" = brak ] || zostaja+=("$(basename "$sp")")
  [ "$sprz" = brak ] || zostaja+=("$(basename "$sprz")")
  for w in "$nowy"/releases/*/*/; do
    [ -d "$w" ] || continue
    printf '%s\n' "${zostaja[@]}" | grep -qx "$(basename "$w")" && continue
    usun_drzewo "${w%/}"
  done
  kopiuj_release aplikacja "$apl" "$nowy"
  [ "$sp" = brak ] || kopiuj_release engine "$sp" "$nowy"
  [ "$sprz" = brak ] || [ "$sprz" = "$sp" ] || kopiuj_release engine "$sprz" "$nowy"
  # Pliki równe treścią, a różne czasem zmiany (każda budowa nadaje nowe czasy) też stają się jednym plikiem.
  local drzewa=("$nowy") p
  for p in $(punkty_od_najnowszego | grep -vx "$id" | head -3); do drzewa+=("$PUNKTY/$p"); done
  hardlink -q -t -m "${drzewa[@]}" >/dev/null 2>&1 || echo "   uwaga: hardlink nie scalił plików (punkt kompletny, większy przyrost)"
  chmod u+w "$nowy"
  cat > "$nowy/PUNKT.tmp" <<EOF
id=$id
stan_z=$stan_z
utworzony=$(date -u +%FT%TZ)
zrodlo=$zrodlo
opis=$opis
aplikacja_release=$(basename "$apl")
aplikacja_commit=$(pole "$apl/WYDANIE" commit)
engine_production_release=$(if [ "$sp" = brak ]; then echo brak; else basename "$sp"; fi)
engine_production_commit=$([ "$sp" = brak ] || pole "$(kod_engine "$sp")/WYDANIE" commit)
engine_staging_release=$(if [ "$sprz" = brak ]; then echo brak; else basename "$sprz"; fi)
worker_commit=${wc:-nieznany}
worker_wersja=${ww:-nieznana}
repozytorium_glowna=$(git -C "$REPO" rev-parse main 2>/dev/null || echo nieznany)
EOF
  mv -f "$nowy/PUNKT.tmp" "$nowy/PUNKT"
  chgrp -R "$GRUPA" "$nowy" 2>/dev/null || true
  chmod a-w "$nowy/PUNKT"
  echo "   punkt $id: aplikacja $(basename "$apl"), engine $(if [ "$sp" = brak ]; then echo brak; else basename "$sp"; fi), przyrost $(przyrost "$id")"
  flock -u 8
  przytnij
}

# Wersja engine albo plugin odłożona do katalogu cofnięcia (--engine): jedno wydanie na punkt, przyrost
# na twardych dowiązaniach z wcześniejszymi wersjami tego samego rodzaju.
utworz_engine() {
  local id="" opis="" zrodlo=reczne stan_z="" wyd="" rodzaj=engine rola="" nowy w
  while [ $# -gt 0 ]; do
    case "$1" in
      --id) id=$2; shift 2 ;;
      --opis) opis=$2; shift 2 ;;
      --zrodlo) zrodlo=$2; shift 2 ;;
      --stan-z) stan_z=$2; shift 2 ;;
      --release) wyd=$2; shift 2 ;;
      --rodzaj) rodzaj=$2; shift 2 ;;
      --rola) rola=$2; shift 2 ;;
      *) blad "nieznana opcja utworz: $1" ;;
    esac
  done
  id=${id:-$(date -u +%F-%H%M%S)}
  [[ "$id" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}(-[a-z0-9][a-z0-9-]{0,40})?$ ]] || blad "id: RRRR-MM-DD[-etykieta]"
  stan_z=${stan_z:-$(date -u +%FT%TZ)}
  [ -n "$wyd" ] || blad "--release KATALOG: wersja odkładana do katalogu cofnięcia"
  wyd=$(readlink -f "$wyd")
  case "$rodzaj" in
    engine) [ -f "$(kod_engine "$wyd")/engine/server.py" ] && [ -f "$(kod_engine "$wyd")/WYDANIE" ] || blad "$wyd nie jest wydaniem engine" ;;
    plugin) [ -f "$wyd/.claude-plugin/plugin.json" ] || blad "$wyd nie jest katalogiem plugin (.claude-plugin/plugin.json)" ;;
    *) blad "--rodzaj: engine albo plugin" ;;
  esac

  blokada
  nowy=$PUNKTY/$id
  [ -d "$nowy" ] && echo "== aktualizacja punktu $id" || echo "== nowy punkt $id"
  mkdir -p "$nowy/releases"
  chmod u+w "$nowy" "$nowy/releases" "$nowy"/releases/* 2>/dev/null || true
  for w in "$nowy"/releases/*/*/; do
    [ -d "$w" ] || continue
    [ "$(basename "$w")" = "$(basename "$wyd")" ] && [ "$(basename "$(dirname "$w")")" = "$rodzaj" ] && continue
    usun_drzewo "${w%/}"
  done
  kopiuj_release "$rodzaj" "$wyd" "$nowy"
  # hardlink łączy tylko pliki o tym samym właścicielu i grupie: kopia spoza releases/ ma grupę konta.
  chgrp -R "$GRUPA" "$nowy" 2>/dev/null || true
  local drzewa=("$nowy") p
  for p in $(punkty_od_najnowszego | grep -vx "$id" | head -3); do drzewa+=("$PUNKTY/$p"); done
  hardlink -q -t -m "${drzewa[@]}" >/dev/null 2>&1 || echo "   uwaga: hardlink nie scalił plików (punkt kompletny, większy przyrost)"
  chmod u+w "$nowy"
  {
    printf 'id=%s\nstan_z=%s\nutworzony=%s\nzrodlo=%s\nopis=%s\n' "$id" "$stan_z" "$(date -u +%FT%TZ)" "$zrodlo" "$opis"
    printf 'rodzaj=%s\nrola=%s\nwydanie=%s\n' "$rodzaj" "${rola:-nieokreslona}" "$(basename "$wyd")"
    printf 'wersja=%s\ncommit=%s\n' "$(pole "$(kod_engine "$wyd")/WYDANIE" wersja)" "$(pole "$(kod_engine "$wyd")/WYDANIE" commit)"
    printf 'engine_production_release=%s\n' "$(basename "$(readlink -f "$SIL_PRODUKCJA" 2>/dev/null || echo brak)")"
    printf 'repozytorium_glowna=%s\n' "$(git -C "$REPO" rev-parse main 2>/dev/null || echo nieznany)"
  } > "$nowy/PUNKT.tmp"
  mv -f "$nowy/PUNKT.tmp" "$nowy/PUNKT"
  chgrp -R "$GRUPA" "$nowy" 2>/dev/null || true
  chmod a-w "$nowy/PUNKT"
  echo "   punkt $id: $rodzaj $(basename "$wyd") (${rola:-bez roli}), przyrost $(przyrost "$id")"
  flock -u 8
  przytnij
}

# Przyrost punktu: du liczy każdy i-węzeł raz, przy pierwszym napotkanym katalogu, więc punkt liczony po wszystkich
# pozostałych pokazuje tylko własne bloki.
przyrost() {
  local id=$1 inne=() p
  for p in $(punkty_od_najnowszego); do [ "$p" = "$id" ] || inne+=("$PUNKTY/$p"); done
  du -sh "${inne[@]}" "$PUNKTY/$id" 2>/dev/null | tail -1 | cut -f1
}

lista() {
  local p f n=0
  printf '%-28s %-20s %-30s %-28s %-28s %-10s %s\n' PUNKT STAN_Z APLIKACJA ENGINE_PRODUCTION ENGINE_STAGING WORKER PRZYROST
  for p in $(punkty_od_najnowszego); do
    f=$PUNKTY/$p/PUNKT
    printf '%-28s %-20s %-30s %-28s %-28s %-10s %s\n' "$p" "$(pole "$f" stan_z)" "$(pole "$f" aplikacja_release)" \
      "$(pole "$f" engine_production_release)" "$(pole "$f" engine_staging_release)" "$(pole "$f" worker_commit | cut -c1-8)" \
      "$(przyrost "$p")"
    n=$((n + 1))
  done
  echo "punktów: $n; razem na dysku: $(du -sh "$PUNKTY" 2>/dev/null | cut -f1); produkcja teraz: aplikacja $(basename "$(readlink -f "$APL_PRODUKCJA")"), engine $(basename "$(readlink -f "$SIL_PRODUKCJA")")"
}

lista_engine() {
  local p f n=0
  printf '%-30s %-20s %-8s %-36s %-9s %-20s %s\n' PUNKT STAN_Z RODZAJ WYDANIE COMMIT ROLA PRZYROST
  for p in $(punkty_od_najnowszego); do
    f=$PUNKTY/$p/PUNKT
    printf '%-30s %-20s %-8s %-36s %-9s %-20s %s\n' "$p" "$(pole "$f" stan_z)" "$(pole "$f" rodzaj)" "$(pole "$f" wydanie)" \
      "$(pole "$f" commit | cut -c1-8)" "$(pole "$f" rola)" "$(przyrost "$p")"
    n=$((n + 1))
  done
  echo "punktów: $n; razem na dysku: $(du -sh "$PUNKTY" 2>/dev/null | cut -f1); engine na produkcji: $(basename "$(readlink -f "$SIL_PRODUKCJA")")"
}

przytnij() {
  local zostaw=$MINIMUM
  [ "${1:-}" = --zostaw ] && zostaw=${2:-}
  [[ "$zostaw" =~ ^[0-9]+$ ]] && [ "$zostaw" -ge "$MINIMUM" ] || blad "--zostaw: liczba co najmniej $MINIMUM"
  blokada
  local p n=0 usuniete=0
  for p in $(punkty_od_najnowszego); do
    n=$((n + 1)); [ "$n" -gt "$zostaw" ] || continue
    usun_drzewo "${PUNKTY:?}/$p"; usuniete=$((usuniete + 1))
    echo "   przycięty punkt $p"
  done
  echo "   przycinanie: zostaje $((n - usuniete)) punktów (próg $zostaw)"
  flock -u 8
}

# Wydanie z punktu z powrotem do katalogu wydań (gdy go tam już nie ma).
odtworz_release() {  # $1 = rodzaj, $2 = nazwa, $3 = katalog wydań, $4 = 1 gdy wykonać
  local rodzaj=$1 nazwa=$2 rel=$3 wyk=$4 zr=$PUNKTY/$ID/releases/$1/$2
  if [ -d "$rel/$nazwa" ]; then echo "   $rodzaj: wydanie $nazwa jest w $rel"; return 0; fi
  echo "   $rodzaj: odtworzenie $rel/$nazwa z punktu (rsync)"
  [ "$wyk" = 1 ] || return 0
  rsync -a --chmod=u+w "$zr/" "$rel/$nazwa.tmp/"
  chgrp -R "$GRUPA" "$rel/$nazwa.tmp"
  chmod -R u+rwX,g=rX,o=rX "$rel/$nazwa.tmp"
  [ "$rodzaj" = aplikacja ] && chmod 3755 "$rel/$nazwa.tmp"
  mv -T "$rel/$nazwa.tmp" "$rel/$nazwa"
}

# Powrót produkcji programu do wydania z punktu: silnik przyjmuje tylko wydanie z jego rejestru, które już działało
# na produkcji (--rollback --release); wydania sprzed P11.7 (bez pliku RELEASE) — wyłącznie kopia --do KATALOG.
przywroc_silnikiem() {  # $1 = program (website|analysis), $2 = wydanie, $3 = katalog wydań, $4 = current produkcji, $5 = 1 gdy wykonać
  local program=$1 nazwa=$2 rel=$3 biezace=$4 wyk=$5 rodzaj=aplikacja
  [ "$program" = analysis ] && rodzaj=engine
  if [ "$(basename "$(readlink -f "$biezace")")" = "$nazwa" ]; then echo "   $program: produkcja już na $nazwa"; return 0; fi
  [ -f "$PUNKTY/$ID/releases/$rodzaj/$nazwa/RELEASE" ] || [ -f "$rel/$nazwa/RELEASE" ] \
    || { echo "   $program: $nazwa sprzed P11.7 (bez RELEASE) — tylko kopia: $0 przywroc $ID --do KATALOG --wykonaj"; return 0; }
  odtworz_release "$rodzaj" "$nazwa" "$rel" "$wyk"
  echo "   $program: sudo $SILNIK_WYDAN --project $KORZEN --program $program --stage production --rollback --release $nazwa"
  [ "$wyk" = 1 ] && sudo "$SILNIK_WYDAN" --project "$KORZEN" --program "$program" --stage production --rollback --release "$nazwa"
  return 0
}

przywroc() {
  ID=${1:-}; shift || true
  [ -n "$ID" ] && [ -f "$PUNKTY/$ID/PUNKT" ] || { echo "podaj punkt:"; punkty_od_najnowszego; exit 2; }
  local wyk=0 tylko="" do_kat="" z_workerem=0
  while [ $# -gt 0 ]; do
    case "$1" in
      --wykonaj) wyk=1; shift ;;
      --tylko) tylko=$2; shift 2 ;;
      --z-workerem) z_workerem=1; shift ;;
      --do) do_kat=$2; shift 2 ;;
      *) blad "nieznana opcja przywroc: $1" ;;
    esac
  done
  local f=$PUNKTY/$ID/PUNKT apl sp ww wc
  apl=$(pole "$f" aplikacja_release); sp=$(pole "$f" engine_production_release)
  wc=$(pole "$f" worker_commit); ww=$(pole "$f" worker_wersja)
  echo "== punkt $ID (stan z $(pole "$f" stan_z)) $([ "$wyk" = 1 ] && echo WYKONANIE || echo 'podgląd; wykonanie: --wykonaj')"

  if [ -n "$do_kat" ]; then
    echo "   pełna kopia punktu do $do_kat/$ID (produkcja bez zmian)"
    [ "$wyk" = 1 ] || return 0
    [ -e "$do_kat/$ID" ] && blad "$do_kat/$ID już istnieje"
    mkdir -p "$do_kat"
    rsync -a --chmod=u+w "$PUNKTY/$ID/" "$do_kat/$ID/"
    if [ -z "$(rsync -rlc --dry-run --itemize-changes --exclude PUNKT "$PUNKTY/$ID/" "$do_kat/$ID/")" ]; then
      echo "   kontrola: treść $do_kat/$ID zgodna z punktem ($(find "$do_kat/$ID" -type f | wc -l) plików, $(du -sh "$do_kat/$ID" | cut -f1))"
    else
      blad "kopia $do_kat/$ID różni się od punktu" 3
    fi
    return 0
  fi

  # Punkty sprzed zmiany nazw (12.10.2026) mają katalog wydania/ i klucze silnik_*: czyta je wyłącznie stary skrypt (kopia --do KATALOG działa także dla nich).
  if [ -d "$PUNKTY/$ID/wydania" ]; then
    blad "punkt $ID ma układ sprzed zmiany nazw; użyj starego skryptu: git -C $REPO show f274f02:skrypty/punkty-przywracania.sh"
  fi
  if [ "$SKLAD" = engine ]; then
    local rodzaj wyd
    rodzaj=$(pole "$f" rodzaj); wyd=$(pole "$f" wydanie)
    [ "$rodzaj" = engine ] || blad "punkt $ID przechowuje: $rodzaj $wyd — przywrócenie wyłącznie kopią (--do KATALOG --wykonaj)"
    przywroc_silnikiem analysis "$wyd" "$REL_SIL" "$SIL_PRODUKCJA" "$wyk"
    return 0
  fi

  if [ -z "$tylko" ] || [ "$tylko" = aplikacja ]; then
    przywroc_silnikiem website "$apl" "$REL_APL" "$APL_PRODUKCJA" "$wyk"
  fi
  if { [ -z "$tylko" ] || [ "$tylko" = engine ]; } && [ "$sp" != brak ]; then
    przywroc_silnikiem analysis "$sp" "$REL_SIL" "$SIL_PRODUKCJA" "$wyk"
  fi
  if [ "$z_workerem" = 1 ] || [ "$tylko" = worker ]; then
    if [ "$ww" != nieznana ]; then
      echo "   worker: $SKRYPTY/release-worker.sh --rollback $ww (wersja Cloudflare z commita ${wc:0:8})"
      [ "$wyk" = 1 ] && "$SKRYPTY/release-worker.sh" --rollback "$ww"
    elif [ "$wc" != nieznany ]; then
      echo "   worker: wdrożenie z commita ${wc:0:8} (tymczasowa kopia robocza git, release-worker.sh --wykonaj)"
      if [ "$wyk" = 1 ]; then
        local t kod=0; t=$(mktemp -d "${TMPDIR:-/tmp}/punkt-worker.XXXXXX")
        git -C "$REPO" worktree add --detach "$t/kod" "$wc" >/dev/null
        # Kod wdrożenia zachowany i zwrócony po sprzątnięciu kopii (OPS-08): nieudane wdrożenie nie jest przywróceniem.
        REPO=$t/kod "$SKRYPTY/release-worker.sh" --wykonaj || kod=$?
        git -C "$REPO" worktree remove --force "$t/kod" || echo "   uwaga: kopia robocza $t/kod została (git worktree prune)"
        rmdir "$t" 2>/dev/null || true
        [ "$kod" = 0 ] || blad "Worker NIE został przywrócony do commita ${wc:0:8} (release-worker.sh, kod $kod); aplikacja i engine — jak wyżej" "$kod"
      fi
    else
      echo "   worker: punkt nie zna wersji Workera — $SKRYPTY/release-worker.sh --lista"
    fi
  else
    echo "   worker: bez zmian (dodaj --z-workerem; wersja ${ww}, commit ${wc:0:8})"
  fi
}

TRYB=${1:-}
[ $# -gt 0 ] && shift
case "$SKLAD:$TRYB" in
  pelny:utworz) utworz "$@" ;;
  engine:utworz) utworz_engine "$@" ;;
  pelny:lista) lista ;;
  engine:lista) lista_engine ;;
  *:przywroc) przywroc "$@" ;;
  *:przytnij) przytnij "$@" ;;
  *) sed -n '2,28p' "$0"; exit 2 ;;
esac
