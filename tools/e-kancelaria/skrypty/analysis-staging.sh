#!/usr/bin/env bash
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
# Próby staging Danaco Core LexAI Pro (engine analiz + plugin Danaco Core CRS) po wydaniu do staging.
# Wydanie robi silnik: sudo danaco-managed-deploy --project /srv/projects/danaco-e-kancelaria
#   --program analysis --stage staging [--ref main]  (deploy/analysis/; produkcja: --stage production --release <wydanie>).
#
#   analysis-staging.sh                       stan: wydania staging i produkcji, liczniki, podłączenie
#   analysis-staging.sh --check-analysis      pełna analiza próbna na staging (pełny bieg plugin, do 30 min); wynik
#                                             w build/analysis-kontrole/<wydanie> — deploy/analysis/steps/check produkcji
#                                             przyjmuje tylko wydanie z ostatnim wynikiem „zaliczona” albo „pominieta”
#   analysis-staging.sh --pomin-kontrole POWÓD  świadome pominięcie analizy kontrolnej (poprawka awaryjna, okno P11.7)
#   analysis-staging.sh --podlacz [MINUTY]    chwilowe podłączenie staging do aplikacji (domyślnie 30 min): zlecenia
#                                             /analiza i /asystent produkcji obsługuje staging
#   analysis-staging.sh --odlacz              koniec podłączenia przed czasem
#
# Dawny release-danaco-core-lexai-pro.sh (do P11.7) robił też wydanie i przełączenie; te tryby zastąpił silnik.
set -euo pipefail

KORZEN=/srv/projects/danaco-e-kancelaria
SRODOWISKA=$KORZEN/environments
DANE=$SRODOWISKA/production/data/engine
PODLACZENIE=$DANE/podlaczenie-staging.json
KONTROLE=$KORZEN/build/analysis-kontrole
KOD=services/e-kancelaria/analysis
UZYTKOWNIK=danaco-ekancelaria-lexai-pro
PY=/usr/bin/python3
TRYB=${1:-}

declare -A PORT=([staging]=8797 [production]=8792)

blad() { printf 'BŁĄD: %s\n' "$1" >&2; exit "${2:-2}"; }
wydanie() { local l=$SRODOWISKA/$1/analysis/current; [ -L "$l" ] && basename "$(readlink "$l")" || echo brak; }
stan() { curl -s --max-time 10 "http://127.0.0.1:${PORT[$1]}/stan"; }

# Zlecenie do instancji z sekretem z /etc/danaco (czyta root; sekret nie trafia na ekran ani do argumentów).
zlecenie() {
  sudo "$PY" -I - "${PORT[$1]}" "$2" "$3" <<'PYEOF'
import json, sys, time, urllib.error, urllib.request
port, sciezka, cialo = sys.argv[1], sys.argv[2], sys.argv[3]
sekret = ""
for w in open("/etc/danaco/secrets/e-kancelaria-app/ekancelaria-analysis-service.env", encoding="utf-8"):
    if w.startswith("ENGINE_SECRET="):
        sekret = w.split("=", 1)[1].strip().strip('"')
z = urllib.request.Request(f"http://127.0.0.1:{port}{sciezka}", data=cialo.encode(), method="POST",
                           headers={"Content-Type": "application/json", "X-Engine-Secret": sekret})
t = time.time()
try:
    with urllib.request.urlopen(z, timeout=2400) as o:
        kod, d = o.status, json.load(o)
except urllib.error.HTTPError as b:
    kod, d = b.code, json.load(b)
wynik = d.get("wynik") if isinstance(d.get("wynik"), dict) else {}
print(json.dumps({"kod": kod, "ok": d.get("ok"), "blad": d.get("kod"), "czas_s": round(time.time() - t, 1),
                  "konto": d.get("konto"), "odpowiedz": (d.get("odpowiedz") or "")[:160],
                  "pola_wyniku": sorted(wynik)[:12], "staging": d.get("staging")}, ensure_ascii=False))
sys.exit(0 if d.get("ok") else 1)
PYEOF
}

zapisz_kontrole() {  # $1 = wydanie, $2 = wynik (zaliczona|niezaliczona|pominieta), $3 = opis
  mkdir -p "$KONTROLE"
  printf 'check_analysis=%s %s %s\n' "$2" "$(date -u +%FT%TZ)" "${3:-}" >>"$KONTROLE/$1"
}

pokaz_stan() {
  for e in staging production; do
    printf '%-12s %s  ' "$e" "$(wydanie "$e")"
    stan "$e" | "$PY" -c 'import json,sys
try: d=json.load(sys.stdin)
except Exception: print("(nie odpowiada)"); sys.exit()
print("etap", d.get("etap"), "licznik", d.get("licznik"), "podłączenie", d.get("podlaczenie_staging"))' || true
  done
}

case "$TRYB" in
  ""|--stan) sed -n '2,15p' "$0"; echo; pokaz_stan; exit 0 ;;

  --check-analysis)
    WS=$(wydanie staging)
    [ "$WS" != brak ] || blad "staging nie ma wydania (danaco-managed-deploy … --program analysis --stage staging)"
    W=$SRODOWISKA/staging/analysis/current/$KOD
    CIALO=$("$PY" -c 'import json,sys,time; d=json.load(open(sys.argv[1])); d["sprawa_id"]="staging-kontrola-"+time.strftime("%Y%m%d-%H%M%S"); print(json.dumps(d,ensure_ascii=False))' \
      "$W/konfiguracja/check-analysis.json")
    echo "== Analiza kontrolna na staging ($WS), pełny bieg plugin — do 30 min"
    if zlecenie staging /analiza "$CIALO"; then
      zapisz_kontrole "$WS" zaliczona
    else
      zapisz_kontrole "$WS" niezaliczona; exit 5
    fi ;;

  --pomin-kontrole)
    WS=$(wydanie staging)
    [ "$WS" != brak ] || blad "staging nie ma wydania"
    [ -n "${2:-}" ] || blad "podaj POWÓD pominięcia analizy kontrolnej"
    zapisz_kontrole "$WS" pominieta "$2"
    echo "Analiza kontrolna wydania $WS pominięta: $2" ;;

  --podlacz)
    MINUTY=${2:-30}
    [[ "$MINUTY" =~ ^[0-9]+$ ]] && [ "$MINUTY" -ge 1 ] && [ "$MINUTY" -le 240 ] || blad "MINUTY: 1–240"
    WP=$(wydanie staging)
    [ "$WP" != brak ] || blad "staging nie ma wydania"
    stan staging >/dev/null || blad "staging nie odpowiada"
    "$PY" -c 'import json,sys,time; t=time.time(); print(json.dumps({"od": t, "do": t+60*int(sys.argv[1]), "release": sys.argv[2]}))' \
      "$MINUTY" "$WP" | sudo install -o "$UZYTKOWNIK" -g "$UZYTKOWNIK" -m 0600 /dev/stdin "$PODLACZENIE"
    echo "Aplikacja podłączona do staging ($WP) na $MINUTY min — do $(date -u -d "+$MINUTY min" +%H:%M) UTC;"
    echo "zlecenia /analiza i /asystent produkcji liczy staging (odpowiedź ma pole staging). Koniec wcześniej: --odlacz" ;;

  --odlacz)
    sudo /danaco-server/danaco-services/trash-fs/app/bin/rm -f -- "$PODLACZENIE"; echo "Staging odłączony; aplikację obsługuje produkcja." ;;

  *) sed -n '2,15p' "$0"; exit 2 ;;
esac
