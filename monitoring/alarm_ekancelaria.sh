#!/bin/bash
# Danaco — straznik stanu e-kancelaria.app.
# Skrypt cichy: bez wyjscia i bez poczty, dopoki nie wykryje problemu.
# Kontrole: punkty koncowe HTTP, uslugi na danaco-web i danaco-system,
# waznosc certyfikatu, wolne miejsce na danaco-web.
# Tlumienie powtorzen: znacznik per typ alarmu, okno 6 godzin.
set -u

KATALOG="/srv/danaco/monitoring-ekancelaria"
ZNACZNIKI="$KATALOG/znaczniki"
ADRES="dnaharnowicz@danaco-group.pl"
MSMTPRC="/srv/danaco/lex/.msmtprc"
TERAZ="$(TZ=Europe/Warsaw date '+%Y-%m-%d %H:%M')"
OKNO_TLUMIENIA=21600
PROG_CERT_DNI=21
PROG_DYSK_GB=10
WEB="ubuntu@10.66.0.3"
SYSTEM="ubuntu@10.66.0.1"

mkdir -p "$ZNACZNIKI"
PROBLEMY=()
WYSLANE=()

wolno_wyslac() {
    local znacznik="$ZNACZNIKI/$1"
    [[ -f "$znacznik" ]] || return 0
    local wiek=$(( $(date +%s) - $(stat -c %Y "$znacznik") ))
    [[ $wiek -ge $OKNO_TLUMIENIA ]]
}

kod_http() { curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$1" 2>/dev/null; }

# 1. Punkty koncowe widziane przez klienta
NIEDOSTEPNE=()
for cel in \
    "strona glowna|https://e-kancelaria.app/" \
    "api zdrowia|https://e-kancelaria.app/api/health" \
    "ikona iOS|https://e-kancelaria.app/apple-icon" \
    "strefa przepisow|https://e-kancelaria.app/przepisy/kodeks-cywilny/art-415" \
    "Worker|https://api.e-kancelaria.app/health"
do
    NAZWA="${cel%%|*}"; URL="${cel#*|}"
    KOD="$(kod_http "$URL")"
    [[ "$KOD" == "000" || -z "$KOD" ]] && KOD="brak odpowiedzi"
    [[ "$KOD" != "200" ]] && NIEDOSTEPNE+=("${NAZWA} → ${KOD}")
done
if [[ ${#NIEDOSTEPNE[@]} -gt 0 ]] && wolno_wyslac alarm_http; then
    LISTA="$(printf '%s, ' "${NIEDOSTEPNE[@]}")"
    PROBLEMY+=("PUNKTY KONCOWE NIE ODPOWIADAJA POPRAWNIE: ${LISTA%, } (oczekiwane 200).")
    WYSLANE+=(alarm_http)
fi

# 2. Uslugi
MARTWE=()
ssh -o BatchMode=yes -o ConnectTimeout=15 "$WEB" 'systemctl is-active --quiet e-kancelaria' 2>/dev/null || MARTWE+=("e-kancelaria.service na danaco-web")
ssh -o BatchMode=yes -o ConnectTimeout=15 "$WEB" 'systemctl is-active --quiet nginx' 2>/dev/null || MARTWE+=("nginx na danaco-web")
if ssh -o BatchMode=yes -o ConnectTimeout=15 "$WEB" 'systemctl list-unit-files ekancelaria-most.service >/dev/null 2>&1 && systemctl is-enabled --quiet ekancelaria-most' 2>/dev/null; then
    ssh -o BatchMode=yes -o ConnectTimeout=15 "$WEB" 'systemctl is-active --quiet ekancelaria-most' 2>/dev/null || MARTWE+=("ekancelaria-most.service na danaco-web")
fi
if ssh -o BatchMode=yes -o ConnectTimeout=15 "$SYSTEM" 'systemctl list-unit-files ekancelaria-silnik.service >/dev/null 2>&1 && systemctl is-enabled --quiet ekancelaria-silnik' 2>/dev/null; then
    ssh -o BatchMode=yes -o ConnectTimeout=15 "$SYSTEM" 'systemctl is-active --quiet ekancelaria-silnik' 2>/dev/null || MARTWE+=("ekancelaria-silnik.service na danaco-system")
fi

# Strefa przepisow (most na danaco-web + most LEX na danaco-data)
if ssh -o BatchMode=yes -o ConnectTimeout=15 "$WEB" 'systemctl list-unit-files ekancelaria-most-przepisy.service >/dev/null 2>&1 && systemctl is-enabled --quiet ekancelaria-most-przepisy' 2>/dev/null; then
    ssh -o BatchMode=yes -o ConnectTimeout=15 "$WEB" 'systemctl is-active --quiet ekancelaria-most-przepisy' 2>/dev/null || MARTWE+=("ekancelaria-most-przepisy.service na danaco-web")
fi
if systemctl list-unit-files danaco-lex-most-ekancelaria.service >/dev/null 2>&1 && systemctl is-enabled --quiet danaco-lex-most-ekancelaria 2>/dev/null; then
    systemctl is-active --quiet danaco-lex-most-ekancelaria 2>/dev/null || MARTWE+=("danaco-lex-most-ekancelaria.service na danaco-data")
fi
if [[ ${#MARTWE[@]} -gt 0 ]] && wolno_wyslac alarm_uslugi; then
    LISTA="$(printf '%s, ' "${MARTWE[@]}")"
    PROBLEMY+=("USLUGI NIE DZIALAJA: ${LISTA%, }.")
    WYSLANE+=(alarm_uslugi)
fi

# 3. Waznosc certyfikatu
KONIEC="$(echo | openssl s_client -connect e-kancelaria.app:443 -servername e-kancelaria.app 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2)"
if [[ -n "$KONIEC" ]]; then
    DNI=$(( ( $(date -d "$KONIEC" +%s) - $(date +%s) ) / 86400 ))
    if [[ $DNI -lt $PROG_CERT_DNI ]] && wolno_wyslac alarm_certyfikat; then
        PROBLEMY+=("CERTYFIKAT WYGASA ZA $DNI DNI ($KONIEC).")
        WYSLANE+=(alarm_certyfikat)
    fi
fi

# 4. Wolne miejsce na danaco-web
WOLNE_GB="$(ssh -o BatchMode=yes -o ConnectTimeout=15 "$WEB" "df --output=avail -BG / | tail -1 | tr -dc '0-9'" 2>/dev/null)"
if [[ -n "$WOLNE_GB" && "$WOLNE_GB" -lt "$PROG_DYSK_GB" ]] && wolno_wyslac alarm_dysk; then
    PROBLEMY+=("MALO MIEJSCA NA danaco-web: ${WOLNE_GB} GB (prog ${PROG_DYSK_GB} GB).")
    WYSLANE+=(alarm_dysk)
fi

# 5. Kasa: wdrozony pakiet nie moze zadac Przelewy24. Metoda jest nieaktywna na
#    koncie Stripe (Operator: "przelewy 24 nie mamy"), a jawna lista metod bierze
#    gore nad konfiguracja konta — kazde takie wdrozenie blokuje CALA sprzedaz.
#    Wykrycie konczy sie naprawa pakietu i restartem: czekanie do rana kosztuje
#    wiecej niz tymczasowa poprawka na pakiecie. Kopia oryginalu zostaje obok.
NAPRAWA_P24="$(ssh -o BatchMode=yes -o ConnectTimeout=25 "$WEB" 'PLIKI=$(sudo grep -rl "payment_method_types\[[0-9]\]\":\"p24\"" /srv/e-kancelaria/current/.next/server 2>/dev/null); [ -z "$PLIKI" ] && exit 0; for P in $PLIKI; do sudo cp -a "$P" "$P.przed-poprawka-p24-$(date +%Y%m%d-%H%M)"; sudo perl -pi -e "s/\"payment_method_types\[[0-9]+\]\":\"p24\",//g" "$P"; done; sudo systemctl restart e-kancelaria; sudo readlink /srv/e-kancelaria/current' 2>/dev/null)"
if [[ -n "$NAPRAWA_P24" ]]; then
    # Kazde wystapienie to rozjazd zrodel z produkcja — poczta idzie ZAWSZE,
    # bez tlumienia. Automat, ktory naprawia po cichu, ukrywa przyczyne.
    WYDANIE="${NAPRAWA_P24##*/}"
    echo "$(date '+%Y-%m-%dT%H:%M:%S%z') wydanie=$WYDANIE" >> "$KATALOG/naprawy-p24.log"
    ILE=$(grep -c '' "$KATALOG/naprawy-p24.log" 2>/dev/null || echo 1)
    if [[ "$ILE" -gt 1 ]]; then
        PROBLEMY+=("PO RAZ $ILE: wdrozenie witryny ($WYDANIE) znowu przywrocilo Przelewy24 w liscie metod platnosci. Pakiet naprawiony automatycznie, ale POWTARZALNOSC OZNACZA ROZJAZD ZRODEL Z PRODUKCJA — budowa idzie z drzewa, w ktorym p24 nadal jest. Sprawdzic, z jakiego drzewa powstalo wydanie: zrodlo produkcji to danaco-web:/srv/danaco/budowa-ekancelaria/e-kancelaria (pod gitem). Historia napraw: $KATALOG/naprawy-p24.log")
    else
        PROBLEMY+=("WDROZENIE WITRYNY ($WYDANIE) PRZYWROCILO Przelewy24 W LISCIE METOD PLATNOSCI — bez reakcji zadna platnosc by nie przeszla. Pakiet naprawiony automatycznie, usluga zrestartowana, kopia oryginalu obok pliku. To poprawka na pakiecie: p24 musi zniknac ze ZRODEL witryny (handler /api/stripe/checkout).")
    fi
    WYSLANE+=(alarm_p24)
fi

[[ ${#PROBLEMY[@]} -eq 0 ]] && exit 0

{
    echo "To: $ADRES"
    echo "From: Danaco e-kancelaria <dnaharnowicz@danaco-group.pl>"
    echo "Subject: [ALARM] e-kancelaria.app — wykryto problem $TERAZ"
    echo "Content-Type: text/plain; charset=UTF-8"
    echo
    echo "E-KANCELARIA.APP — ALARM STRAZNIKA STANU"
    echo "Data i godzina: $TERAZ (Europe/Warsaw)"
    echo
    echo "Wykryte problemy:"
    for p in "${PROBLEMY[@]}"; do echo "  - $p"; done
    echo
    echo "Dziennik uslugi:  ssh ubuntu@10.66.0.3 'journalctl -u e-kancelaria -n 50'"
    echo "Dziennik nginx:   /var/log/nginx/e-kancelaria.error.log"
} | msmtp --file="$MSMTPRC" "$ADRES" 2>/dev/null

for z in "${WYSLANE[@]}"; do touch "$ZNACZNIKI/$z"; done
