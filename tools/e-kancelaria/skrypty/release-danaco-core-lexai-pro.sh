#!/usr/bin/env bash
# Cykl wydań Danaco Core LexAI Pro (engine analiz + plugin Danaco Core CRS): repozytorium → staging → produkcja.
#
#   release-danaco-core-lexai-pro.sh                       stan: wydania staging i produkcji, podłączenie
#   release-danaco-core-lexai-pro.sh --staging         wydanie z HEAD (testy), staging na nim, kontrola staging
#   release-danaco-core-lexai-pro.sh --check-analysis   pełna analiza próbna na staging (pełny bieg plugin, do 30 min)
#   release-danaco-core-lexai-pro.sh --podlacz [MINUTY]    chwilowe podłączenie staging do aplikacji (domyślnie 30 min):
#                                                          zlecenia /analiza i /asystent produkcji obsługuje staging
#   release-danaco-core-lexai-pro.sh --odlacz              koniec podłączenia przed czasem
#   release-danaco-core-lexai-pro.sh --production           wydanie z staging na produkcję (po zatwierdzeniu właściciela);
#                                                          nieudana kontrola produkcji = samoczynne wycofanie
#   release-danaco-core-lexai-pro.sh --rollback             produkcja wraca do wydania z .poprzednie-production
#   release-danaco-core-lexai-pro.sh --lista               wydania z wersją, commitem i wynikiem kontroli staging
#
# Źródło: `git archive HEAD danaco-core-lexai-pro` (czyste drzewo w tym katalogu), nigdy pliki z dysku.
# Cofnięcie: --production odkłada zastępowane wydanie produkcji, a --rollback wydanie wycofane do katalogu cofnięcia
# engine z plugin (rollback-points.sh --engine: kopia bazowa i przyrosty, co najmniej 90 punktów); oba tryby
# tworzą też rollback point całego stanu (aplikacja, engine, Worker).
# Restart instancji tylko przy w_toku 0 i w_kolejce 0; WYMUS=1 pomija tę kontrolę. Zmienna REPO wskazuje inną kopię roboczą.
set -euo pipefail

KORZEN=/danaco-server/danaco-projects/e-kancelaria-app
REPO=${REPO:-$KORZEN/repositories/aplikacja}
SKLADNIK=danaco-core-lexai-pro
REL=$KORZEN/releases/$SKLADNIK
SRODOWISKA=$KORZEN/environments
BUD=$KORZEN/build/releases
DANE=$SRODOWISKA/production/data/engine
DANE_STAGING=$SRODOWISKA/staging/data/engine
PODLACZENIE=$DANE/podlaczenie-staging.json
UZYTKOWNIK=danaco-ekancelaria-analysis  # konto systemowe: nazwę ustala właściciel osobno (13.10.2026)
GRUPA=danaco-projekty
PY=/usr/bin/python3
TRYB=${1:-}

declare -A PORT=([staging]=8797 [production]=8792)
declare -A JEDNOSTKA=([staging]=ekancelaria-analysis-service-staging [production]=ekancelaria-analysis-service)
declare -A PRACA=([staging]=$DANE_STAGING/praca [production]=$DANE/praca)

blad() { printf 'BŁĄD: %s\n' "$1" >&2; exit "${2:-2}"; }
katalog_etapu() { if [ "$1" = staging ]; then echo staging; else echo "$1"; fi; }
link() { echo "$SRODOWISKA/$(katalog_etapu "$1")/$SKLADNIK"; }
release_srodowiska() { [ -L "$(link "$1")" ] && basename "$(readlink -f "$(link "$1")")" || echo brak; }

stan() { curl -s --max-time 10 "http://127.0.0.1:${PORT[$1]}/stan"; }

# rollback point wydania (rollback-points.sh: kopia bazowa i przyrosty); jego błąd nie cofa wydania.
rollback_point() {
  "$(dirname "$(readlink -f "$0")")/rollback-points.sh" utworz --zrodlo release-danaco-core-lexai-pro --opis "$1" \
    || echo "   uwaga: rollback point nie powstał (produkcja bez zmian); ręcznie: rollback-points.sh utworz"
}

# Wersja engine z plugin odłożona do katalogu cofnięcia (rollback-points.sh --engine); błąd nie cofa wydania.
odloz_do_cofniecia() {  # $1 = nazwa wydania, $2 = rola, $3 = opis
  "$(dirname "$(readlink -f "$0")")/rollback-points.sh" --engine utworz --zrodlo release-danaco-core-lexai-pro \
    --release "$REL/$1" --rola "$2" --opis "$3" \
    || echo "   uwaga: $1 nie trafiło do katalogu cofnięcia; ręcznie: rollback-points.sh --engine utworz --release $REL/$1"
}

bezczynny() {
  [ "${WYMUS:-}" = 1 ] && return 0
  local s
  if ! s=$(stan "$1"); then
    # Instancja nie działa: nic nie przerywamy. Działa, ale /stan milczy: nie wiadomo, czy liczy.
    systemctl is-active --quiet "${JEDNOSTKA[$1]}" \
      && blad "$1 działa, ale /stan nie odpowiada — restart przerwany (WYMUS=1 pomija)"
    return 0
  fi
  # w_przekazaniu (od 1.1.2): zlecenia przekazane do staging; starsze wydania go nie mają (0).
  "$PY" -c 'import json,sys; d=json.loads(sys.argv[1]); l=d["licznik"]
sys.exit(0 if l["w_toku"]==0 and l["w_kolejce"]==0 and int(d.get("w_przekazaniu") or 0)==0 else 1)' "$s" \
    || blad "$1 liczy albo przekazuje analizy ($s) — restart przerwałby je; ponów przy w_toku 0 (WYMUS=1 pomija)"
  # Wydania sprzed 1.1.2 nie liczą zleceń przekazanych do staging, więc /stan
  # pokazuje zero, choć wątek HTTP czeka na odpowiedź. Dlatego sprawdzamy też gniazda
  # ESTABLISHED lokalnego portu; taki ruch blokuje restart tak samo jak licznik.
  local aktywne
  aktywne=$("$PY" - "${PORT[$1]}" <<'PYEOF'
import sys
port = int(sys.argv[1])
liczba = 0
for sciezka in ("/proc/net/tcp", "/proc/net/tcp6"):
    try:
        with open(sciezka, encoding="ascii") as f:
            next(f, None)
            for wiersz in f:
                pola = wiersz.split()
                if len(pola) > 3 and pola[3] == "01" and int(pola[1].rsplit(":", 1)[1], 16) == port:
                    liczba += 1
    except FileNotFoundError:
        continue
print(liczba)
PYEOF
  ) || blad "nie można sprawdzić aktywnych połączeń $1 — restart przerwany"
  [[ "$aktywne" =~ ^[0-9]+$ ]] || blad "nieprawidłowy odczyt połączeń $1 — restart przerwany"
  [ "$aktywne" -eq 0 ] || blad "$1 ma $aktywne aktywnych połączeń HTTP (może obejmować zlecenie synchronicznie przekazane do staging) — restart przerwany"
}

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

# Kontrola instancji: wydanie z /stan zgodne z dowiązaniem, plugin obecna, czat odpowiada przez Claude Code CLI.
kontrola() {
  local s commit
  s=$(curl -s --retry 20 --retry-delay 1 --retry-connrefused --max-time 10 "http://127.0.0.1:${PORT[$1]}/stan") \
    || { echo "   /stan nie odpowiada"; return 1; }
  commit=$(sed -n 's/^commit=//p' "$(link "$1")/WYDANIE")
  "$PY" -c 'import json,sys; d=json.loads(sys.argv[1]); w=d.get("release") or {}
ok = d.get("ok") and d.get("plugin") and w.get("commit")==sys.argv[2] and d.get("etap")==sys.argv[3]
print("   /stan:", "etap", d.get("etap"), "wersja", w.get("wersja"), "commit", (w.get("commit") or "")[:8], "plugin", bool(d.get("plugin")))
sys.exit(0 if ok else 1)' "$s" "$commit" "$([ "$1" = production ] && echo production || echo staging)" || return 1
  echo -n "   czat: "
  zlecenie "$1" /asystent '{"pytanie":"Jaki jest termin na wniesienie sprzeciwu od nakazu zapłaty w postępowaniu upominawczym? Jedno zdanie."}'
}

# Dowiązanie środowiska na wydanie, katalog pracy z zasadami biegu, restart instancji. Zwraca 1 przy nieudanym
# kroku po zmianie dowiązania (restart, katalog pracy), żeby wywołujący mógł wycofać produkcję (OPS-01);
# bezczynność instancji i poprawność wydania sprawdza przed zmianą i przerywa skrypt.
przelacz() {
  local srodowisko=$1 cel=$2
  [ -f "$cel/engine/server.py" ] && [[ "$(dirname "$cel")" == "$REL" ]] || blad "$cel nie jest wydaniem $SKLADNIK"
  bezczynny "$srodowisko"
  mkdir -p "$SRODOWISKA/$(katalog_etapu "$srodowisko")" || return 1
  { ln -sfn "$(realpath --relative-to="$SRODOWISKA/$(katalog_etapu "$srodowisko")" "$cel")" "$(link "$srodowisko").nowy" && mv -Tf "$(link "$srodowisko").nowy" "$(link "$srodowisko")"; } || return 1
  sudo install -d -o "$UZYTKOWNIK" -g "$UZYTKOWNIK" -m 0750 "${PRACA[$srodowisko]}" || return 1
  sudo install -o "$UZYTKOWNIK" -g "$UZYTKOWNIK" -m 0640 "$cel/konfiguracja/praca-CLAUDE.md" "${PRACA[$srodowisko]}/CLAUDE.md" || return 1
  echo "$srodowisko -> $(basename "$cel")"
  sudo systemctl restart "${JEDNOSTKA[$srodowisko]}" || { echo "   restart ${JEDNOSTKA[$srodowisko]} nieudany"; return 1; }
}

pokaz_stan() {
  for e in staging production; do
    printf '%-12s %s  ' "$e" "$(release_srodowiska "$e")"
    stan "$e" | "$PY" -c 'import json,sys
try: d=json.load(sys.stdin)
except Exception: print("(nie odpowiada)"); sys.exit()
print("etap", d.get("etap"), "licznik", d.get("licznik"), "podłączenie", d.get("podlaczenie_staging"))' || true
  done
}

case "$TRYB" in
  ""|--stan) sed -n '2,19p' "$0"; echo; pokaz_stan; exit 0 ;;

  --lista)
    for w in "$REL"/*/; do
      [ -f "$w/WYDANIE" ] || continue
      printf '%-40s %s %s\n' "$(basename "$w")" "$(sed -n 's/^commit=//p' "$w/WYDANIE" | cut -c1-8)" \
        "$(cat "$w/KONTROLA" 2>/dev/null | tr '\n' ' ' || echo 'bez kontroli staging')"
    done
    pokaz_stan; exit 0 ;;

  --staging)
    SHA=$(git -C "$REPO" rev-parse HEAD)
    [ -z "$(git -C "$REPO" status --porcelain --untracked-files=no -- "$SKLADNIK")" ] \
      || blad "$SKLADNIK w $REPO ma niezatwierdzone zmiany — wydanie tylko z zatwierdzonego commita"
    WERSJA=$(git -C "$REPO" show "$SHA:$SKLADNIK/WERSJA" | tr -d '[:space:]')
    W=$REL/$(date -u +%Y-%m-%d)-v$WERSJA-${SHA:0:8}
    if [ -e "$W" ]; then
      # Wydanie tego commita już jest (np. przerwane przełączenie przy zajętym staging): tylko przełączenie i kontrola.
      grep -q "^commit=$SHA$" "$W/WYDANIE" 2>/dev/null || blad "$W istnieje, ale nie jest wydaniem commita $SHA"
      echo "== $(basename "$W") już wydane — przełączenie staging i kontrola"
    else
    mkdir -p "$BUD" "$REL"
    T=$(mktemp -d "$BUD/$SKLADNIK-XXXXXX")
    git -C "$REPO" archive "$SHA" "$SKLADNIK" | tar -x -C "$T" --strip-components=1
    echo "== $SKLADNIK $WERSJA @ ${SHA:0:8} ($(git -C "$REPO" log -1 --format=%s | cut -c1-70))"
    echo "== Testy engine ($PY)"
    (cd "$T/engine" && "$PY" -W ignore::ResourceWarning -m unittest discover -s . -p 'test_*.py' \
      && "$PY" -W ignore::ResourceWarning -m unittest discover -s testy) || blad "testy niezaliczone — wydanie przerwane ($T)" 4
    find "$T" -name __pycache__ -prune -exec rm -rf {} +
    printf 'wersja=%s\ncommit=%s\nopis=%s\ndata=%s\n' "$WERSJA" "$SHA" \
      "$(git -C "$REPO" log -1 --format=%s | cut -c1-200)" "$(date -u +%FT%TZ)" > "$T/WYDANIE"
    chgrp -R "$GRUPA" "$T"
    chmod -R u+rwX,g=rX,o=rX "$T"   # kod wydania bez zapisu dla grupy (BEZ-5)
    mv -T "$T" "$W"
    fi
    sudo install -d -o "$UZYTKOWNIK" -g "$UZYTKOWNIK" -m 0700 \
      "$DANE_STAGING" "$DANE_STAGING/wyniki" "$DANE_STAGING/przebiegi" "$DANE_STAGING/crs" \
      "$DANE_STAGING/crs/sprawy" "$DANE_STAGING/crs/akta"
    przelacz staging "$W" || blad "przełączenie staging na $(basename "$W") nieudane" 5
    echo "== Kontrola staging"
    if kontrola staging; then
      printf 'staging=zaliczona %s\n' "$(date -u +%FT%TZ)" > "$W/KONTROLA"
      echo "Staging gotowy. Dalej: --check-analysis, --podlacz [MINUTY], po zatwierdzeniu --production"
    else
      blad "kontrola staging niezaliczona — wydanie $(basename "$W") nie przejdzie na produkcję" 5
    fi ;;

  --check-analysis)
    [ "$(release_srodowiska staging)" != brak ] || blad "staging nie ma wydania (--staging)"
    W=$(readlink -f "$(link staging)")
    CIALO=$("$PY" -c 'import json,sys,time; d=json.load(open(sys.argv[1])); d["sprawa_id"]="staging-kontrola-"+time.strftime("%Y%m%d-%H%M%S"); print(json.dumps(d,ensure_ascii=False))' \
      "$W/konfiguracja/check-analysis.json")
    echo "== Analiza kontrolna na staging ($(basename "$W")), pełny bieg plugin — do 30 min"
    if zlecenie staging /analiza "$CIALO"; then
      printf 'check_analysis=zaliczona %s\n' "$(date -u +%FT%TZ)" >> "$W/KONTROLA"
    else
      printf 'check_analysis=niezaliczona %s\n' "$(date -u +%FT%TZ)" >> "$W/KONTROLA"; exit 5
    fi ;;

  --podlacz)
    MINUTY=${2:-30}
    [[ "$MINUTY" =~ ^[0-9]+$ ]] && [ "$MINUTY" -ge 1 ] && [ "$MINUTY" -le 240 ] || blad "MINUTY: 1–240"
    WP=$(release_srodowiska staging)
    [ "$WP" != brak ] && [ -f "$REL/$WP/KONTROLA" ] || blad "staging bez zaliczonej kontroli — najpierw --staging"
    stan staging >/dev/null || blad "staging nie odpowiada"
    "$PY" -c 'import json,sys,time; t=time.time(); print(json.dumps({"od": t, "do": t+60*int(sys.argv[1]), "release": sys.argv[2]}))' \
      "$MINUTY" "$WP" | sudo install -o "$UZYTKOWNIK" -g "$UZYTKOWNIK" -m 0600 /dev/stdin "$PODLACZENIE"
    echo "Aplikacja podłączona do staging ($WP) na $MINUTY min — do $(date -u -d "+$MINUTY min" +%H:%M) UTC;"
    echo "zlecenia /analiza i /asystent produkcji liczy staging (odpowiedź ma pole staging). Koniec wcześniej: --odlacz" ;;

  --odlacz)
    sudo rm -f "$PODLACZENIE"; echo "Staging odłączony; aplikację obsługuje produkcja." ;;

  --production)
    WP=$(release_srodowiska staging)
    [ "$WP" != brak ] || blad "staging nie ma wydania"
    grep -q '^staging=zaliczona' "$REL/$WP/KONTROLA" 2>/dev/null || blad "$WP bez zaliczonej kontroli staging"
    # Ostatnia pełna analiza kontrolna tego wydania musi być zaliczona: sprawny czat nie dowodzi sprawnego toru analiz,
    # a późniejsza porażka unieważnia wcześniejszy sukces (OPS-04). Świadome pominięcie (poprawka awaryjna):
    # BEZ_ANALIZY_KONTROLNEJ=1, zapisywane w KONTROLA.
    ANALIZA=$(grep '^check_analysis=' "$REL/$WP/KONTROLA" 2>/dev/null | tail -1 | cut -d' ' -f1 || true)
    if [ "$ANALIZA" != check_analysis=zaliczona ]; then
      [ "${BEZ_ANALIZY_KONTROLNEJ:-}" = 1 ] \
        || blad "$WP bez zaliczonej ostatniej analizy kontrolnej (${ANALIZA:-brak}) — najpierw --check-analysis (BEZ_ANALIZY_KONTROLNEJ=1 pomija)"
      printf 'check_analysis=pominieta %s\n' "$(date -u +%FT%TZ)" >> "$REL/$WP/KONTROLA"
    fi
    [ "$(release_srodowiska production)" = "$WP" ] && blad "produkcja już działa na $WP"
    POPRZEDNIE=$(release_srodowiska production)
    # Wskaźnik poprzedniego wydania przed zmianą: nieudany restart nie może zostawić go nieustawionego (OPS-01).
    [ "$POPRZEDNIE" != brak ] && echo "$POPRZEDNIE" > "$REL/.poprzednie-production"
    sudo rm -f "$PODLACZENIE"
    if ! { przelacz production "$REL/$WP" && echo "== Kontrola produkcji" && kontrola production; }; then
      [ "$POPRZEDNIE" = brak ] && blad "przełączenie albo kontrola produkcji niezaliczone, brak wydania do wycofania" 5
      echo "Przełączenie albo kontrola produkcji niezaliczone — wycofanie do $POPRZEDNIE"
      WYMUS=1 przelacz production "$REL/$POPRZEDNIE" || echo "UWAGA: wycofanie do $POPRZEDNIE nie powiodło się — sprawdź ${JEDNOSTKA[production]}"
      kontrola production || true
      exit 5
    fi
    printf 'produkcja=%s\n' "$(date -u +%FT%TZ)" >> "$REL/$WP/KONTROLA"
    [ "$POPRZEDNIE" = brak ] || odloz_do_cofniecia "$POPRZEDNIE" poprzednia-production "zastąpione na produkcji przez $WP"
    rollback_point "engine na produkcji: $WP"
    echo "Produkcja na $WP. Wycofanie: $0 --rollback" ;;

  --rollback)
    P=$(cat "$REL/.poprzednie-production" 2>/dev/null) || blad "brak $REL/.poprzednie-production"
    OBECNE=$(release_srodowiska production)
    przelacz production "$REL/$P" || blad "wycofanie produkcji do $P nieudane (restart) — sprawdź ${JEDNOSTKA[production]}" 5
    echo "$OBECNE" > "$REL/.poprzednie-production"
    kontrola production
    [ "$OBECNE" = brak ] || odloz_do_cofniecia "$OBECNE" wycofana-z-production "wycofane z produkcji; produkcja na $P"
    rollback_point "wycofanie engine do $P" ;;

  *) sed -n '2,19p' "$0"; exit 2 ;;
esac
