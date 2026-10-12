#!/usr/bin/env bash
# Cykl wydań Danaco Core LexArena (silnik sesji LexArena, osobna usługa): repozytorium → przedsionek → produkcja.
#
#   wydanie-danaco-core-lexarena.sh                  stan: wydania przedsionka i produkcji
#   wydanie-danaco-core-lexarena.sh --przedsionek    wydanie z HEAD (testy), przedsionek na nim, kontrola przedsionka
#   wydanie-danaco-core-lexarena.sh --produkcja      wydanie z przedsionka na produkcję (po zatwierdzeniu właściciela);
#                                                    nieudana kontrola produkcji = samoczynne wycofanie, a przy pierwszym
#                                                    wydaniu (bez poprzedniej produkcji) zatrzymanie usługi
#   wydanie-danaco-core-lexarena.sh --wycofaj        produkcja wraca do wydania z .poprzednie-produkcja
#   wydanie-danaco-core-lexarena.sh --lista          wydania z wersją, commitem i wynikiem kontroli przedsionka
#
# Źródło: `git archive HEAD danaco-core-lexarena` (czyste drzewo w tym katalogu), nigdy pliki z dysku.
# Kontrola instancji: GET /stan (wydanie zgodne z dowiązaniem, etap) oraz próbna runda POST /runda na krótkim,
# fikcyjnym opisie (nagłówek X-Lexarena-Sekret, sekret czytany z pliku env przez sudo, bez wypisywania).
# --produkcja i --wycofaj tworzą punkt przywracania całego stanu (punkty-przywracania.sh: aplikacja, silnik, Worker).
# Restart instancji tylko przy w_toku 0 i w_kolejce 0; WYMUS=1 pomija tę kontrolę. Zmienna REPO wskazuje inną kopię roboczą.
set -euo pipefail

KORZEN=/danaco-server/danaco-projects/e-kancelaria-app
REPO=${REPO:-$KORZEN/repositories/aplikacja}
SKLADNIK=danaco-core-lexarena
REL=$KORZEN/releases/$SKLADNIK
SRODOWISKA=$KORZEN/environments
BUD=$KORZEN/build/wydania
DANE=$SRODOWISKA/production/data/lexarena
DANE_PRZEDSIONKA=$SRODOWISKA/staging/data/lexarena
SEKRETY=/etc/danaco/secrets/e-kancelaria-app/ekancelaria-lexarena.env
UZYTKOWNIK=ekancelaria-silnik
GRUPA=danaco-projekty
PY=/usr/bin/python3
TRYB=${1:-}

declare -A PORT=([przedsionek]=8799 [production]=8798)
declare -A JEDNOSTKA=([przedsionek]=ekancelaria-lexarena-przedsionek [production]=ekancelaria-lexarena)
declare -A DANE_ETAPU=([przedsionek]=$DANE_PRZEDSIONKA [production]=$DANE)

blad() { printf 'BŁĄD: %s\n' "$1" >&2; exit "${2:-2}"; }
katalog_etapu() { if [ "$1" = przedsionek ]; then echo staging; else echo "$1"; fi; }
link() { echo "$SRODOWISKA/$(katalog_etapu "$1")/$SKLADNIK"; }
wydanie_srodowiska() { [ -L "$(link "$1")" ] && basename "$(readlink -f "$(link "$1")")" || echo brak; }

stan() { curl -s --max-time 10 "http://127.0.0.1:${PORT[$1]}/stan"; }

# Punkt przywracania wydania (punkty-przywracania.sh: kopia bazowa i przyrosty); jego błąd nie cofa wydania.
punkt_przywracania() {
  "$(dirname "$(readlink -f "$0")")/punkty-przywracania.sh" utworz --zrodlo wydanie-danaco-core-lexarena --opis "$1" \
    || echo "   uwaga: punkt przywracania nie powstał (produkcja bez zmian); ręcznie: punkty-przywracania.sh utworz"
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
  "$PY" -c 'import json,sys; d=json.loads(sys.argv[1]); l=d.get("licznik") or {}
sys.exit(0 if int(l.get("w_toku") or 0)==0 and int(l.get("w_kolejce") or 0)==0 and int(d.get("w_przekazaniu") or 0)==0 else 1)' "$s" \
    || blad "$1 liczy sesję ($s) — restart przerwałby ją; ponów przy w_toku 0 (WYMUS=1 pomija)"
  # Gniazda ESTABLISHED lokalnego portu: ruch w toku blokuje restart tak samo jak licznik.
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
  [ "$aktywne" -eq 0 ] || blad "$1 ma $aktywne aktywnych połączeń HTTP — restart przerwany (WYMUS=1 pomija)"
}

# Próbna runda do instancji z sekretem z /etc/danaco (czyta root; sekret nie trafia na ekran ani do argumentów).
# Opis jest fikcyjny; odpowiedź uczestnika pusta, więc silnik rozpoczyna sesję.
proba_rundy() {
  sudo "$PY" -I - "${PORT[$1]}" "$SEKRETY" <<'PYEOF'
import json, sys, time, urllib.error, urllib.request
port, plik = sys.argv[1], sys.argv[2]
sekret = ""
for w in open(plik, encoding="utf-8"):
    if w.startswith("LEXARENA_SEKRET="):
        sekret = w.split("=", 1)[1].strip().strip('"')
cialo = {
    "sesja_id": "kontrola-" + time.strftime("%Y%m%d-%H%M%S"),
    "kategoria": "windykacja",
    "brief": "Fikcyjna sprawa kontrolna: wierzyciel żąda zapłaty 2000 zł za usługę wykonaną w 2024 roku, dłużnik twierdzi, że usługa była wadliwa.",
    "zrodla": {"wersja": 1, "zapytania": [], "przepisy": [], "orzeczenia": [], "brak": ["kontrola"]},
    "transkrypt": [],
    "odpowiedz": "",
    "runda": 1,
    "rund_limit": 3,
}
z = urllib.request.Request(f"http://127.0.0.1:{port}/runda", data=json.dumps(cialo).encode(), method="POST",
                           headers={"Content-Type": "application/json", "X-Lexarena-Sekret": sekret})
t = time.time()
try:
    with urllib.request.urlopen(z, timeout=120) as o:
        kod, d = o.status, json.load(o)
except urllib.error.HTTPError as b:
    kod, d = b.code, json.load(b)
odp = d.get("odpowiedz") or ""
print(json.dumps({"kod": kod, "ok": d.get("ok"), "blad": d.get("kod"), "czas_s": round(time.time() - t, 1),
                  "model": d.get("model"), "konto": d.get("konto"), "odpowiedz": odp[:160]}, ensure_ascii=False))
sys.exit(0 if d.get("ok") and odp.strip() else 1)
PYEOF
}

# Kontrola instancji: wydanie z /stan zgodne z dowiązaniem, etap, miejsce Code CLI, próbna runda przez model.
kontrola() {
  local s commit
  s=$(curl -s --retry 20 --retry-delay 1 --retry-connrefused --max-time 10 "http://127.0.0.1:${PORT[$1]}/stan") \
    || { echo "   /stan nie odpowiada"; return 1; }
  commit=$(sed -n 's/^commit=//p' "$(link "$1")/WYDANIE")
  "$PY" -c 'import json,sys; d=json.loads(sys.argv[1]); w=d.get("wydanie") or {}
ok = d.get("ok") and w.get("commit")==sys.argv[2] and d.get("etap")==sys.argv[3]
print("   /stan:", "etap", d.get("etap"), "wersja", w.get("wersja"), "commit", (w.get("commit") or "")[:8], "miejsce", (d.get("miejsce") or {}).get("ok"))
sys.exit(0 if ok else 1)' "$s" "$commit" "$([ "$1" = production ] && echo produkcja || echo przedsionek)" || return 1
  echo -n "   próbna runda: "
  proba_rundy "$1"
}

# Dowiązanie środowiska na wydanie, katalog danych, restart instancji. Zwraca 1 przy nieudanym kroku po zmianie
# dowiązania, żeby wywołujący mógł wycofać produkcję; bezczynność instancji i poprawność wydania sprawdza
# przed zmianą i przerywa skrypt.
przelacz() {
  local srodowisko=$1 cel=$2
  [ -f "$cel/silnik/serwer.py" ] && [[ "$(dirname "$cel")" == "$REL" ]] || blad "$cel nie jest wydaniem $SKLADNIK"
  bezczynny "$srodowisko"
  mkdir -p "$SRODOWISKA/$(katalog_etapu "$srodowisko")" || return 1
  { ln -sfn "$(realpath --relative-to="$SRODOWISKA/$(katalog_etapu "$srodowisko")" "$cel")" "$(link "$srodowisko").nowy" && mv -Tf "$(link "$srodowisko").nowy" "$(link "$srodowisko")"; } || return 1
  # Jednostka ma ReadWritePaths na ten katalog, więc musi istnieć przed startem.
  sudo install -d -o "$UZYTKOWNIK" -g "$UZYTKOWNIK" -m 0700 "${DANE_ETAPU[$srodowisko]}" || return 1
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
  ""|--stan) sed -n '2,16p' "$0"; echo; pokaz_stan; exit 0 ;;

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
    (cd "$T/silnik" && "$PY" -B -W ignore::ResourceWarning -m unittest discover -s . -p 'test_*.py') \
      || blad "testy niezaliczone — wydanie przerwane ($T)" 4
    find "$T" -name __pycache__ -prune -exec rm -rf {} +
    printf 'wersja=%s\ncommit=%s\nopis=%s\ndata=%s\n' "$WERSJA" "$SHA" \
      "$(git -C "$REPO" log -1 --format=%s | cut -c1-200)" "$(date -u +%FT%TZ)" > "$T/WYDANIE"
    chgrp -R "$GRUPA" "$T"
    chmod -R u+rwX,g=rX,o=rX "$T"   # kod wydania bez zapisu dla grupy
    mv -T "$T" "$W"
    fi
    przelacz przedsionek "$W" || blad "przełączenie przedsionka na $(basename "$W") nieudane" 5
    echo "== Kontrola przedsionka"
    if kontrola przedsionek; then
      printf 'przedsionek=zaliczona %s\n' "$(date -u +%FT%TZ)" > "$W/KONTROLA"
      echo "Przedsionek gotowy. Dalej, po zatwierdzeniu właściciela: --produkcja"
    else
      blad "kontrola przedsionka niezaliczona — wydanie $(basename "$W") nie przejdzie na produkcję" 5
    fi ;;

  --produkcja)
    WP=$(wydanie_srodowiska przedsionek)
    [ "$WP" != brak ] || blad "przedsionek nie ma wydania"
    grep -q '^przedsionek=zaliczona' "$REL/$WP/KONTROLA" 2>/dev/null || blad "$WP bez zaliczonej kontroli przedsionka"
    [ "$(wydanie_srodowiska production)" = "$WP" ] && blad "produkcja już działa na $WP"
    POPRZEDNIE=$(wydanie_srodowiska production)
    # Wskaźnik poprzedniego wydania przed zmianą: nieudany restart nie może zostawić go nieustawionego.
    [ "$POPRZEDNIE" != brak ] && echo "$POPRZEDNIE" > "$REL/.poprzednie-produkcja"
    if ! { przelacz production "$REL/$WP" && echo "== Kontrola produkcji" && kontrola production; }; then
      if [ "$POPRZEDNIE" = brak ]; then
        # Pierwsze wydanie: nie ma do czego wracać, więc usługa nie może zostać w niesprawnym stanie.
        echo "Pierwsze wydanie produkcji niezaliczone — zatrzymanie ${JEDNOSTKA[production]}"
        sudo systemctl stop "${JEDNOSTKA[production]}" || echo "UWAGA: zatrzymanie ${JEDNOSTKA[production]} nie powiodło się — zatrzymaj ręcznie"
        blad "przełączenie albo kontrola produkcji niezaliczone, brak wydania do wycofania; usługa zatrzymana" 5
      fi
      echo "Przełączenie albo kontrola produkcji niezaliczone — wycofanie do $POPRZEDNIE"
      WYMUS=1 przelacz production "$REL/$POPRZEDNIE" || echo "UWAGA: wycofanie do $POPRZEDNIE nie powiodło się — sprawdź ${JEDNOSTKA[production]}"
      kontrola production || true
      exit 5
    fi
    printf 'produkcja=%s\n' "$(date -u +%FT%TZ)" >> "$REL/$WP/KONTROLA"
    punkt_przywracania "LexArena na produkcji: $WP"
    echo "Produkcja na $WP. Wycofanie: $0 --wycofaj" ;;

  --wycofaj)
    P=$(cat "$REL/.poprzednie-produkcja" 2>/dev/null) || blad "brak $REL/.poprzednie-produkcja"
    OBECNE=$(wydanie_srodowiska production)
    przelacz production "$REL/$P" || blad "wycofanie produkcji do $P nieudane (restart) — sprawdź ${JEDNOSTKA[production]}" 5
    echo "$OBECNE" > "$REL/.poprzednie-produkcja"
    kontrola production
    punkt_przywracania "wycofanie LexAreny do $P" ;;

  *) sed -n '2,16p' "$0"; exit 2 ;;
esac
