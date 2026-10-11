#!/usr/bin/env bash
# Cykl wydań Danaco Core LexAI Pro (silnik analiz + wtyczka Danaco Core CRS): repozytorium → przedsionek → produkcja.
#
#   wydanie-danaco-core-lexai-pro.sh                       stan: wydania przedsionka i produkcji, podłączenie
#   wydanie-danaco-core-lexai-pro.sh --przedsionek         wydanie z HEAD (testy), przedsionek na nim, kontrola przedsionka
#   wydanie-danaco-core-lexai-pro.sh --analiza-kontrolna   pełna analiza próbna na przedsionku (pełny bieg wtyczki, do 30 min)
#   wydanie-danaco-core-lexai-pro.sh --podlacz [MINUTY]    chwilowe podłączenie przedsionka do aplikacji (domyślnie 30 min):
#                                                          zlecenia /analiza i /asystent produkcji obsługuje przedsionek
#   wydanie-danaco-core-lexai-pro.sh --odlacz              koniec podłączenia przed czasem
#   wydanie-danaco-core-lexai-pro.sh --produkcja           wydanie z przedsionka na produkcję (po zatwierdzeniu właściciela);
#                                                          nieudana kontrola produkcji = samoczynne wycofanie
#   wydanie-danaco-core-lexai-pro.sh --wycofaj             produkcja wraca do wydania z .poprzednie-produkcja
#   wydanie-danaco-core-lexai-pro.sh --lista               wydania z wersją, commitem i wynikiem kontroli przedsionka
#
# Źródło: `git archive HEAD danaco-core-lexai-pro` (czyste drzewo w tym katalogu), nigdy pliki z dysku.
# Cofnięcie: --produkcja odkłada zastępowane wydanie produkcji, a --wycofaj wydanie wycofane do katalogu cofnięcia
# silnika z wtyczką (punkty-przywracania.sh --silnik: kopia bazowa i przyrosty, co najmniej 90 punktów); oba tryby
# tworzą też punkt przywracania całego stanu (aplikacja, silnik, Worker).
# Restart instancji tylko przy w_toku 0 i w_kolejce 0; WYMUS=1 pomija tę kontrolę. Zmienna REPO wskazuje inną kopię roboczą.
set -euo pipefail

KORZEN=/danaco-server/danaco-projects/e-kancelaria-app
REPO=${REPO:-$KORZEN/repositories/aplikacja}
SKLADNIK=danaco-core-lexai-pro
REL=$KORZEN/releases/$SKLADNIK
SRODOWISKA=$KORZEN/environments
BUD=$KORZEN/build/wydania
DANE=$SRODOWISKA/production/data/silnik
DANE_PRZEDSIONKA=$SRODOWISKA/staging/data/silnik
PODLACZENIE=$DANE/podlaczenie-przedsionka.json
UZYTKOWNIK=ekancelaria-silnik
GRUPA=danaco-projekty
PY=/usr/bin/python3
TRYB=${1:-}

declare -A PORT=([przedsionek]=8797 [production]=8792)
declare -A JEDNOSTKA=([przedsionek]=ekancelaria-silnik-przedsionek [production]=ekancelaria-silnik)
declare -A PRACA=([przedsionek]=$DANE_PRZEDSIONKA/praca [production]=$DANE/praca)

blad() { printf 'BŁĄD: %s\n' "$1" >&2; exit "${2:-2}"; }
katalog_etapu() { if [ "$1" = przedsionek ]; then echo staging; else echo "$1"; fi; }
link() { echo "$SRODOWISKA/$(katalog_etapu "$1")/$SKLADNIK"; }
wydanie_srodowiska() { [ -L "$(link "$1")" ] && basename "$(readlink -f "$(link "$1")")" || echo brak; }

stan() { curl -s --max-time 10 "http://127.0.0.1:${PORT[$1]}/stan"; }

# Punkt przywracania wydania (punkty-przywracania.sh: kopia bazowa i przyrosty); jego błąd nie cofa wydania.
punkt_przywracania() {
  "$(dirname "$(readlink -f "$0")")/punkty-przywracania.sh" utworz --zrodlo wydanie-danaco-core-lexai-pro --opis "$1" \
    || echo "   uwaga: punkt przywracania nie powstał (produkcja bez zmian); ręcznie: punkty-przywracania.sh utworz"
}

# Wersja silnika z wtyczką odłożona do katalogu cofnięcia (punkty-przywracania.sh --silnik); błąd nie cofa wydania.
odloz_do_cofniecia() {  # $1 = nazwa wydania, $2 = rola, $3 = opis
  "$(dirname "$(readlink -f "$0")")/punkty-przywracania.sh" --silnik utworz --zrodlo wydanie-danaco-core-lexai-pro \
    --wydanie "$REL/$1" --rola "$2" --opis "$3" \
    || echo "   uwaga: $1 nie trafiło do katalogu cofnięcia; ręcznie: punkty-przywracania.sh --silnik utworz --wydanie $REL/$1"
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
  # w_przekazaniu (od 1.1.2): zlecenia przekazane do przedsionka; starsze wydania go nie mają (0).
  "$PY" -c 'import json,sys; d=json.loads(sys.argv[1]); l=d["licznik"]
sys.exit(0 if l["w_toku"]==0 and l["w_kolejce"]==0 and int(d.get("w_przekazaniu") or 0)==0 else 1)' "$s" \
    || blad "$1 liczy albo przekazuje analizy ($s) — restart przerwałby je; ponów przy w_toku 0 (WYMUS=1 pomija)"
  # Wydania sprzed 1.1.2 nie liczą zleceń przekazanych do przedsionka, więc /stan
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
  [ "$aktywne" -eq 0 ] || blad "$1 ma $aktywne aktywnych połączeń HTTP (może obejmować zlecenie synchronicznie przekazane do przedsionka) — restart przerwany"
}

# Zlecenie do instancji z sekretem z /etc/danaco (czyta root; sekret nie trafia na ekran ani do argumentów).
zlecenie() {
  sudo "$PY" -I - "${PORT[$1]}" "$2" "$3" <<'PYEOF'
import json, sys, time, urllib.error, urllib.request
port, sciezka, cialo = sys.argv[1], sys.argv[2], sys.argv[3]
sekret = ""
for w in open("/etc/danaco/secrets/e-kancelaria-app/ekancelaria-silnik.env", encoding="utf-8"):
    if w.startswith("SILNIK_SEKRET="):
        sekret = w.split("=", 1)[1].strip().strip('"')
z = urllib.request.Request(f"http://127.0.0.1:{port}{sciezka}", data=cialo.encode(), method="POST",
                           headers={"Content-Type": "application/json", "X-Silnik-Sekret": sekret})
t = time.time()
try:
    with urllib.request.urlopen(z, timeout=2400) as o:
        kod, d = o.status, json.load(o)
except urllib.error.HTTPError as b:
    kod, d = b.code, json.load(b)
wynik = d.get("wynik") if isinstance(d.get("wynik"), dict) else {}
print(json.dumps({"kod": kod, "ok": d.get("ok"), "blad": d.get("kod"), "czas_s": round(time.time() - t, 1),
                  "konto": d.get("konto"), "odpowiedz": (d.get("odpowiedz") or "")[:160],
                  "pola_wyniku": sorted(wynik)[:12], "przedsionek": d.get("przedsionek")}, ensure_ascii=False))
sys.exit(0 if d.get("ok") else 1)
PYEOF
}

# Kontrola instancji: wydanie z /stan zgodne z dowiązaniem, wtyczka obecna, czat odpowiada przez Claude Code CLI.
kontrola() {
  local s commit
  s=$(curl -s --retry 20 --retry-delay 1 --retry-connrefused --max-time 10 "http://127.0.0.1:${PORT[$1]}/stan") \
    || { echo "   /stan nie odpowiada"; return 1; }
  commit=$(sed -n 's/^commit=//p' "$(link "$1")/WYDANIE")
  "$PY" -c 'import json,sys; d=json.loads(sys.argv[1]); w=d.get("wydanie") or {}
ok = d.get("ok") and d.get("wtyczka") and w.get("commit")==sys.argv[2] and d.get("etap")==sys.argv[3]
print("   /stan:", "etap", d.get("etap"), "wersja", w.get("wersja"), "commit", (w.get("commit") or "")[:8], "wtyczka", bool(d.get("wtyczka")))
sys.exit(0 if ok else 1)' "$s" "$commit" "$([ "$1" = production ] && echo produkcja || echo przedsionek)" || return 1
  echo -n "   czat: "
  zlecenie "$1" /asystent '{"pytanie":"Jaki jest termin na wniesienie sprzeciwu od nakazu zapłaty w postępowaniu upominawczym? Jedno zdanie."}'
}

# Dowiązanie środowiska na wydanie, katalog pracy z zasadami biegu, restart instancji. Zwraca 1 przy nieudanym
# kroku po zmianie dowiązania (restart, katalog pracy), żeby wywołujący mógł wycofać produkcję (OPS-01);
# bezczynność instancji i poprawność wydania sprawdza przed zmianą i przerywa skrypt.
przelacz() {
  local srodowisko=$1 cel=$2
  [ -f "$cel/silnik/serwer.py" ] && [[ "$(dirname "$cel")" == "$REL" ]] || blad "$cel nie jest wydaniem $SKLADNIK"
  bezczynny "$srodowisko"
  mkdir -p "$SRODOWISKA/$(katalog_etapu "$srodowisko")" || return 1
  { ln -sfn "$(realpath --relative-to="$SRODOWISKA/$(katalog_etapu "$srodowisko")" "$cel")" "$(link "$srodowisko").nowy" && mv -Tf "$(link "$srodowisko").nowy" "$(link "$srodowisko")"; } || return 1
  sudo install -d -o "$UZYTKOWNIK" -g "$UZYTKOWNIK" -m 0750 "${PRACA[$srodowisko]}" || return 1
  sudo install -o "$UZYTKOWNIK" -g "$UZYTKOWNIK" -m 0640 "$cel/konfiguracja/praca-CLAUDE.md" "${PRACA[$srodowisko]}/CLAUDE.md" || return 1
  echo "$srodowisko -> $(basename "$cel")"
  sudo systemctl restart "${JEDNOSTKA[$srodowisko]}" || { echo "   restart ${JEDNOSTKA[$srodowisko]} nieudany"; return 1; }
}

pokaz_stan() {
  for e in przedsionek production; do
    printf '%-12s %s  ' "$e" "$(wydanie_srodowiska "$e")"
    stan "$e" | "$PY" -c 'import json,sys
try: d=json.load(sys.stdin)
except Exception: print("(nie odpowiada)"); sys.exit()
print("etap", d.get("etap"), "licznik", d.get("licznik"), "podłączenie", d.get("podlaczenie_przedsionka"))' || true
  done
}

case "$TRYB" in
  ""|--stan) sed -n '2,19p' "$0"; echo; pokaz_stan; exit 0 ;;

  --lista)
    for w in "$REL"/*/; do
      [ -f "$w/WYDANIE" ] || continue
      printf '%-40s %s %s\n' "$(basename "$w")" "$(sed -n 's/^commit=//p' "$w/WYDANIE" | cut -c1-8)" \
        "$(cat "$w/KONTROLA" 2>/dev/null | tr '\n' ' ' || echo 'bez kontroli przedsionka')"
    done
    pokaz_stan; exit 0 ;;

  --przedsionek)
    SHA=$(git -C "$REPO" rev-parse HEAD)
    [ -z "$(git -C "$REPO" status --porcelain --untracked-files=no -- "$SKLADNIK")" ] \
      || blad "$SKLADNIK w $REPO ma niezatwierdzone zmiany — wydanie tylko z zatwierdzonego commita"
    WERSJA=$(git -C "$REPO" show "$SHA:$SKLADNIK/WERSJA" | tr -d '[:space:]')
    W=$REL/$(date -u +%Y-%m-%d)-v$WERSJA-${SHA:0:8}
    if [ -e "$W" ]; then
      # Wydanie tego commita już jest (np. przerwane przełączenie przy zajętym przedsionku): tylko przełączenie i kontrola.
      grep -q "^commit=$SHA$" "$W/WYDANIE" 2>/dev/null || blad "$W istnieje, ale nie jest wydaniem commita $SHA"
      echo "== $(basename "$W") już wydane — przełączenie przedsionka i kontrola"
    else
    mkdir -p "$BUD" "$REL"
    T=$(mktemp -d "$BUD/$SKLADNIK-XXXXXX")
    git -C "$REPO" archive "$SHA" "$SKLADNIK" | tar -x -C "$T" --strip-components=1
    echo "== $SKLADNIK $WERSJA @ ${SHA:0:8} ($(git -C "$REPO" log -1 --format=%s | cut -c1-70))"
    echo "== Testy silnika ($PY)"
    (cd "$T/silnik" && "$PY" -W ignore::ResourceWarning -m unittest discover -s . -p 'test_*.py' \
      && "$PY" -W ignore::ResourceWarning -m unittest discover -s testy) || blad "testy niezaliczone — wydanie przerwane ($T)" 4
    find "$T" -name __pycache__ -prune -exec rm -rf {} +
    printf 'wersja=%s\ncommit=%s\nopis=%s\ndata=%s\n' "$WERSJA" "$SHA" \
      "$(git -C "$REPO" log -1 --format=%s | cut -c1-200)" "$(date -u +%FT%TZ)" > "$T/WYDANIE"
    chgrp -R "$GRUPA" "$T"
    chmod -R u+rwX,g=rX,o=rX "$T"   # kod wydania bez zapisu dla grupy (BEZ-5)
    mv -T "$T" "$W"
    fi
    sudo install -d -o "$UZYTKOWNIK" -g "$UZYTKOWNIK" -m 0700 \
      "$DANE_PRZEDSIONKA" "$DANE_PRZEDSIONKA/wyniki" "$DANE_PRZEDSIONKA/przebiegi" "$DANE_PRZEDSIONKA/crs" \
      "$DANE_PRZEDSIONKA/crs/sprawy" "$DANE_PRZEDSIONKA/crs/akta"
    przelacz przedsionek "$W" || blad "przełączenie przedsionka na $(basename "$W") nieudane" 5
    echo "== Kontrola przedsionka"
    if kontrola przedsionek; then
      printf 'przedsionek=zaliczona %s\n' "$(date -u +%FT%TZ)" > "$W/KONTROLA"
      echo "Przedsionek gotowy. Dalej: --analiza-kontrolna, --podlacz [MINUTY], po zatwierdzeniu --produkcja"
    else
      blad "kontrola przedsionka niezaliczona — wydanie $(basename "$W") nie przejdzie na produkcję" 5
    fi ;;

  --analiza-kontrolna)
    [ "$(wydanie_srodowiska przedsionek)" != brak ] || blad "przedsionek nie ma wydania (--przedsionek)"
    W=$(readlink -f "$(link przedsionek)")
    CIALO=$("$PY" -c 'import json,sys,time; d=json.load(open(sys.argv[1])); d["sprawa_id"]="przedsionek-kontrola-"+time.strftime("%Y%m%d-%H%M%S"); print(json.dumps(d,ensure_ascii=False))' \
      "$W/konfiguracja/analiza-kontrolna.json")
    echo "== Analiza kontrolna na przedsionku ($(basename "$W")), pełny bieg wtyczki — do 30 min"
    if zlecenie przedsionek /analiza "$CIALO"; then
      printf 'analiza_kontrolna=zaliczona %s\n' "$(date -u +%FT%TZ)" >> "$W/KONTROLA"
    else
      printf 'analiza_kontrolna=niezaliczona %s\n' "$(date -u +%FT%TZ)" >> "$W/KONTROLA"; exit 5
    fi ;;

  --podlacz)
    MINUTY=${2:-30}
    [[ "$MINUTY" =~ ^[0-9]+$ ]] && [ "$MINUTY" -ge 1 ] && [ "$MINUTY" -le 240 ] || blad "MINUTY: 1–240"
    WP=$(wydanie_srodowiska przedsionek)
    [ "$WP" != brak ] && [ -f "$REL/$WP/KONTROLA" ] || blad "przedsionek bez zaliczonej kontroli — najpierw --przedsionek"
    stan przedsionek >/dev/null || blad "przedsionek nie odpowiada"
    "$PY" -c 'import json,sys,time; t=time.time(); print(json.dumps({"od": t, "do": t+60*int(sys.argv[1]), "wydanie": sys.argv[2]}))' \
      "$MINUTY" "$WP" | sudo install -o "$UZYTKOWNIK" -g "$UZYTKOWNIK" -m 0600 /dev/stdin "$PODLACZENIE"
    echo "Aplikacja podłączona do przedsionka ($WP) na $MINUTY min — do $(date -u -d "+$MINUTY min" +%H:%M) UTC;"
    echo "zlecenia /analiza i /asystent produkcji liczy przedsionek (odpowiedź ma pole przedsionek). Koniec wcześniej: --odlacz" ;;

  --odlacz)
    sudo rm -f "$PODLACZENIE"; echo "Przedsionek odłączony; aplikację obsługuje produkcja." ;;

  --produkcja)
    WP=$(wydanie_srodowiska przedsionek)
    [ "$WP" != brak ] || blad "przedsionek nie ma wydania"
    grep -q '^przedsionek=zaliczona' "$REL/$WP/KONTROLA" 2>/dev/null || blad "$WP bez zaliczonej kontroli przedsionka"
    # Ostatnia pełna analiza kontrolna tego wydania musi być zaliczona: sprawny czat nie dowodzi sprawnego toru analiz,
    # a późniejsza porażka unieważnia wcześniejszy sukces (OPS-04). Świadome pominięcie (poprawka awaryjna):
    # BEZ_ANALIZY_KONTROLNEJ=1, zapisywane w KONTROLA.
    ANALIZA=$(grep '^analiza_kontrolna=' "$REL/$WP/KONTROLA" 2>/dev/null | tail -1 | cut -d' ' -f1 || true)
    if [ "$ANALIZA" != analiza_kontrolna=zaliczona ]; then
      [ "${BEZ_ANALIZY_KONTROLNEJ:-}" = 1 ] \
        || blad "$WP bez zaliczonej ostatniej analizy kontrolnej (${ANALIZA:-brak}) — najpierw --analiza-kontrolna (BEZ_ANALIZY_KONTROLNEJ=1 pomija)"
      printf 'analiza_kontrolna=pominieta %s\n' "$(date -u +%FT%TZ)" >> "$REL/$WP/KONTROLA"
    fi
    [ "$(wydanie_srodowiska production)" = "$WP" ] && blad "produkcja już działa na $WP"
    POPRZEDNIE=$(wydanie_srodowiska production)
    # Wskaźnik poprzedniego wydania przed zmianą: nieudany restart nie może zostawić go nieustawionego (OPS-01).
    [ "$POPRZEDNIE" != brak ] && echo "$POPRZEDNIE" > "$REL/.poprzednie-produkcja"
    sudo rm -f "$PODLACZENIE"
    if ! { przelacz production "$REL/$WP" && echo "== Kontrola produkcji" && kontrola production; }; then
      [ "$POPRZEDNIE" = brak ] && blad "przełączenie albo kontrola produkcji niezaliczone, brak wydania do wycofania" 5
      echo "Przełączenie albo kontrola produkcji niezaliczone — wycofanie do $POPRZEDNIE"
      WYMUS=1 przelacz production "$REL/$POPRZEDNIE" || echo "UWAGA: wycofanie do $POPRZEDNIE nie powiodło się — sprawdź ${JEDNOSTKA[production]}"
      kontrola production || true
      exit 5
    fi
    printf 'produkcja=%s\n' "$(date -u +%FT%TZ)" >> "$REL/$WP/KONTROLA"
    [ "$POPRZEDNIE" = brak ] || odloz_do_cofniecia "$POPRZEDNIE" poprzednia-produkcja "zastąpione na produkcji przez $WP"
    punkt_przywracania "silnik na produkcji: $WP"
    echo "Produkcja na $WP. Wycofanie: $0 --wycofaj" ;;

  --wycofaj)
    P=$(cat "$REL/.poprzednie-produkcja" 2>/dev/null) || blad "brak $REL/.poprzednie-produkcja"
    OBECNE=$(wydanie_srodowiska production)
    przelacz production "$REL/$P" || blad "wycofanie produkcji do $P nieudane (restart) — sprawdź ${JEDNOSTKA[production]}" 5
    echo "$OBECNE" > "$REL/.poprzednie-produkcja"
    kontrola production
    [ "$OBECNE" = brak ] || odloz_do_cofniecia "$OBECNE" wycofana-z-produkcji "wycofane z produkcji; produkcja na $P"
    punkt_przywracania "wycofanie silnika do $P" ;;

  *) sed -n '2,19p' "$0"; exit 2 ;;
esac
