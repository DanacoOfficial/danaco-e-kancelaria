#!/bin/bash
# Kontrola TRESCI strefy przepisow e-kancelaria.app — uzupelnienie sprawdz.sh,
# ktory sprawdza kody odpowiedzi i dlatego nie widzi awarii zaplecza.
#
# Powod: strony artykulow biora tresc przez most z `revalidate: 86400`, wiec po
# awarii bazy przez dobe wygladaja poprawnie. 04.09.2026 zaplecze lezalo od pol
# godziny, a 12 uslug raportowalo 12/12.
#
# Pyta o KONKRETNY przepis WPROST w API (z pominieciem pamieci podrecznej witryny)
# i sprawdza, czy w odpowiedzi jest spodziewany tytul jednostki.
#
# Uzycie: kontrola-tresci-przepisow.sh   (kod wyjscia 0 = OK, 1 = awaria)

set -u
API="${DANACO_LEX_API:-http://10.66.0.2:8761}"
KLUCZ="${DANACO_LEX_KLUCZ:-}"
if [ -z "$KLUCZ" ]; then
  # na danaco-data: token uslugi API; na danaco-web: klucz mostu przepisow
  # Klucz abonencki mostu przepisow (danaco-web). UWAGA: DANACO_LEX_TOKEN z .env
  # uslugi API to NIE jest ten klucz — API prowadzi wlasny rejestr subskrypcji
  # i token uslugi dostaje "Brak uprawnienia". Sprawdzone 04.09.2026.
  KLUCZ=$(sudo grep -h '^MOST_KLUCZ=' /srv/danaco/e-kancelaria/serwis/most-przepisy/konfiguracja.env 2>/dev/null | cut -d= -f2- | tr -d '"' | tr -d "'")
  [ -n "$KLUCZ" ] || KLUCZ=$(ssh -o ConnectTimeout=5 ubuntu@10.66.0.3 "sudo grep -h '^MOST_KLUCZ=' /srv/danaco/e-kancelaria/serwis/most-przepisy/konfiguracja.env" 2>/dev/null | cut -d= -f2- | tr -d '"' | tr -d "'")
fi
[ -n "$KLUCZ" ] || { echo "BRAK KLUCZA — ustaw DANACO_LEX_KLUCZ"; exit 1; }

# akt | numer (GOLY, bez "art." — API pyta WHERE numer=?) | fragment spodziewanego tytulu
PROBY=(
  "KC|118|Terminy przedawnienia"
  "KP|53|bez wypowiedzenia"
  "KK|286|"
)

bledy=0
for p in "${PROBY[@]}"; do
  IFS='|' read -r akt nr oczek <<< "$p"
  odp=$(timeout 12 curl -s -X POST -H "X-Danaco-Klucz: $KLUCZ" \
        -H 'content-type: application/json' \
        -d "{\"akt\":\"$akt\",\"jednostka\":\"$nr\"}" "$API/artykul")
  if [ -z "$odp" ]; then
    printf '%-28s %s\n' "art. $nr $akt" "BRAK ODPOWIEDZI (przekroczony czas)"; bledy=$((bledy+1)); continue
  fi
  if ! grep -q '"znaleziono": *true' <<< "$odp"; then
    powod=$(sed -n 's/.*"przyczyna": *"\([^"]*\)".*/\1/p' <<< "$odp" | head -1)
    printf '%-28s %s\n' "art. $nr $akt" "NIE ZNALEZIONO${powod:+ ($powod)}"; bledy=$((bledy+1)); continue
  fi
  if [ -n "$oczek" ] && ! grep -qF "$oczek" <<< "$odp"; then
    printf '%-28s %s\n' "art. $nr $akt" "TRESC NIE PASUJE (brak: $oczek)"; bledy=$((bledy+1)); continue
  fi
  printf '%-28s %s\n' "art. $nr $akt" "OK"
done

# Deskryptory API — wyciek polaczen wiesza usluge przy ~500 zadaniach.
pid=$(systemctl show danaco-lex-api -p MainPID --value 2>/dev/null)
if [ -n "$pid" ] && [ "$pid" != 0 ]; then
  fd=$(sudo ls /proc/"$pid"/fd 2>/dev/null | wc -l)
  limit=$(sudo grep 'Max open files' /proc/"$pid"/limits 2>/dev/null | awk '{print $4}')
  printf '%-28s %s\n' "deskryptory API" "$fd z $limit"
  [ -n "$limit" ] && [ "$fd" -gt $((limit * 3 / 4)) ] && { echo "  OSTRZEZENIE: ponad 75% limitu — restart uslugi zwolni polaczenia"; bledy=$((bledy+1)); }
fi

# Dziennik WAL — czytelnicy blokuja domkniecie, dziennik rosnie bez konca.
wal=$(stat -c %s /srv/danaco/lex/lex.db-wal 2>/dev/null || echo 0)
printf '%-28s %s MiB\n' "dziennik WAL" "$((wal / 1048576))"
[ "$wal" -gt $((1024 * 1024 * 1024)) ] && { echo "  OSTRZEZENIE: WAL ponad 1 GiB — zapisy beda sie blokowac"; bledy=$((bledy+1)); }

echo
[ "$bledy" -eq 0 ] && { echo "Wynik: strefa przepisow sprawna"; exit 0; }
echo "Wynik: $bledy problemow"; exit 1
