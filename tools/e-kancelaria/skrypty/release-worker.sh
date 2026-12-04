#!/usr/bin/env bash
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
# shellcheck disable=SC2016,SC2029  # polecenia ssh i $CF rozwija celowo dopiero danaco-nexus
# Wdrożenie Workera lexai-worker (api.e-kancelaria.app) wyłącznie z zatwierdzonego commita (KOD-WYDANIA-13).
#
#   release-worker.sh              podgląd kroków
#   release-worker.sh --test-run      kontrole (tsc, vitest) i wrangler deploy --dry-run; Cloudflare bez zmian
#   release-worker.sh --wykonaj    kontrole, potem wrangler deploy z SHA w --tag i --message
#   release-worker.sh --rollback [WERSJA]   wrangler rollback (bez WERSJI: poprzednia)
#   release-worker.sh --lista      wrangler deployments list
#
# Kod idzie z `git archive HEAD` repozytorium REPO (czyste drzewo); wrangler działa na danaco-nexus
# z danymi Cloudflare z /etc/danaco/secrets/api/cloudflare.env (wartości nie są wypisywane).
set -euo pipefail

KORZEN=/srv/projects/danaco-e-kancelaria
REPO=${REPO:-$KORZEN/repository}
NEXUS=danaco-nexus
TRYB=${1:-}
CF='set -a; . /etc/danaco/secrets/api/cloudflare.env; set +a; export CLOUDFLARE_API_TOKEN=$DANACO_CF_API_TOKEN CLOUDFLARE_ACCOUNT_ID=$DANACO_CF_ID_KONTA'

blad() { printf 'BŁĄD: %s\n' "$1" >&2; exit "${2:-2}"; }

# rollback point wydania z wersją Workera (rollback-points.sh); jego błąd nie cofa wdrożenia.
rollback_point() {
  "$(dirname "$(readlink -f "$0")")/rollback-points.sh" utworz --zrodlo release-worker "$@" \
    || echo "   uwaga: rollback point nie powstał (Worker bez zmian); ręcznie: rollback-points.sh utworz"
}

case "$TRYB" in
  --lista) ssh "$NEXUS" "$CF; cd /tmp && WRANGLER_SEND_METRICS=false wrangler deployments list --name lexai-worker" </dev/null; exit ;;
  --rollback)
    ssh "$NEXUS" "$CF; cd /tmp && WRANGLER_SEND_METRICS=false wrangler rollback ${2:-} --name lexai-worker --message 'wycofanie release-worker.sh' -y" </dev/null
    [ -z "${2:-}" ] || rollback_point --opis "wycofanie Workera do $2" --worker-commit nieznany --worker-wersja "$2"
    exit 0 ;;
  ""|--test-run|--wykonaj) ;;
  *) sed -n '2,12p' "$0"; exit 2 ;;
esac

SHA=$(git -C "$REPO" rev-parse HEAD)
OPIS="$(git -C "$REPO" rev-parse --short=8 HEAD) $(git -C "$REPO" log -1 --format=%s | cut -c1-80)"
[ -z "$(git -C "$REPO" status --porcelain --untracked-files=no)" ] \
  || blad "drzewo $REPO ma niezatwierdzone zmiany — wdrożenie tylko z zatwierdzonego commita"
if [ "$TRYB" = --wykonaj ] && [ -z "$(git -C "$REPO" branch -r --contains "$SHA")" ] && [ "${BEZ_WYPCHNIECIA:-}" != 1 ]; then
  blad "commit nie jest na origin — wypchnij go (albo BEZ_WYPCHNIECIA=1)"
fi
echo "== Worker z $REPO @ $OPIS"
if [ -z "$TRYB" ]; then
  echo "   [podgląd] git archive -> $NEXUS, npm ci, tsc --noEmit, vitest run, wrangler deploy --tag ${SHA:0:8}"
  exit 0
fi

ZD=$(ssh "$NEXUS" 'mktemp -d /tmp/ekancelaria-worker.XXXXXX' </dev/null)
[[ "$ZD" == /tmp/ekancelaria-worker.* ]] || blad "nie powstał katalog na $NEXUS" 3
trap 'ssh "$NEXUS" "rm -rf $ZD" </dev/null' EXIT
# Monorepo (P11.7): kod Workera w apps/e-kancelaria/worker; na nexusie jako $ZD/worker (--strip-components=2).
git -C "$REPO" archive "$SHA" apps/e-kancelaria/worker | ssh "$NEXUS" "tar -x --strip-components=2 -C $ZD"
echo "== Kontrole (tsc, vitest)"
ssh "$NEXUS" "cd $ZD/worker && npm ci --ignore-scripts --no-audit --no-fund >/dev/null && npx tsc --noEmit && VITE_CONFIG_NATIVE_IGNORE_WARNING=true npx vitest run" </dev/null

if [ "$TRYB" = --test-run ]; then
  echo "== wrangler deploy --dry-run"
  # pipefail w zdalnej powłoce: błąd wranglera nie może zniknąć za kodem 0 polecenia tail (OPS-03).
  ssh "$NEXUS" "bash -o pipefail -c 'cd $ZD/worker && WRANGLER_SEND_METRICS=false npx wrangler deploy --dry-run --outdir dist 2>&1 | tail -15'" </dev/null \
    || blad "wrangler deploy --dry-run nieudany" 4
  echo "Test run zaliczony; wdrożenie: $0 --wykonaj"
  exit 0
fi

# Kontrola po wdrożeniu (OPS-03): /health 200 z bazą D1 i / 200, z kilkoma ponowieniami na propagację wersji.
kontrola_workera() {
  local proba tresc kod_glowny
  for proba in 1 2 3 4 5; do
    tresc=$(curl -s --max-time 20 -w '\n%{http_code}' "https://api.e-kancelaria.app/health" || true)
    kod_glowny=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "https://api.e-kancelaria.app/" || true)
    printf '   próba %s: /health %s, / %s\n' "$proba" "${tresc##*$'\n'}" "$kod_glowny"
    if [ "${tresc##*$'\n'}" = 200 ] && grep -q '"db":true' <<<"${tresc%$'\n'*}" && [ "$kod_glowny" = 200 ]; then
      return 0
    fi
    sleep 3
  done
  return 1
}

echo "== wrangler deploy (tag ${SHA:0:8})"
WYJSCIE=$(mktemp)
ssh "$NEXUS" "$CF; cd $ZD/worker && WRANGLER_SEND_METRICS=false npx wrangler deploy --tag '${SHA:0:8}' --message $(printf '%q' "$OPIS")" </dev/null | tee "$WYJSCIE"
WERSJA=$(grep -oE 'Version ID: *[0-9a-f-]{36}' "$WYJSCIE" | grep -oE '[0-9a-f-]{36}' | tail -1) || WERSJA=""
rm -f "$WYJSCIE"
echo "== Kontrola Workera po wdrożeniu"
kontrola_workera || blad "Worker po wdrożeniu nie przechodzi kontroli (/health z db:true, /); wycofanie: $0 --rollback" 5
rollback_point --opis "Worker $OPIS" --worker-commit "$SHA" ${WERSJA:+--worker-wersja "$WERSJA"}
echo "Wycofanie: $0 --rollback"
