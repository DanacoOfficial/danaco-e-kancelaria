#!/usr/bin/env bash
# Wydania proxy z zatwierdzonego commita do releases-uslugi/<usługa>/ (KOD-WYDANIA-4).
# Engine analiz i plugin (Danaco Core LexAI Pro) mają własny cykl: skrypty/release-danaco-core-lexai-pro.sh.
#
#   release-services.sh analysis-proxy                 podgląd
#   release-services.sh analysis-proxy --test-run         eksport commita i testy (unittest), nic nie zmienia
#   release-services.sh analysis-proxy --wykonaj       testy, wydanie <data>-<sha>, przełączenie current, restart przy w_toku 0
#   release-services.sh analysis-proxy --przelacz KAT  przełączenie na gotowe wydanie (także wycofanie), restart przy w_toku 0
#   release-services.sh analysis-proxy --lista
#
# Restart engine albo proxy przerywa analizy klientów, więc odbywa się wyłącznie przy w_toku 0 i w_kolejce 0
# (GET 127.0.0.1:8792/stan); WYMUS=1 pomija tę kontrolę. Usługa czyta wydanie dopiero po instalacji nakładki
# infrastruktura/systemd/service-releases/<jednostka>.30-release.conf — skrypt to sprawdza i podpowiada.
set -euo pipefail

KORZEN=/danaco-server/danaco-projects/e-kancelaria-app
USLUGA=${1:-}
TRYB=${2:-}
PY=/usr/bin/python3
STAN=http://127.0.0.1:8792/stan

case "$USLUGA" in
  analysis-proxy)   REPO=${REPO:-$KORZEN/repositories/aplikacja}; SCIEZKI="infrastruktura/analysis-proxy"; TESTY=infrastruktura/analysis-proxy
          JEDNOSTKA=ekancelaria-analysis-proxy; PLIK=infrastruktura/analysis-proxy/analysis_proxy.py ;;
  *) sed -n '2,13p' "$0"; exit 2 ;;
esac
REL=$KORZEN/releases/$USLUGA

blad() { printf 'BŁĄD: %s\n' "$1" >&2; exit "${2:-2}"; }

bezczynny() {
  [ "${WYMUS:-}" = 1 ] && return 0
  local stan
  stan=$(curl -s --max-time 10 "$STAN") || blad "engine nie odpowiada na $STAN — restart tylko z WYMUS=1"
  "$PY" -c 'import json,sys; l=json.loads(sys.argv[1])["licznik"]; sys.exit(0 if l["w_toku"]==0 and l["w_kolejce"]==0 else 1)' "$stan" \
    || blad "engine liczy analizy ($stan) — restart przerwałby je; ponów przy w_toku 0"
}

nakladka_zainstalowana() {
  systemctl show -p ExecStart --value "$JEDNOSTKA" | grep -q "releases/$USLUGA/current/"
}

przelacz() {
  local cel; cel=$(readlink -f "$1")
  [ -f "$cel/$PLIK" ] && [[ "$(dirname "$cel")" == "$REL" ]] || blad "$cel nie jest wydaniem $USLUGA"
  bezczynny
  [ -L "$REL/current" ] && basename "$(readlink -f "$REL/current")" > "$REL/.poprzednie"
  ln -sfn "$(basename "$cel")" "$REL/.current.nowy"
  mv -Tf "$REL/.current.nowy" "$REL/current"
  echo "current -> $(readlink "$REL/current")"
  if ! nakladka_zainstalowana; then
    echo "UWAGA: $JEDNOSTKA działa jeszcze z repozytorium; jednorazowo:"
    echo "  sudo install -D -m 0644 $KORZEN/repositories/aplikacja/infrastruktura/systemd/service-releases/$JEDNOSTKA.30-release.conf \\"
    echo "       /etc/systemd/system/$JEDNOSTKA.service.d/30-release.conf && sudo systemctl daemon-reload"
    echo "  potem: $0 $USLUGA --przelacz $cel"
    return 0
  fi
  sudo systemctl restart "$JEDNOSTKA"
  if [ "$USLUGA" = engine ]; then
    curl -s --retry 15 --retry-delay 1 --retry-connrefused --max-time 10 "$STAN" | "$PY" -c \
      'import json,sys; d=json.load(sys.stdin); print("   /stan:", d["licznik"], "plugin:", bool(d.get("plugin")))'
  else
    curl -s --retry 15 --retry-delay 1 --retry-connrefused --max-time 10 http://127.0.0.1:3100/engine/stan; echo
  fi
  echo "Wycofanie: $0 $USLUGA --przelacz $REL/$(cat "$REL/.poprzednie" 2>/dev/null || echo '<poprzednie>')"
}

case "$TRYB" in
  --lista) ls -1 "$REL" 2>/dev/null || true; echo "current -> $(readlink "$REL/current" 2>/dev/null || echo brak)"
           nakladka_zainstalowana && echo "$JEDNOSTKA: z wydania" || echo "$JEDNOSTKA: z repozytorium"; exit 0 ;;
  --przelacz) [ -n "${3:-}" ] || blad "podaj katalog wydania z $REL"; przelacz "$3"; exit 0 ;;
  ""|--test-run|--wykonaj) ;;
  *) sed -n '2,13p' "$0"; exit 2 ;;
esac

SHA=$(git -C "$REPO" rev-parse HEAD)
[ -z "$(git -C "$REPO" status --porcelain --untracked-files=no)" ] \
  || blad "drzewo $REPO ma niezatwierdzone zmiany — wydanie tylko z zatwierdzonego commita"
W=$REL/$(date -u +%Y-%m-%d)-${SHA:0:8}
echo "== $USLUGA z $REPO @ ${SHA:0:8} ($(git -C "$REPO" log -1 --format=%s | cut -c1-70))"
if [ -z "$TRYB" ]; then
  echo "   [podgląd] git archive $SCIEZKI -> $W, unittest $TESTY, current, restart $JEDNOSTKA przy w_toku 0"
  exit 0
fi
[ -e "$W" ] && blad "$W już istnieje"

T=$(mktemp -d "$KORZEN/build/releases/$USLUGA-XXXXXX")
git -C "$REPO" archive "$SHA" $SCIEZKI | tar -x -C "$T"
echo "== Testy ($PY)"
(cd "$T" && "$PY" -W ignore::ResourceWarning -m unittest discover -s "$TESTY" -p 'test_*.py') \
  || blad "testy niezaliczone — wydanie przerwane ($T)" 4
find "$T" -name __pycache__ -prune -exec rm -rf {} +
if [ "$TRYB" = --test-run ]; then
  rm -rf "$T"
  echo "Test run zaliczony; wydanie: $0 $USLUGA --wykonaj"
  exit 0
fi
printf 'commit=%s\nopis=%s\ndata=%s\nbramki=zaliczone\n' "$SHA" \
  "$(git -C "$REPO" log -1 --format=%s | cut -c1-200)" "$(date -u +%FT%TZ)" > "$T/WYDANIE"
mkdir -p "$REL"
chgrp -R danaco-projekty "$T"
chmod -R u+rwX,g=rX,o=rX "$T"   # BEZ-5: kod wydania bez zapisu dla grupy
chmod 2755 "$T"
mv -T "$T" "$W"
przelacz "$W"
