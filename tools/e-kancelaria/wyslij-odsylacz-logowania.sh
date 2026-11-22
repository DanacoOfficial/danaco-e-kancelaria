#!/usr/bin/env bash
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
# Wysyla klientowi z zawieszonej sprawy odsylacz logowania (purpose=login),
# przez ten sam kanal, ktorego uzywa platforma. URUCHAMIAC DOPIERO PO AKCEPTACJI
# tresci i wariantu przez Operatora (zob. dokumentacja/wiadomosc-zawieszone-sprawy.md).
#
# Uzycie: wyslij-odsylacz-logowania.sh <adres-email>
# Skrypt nie wysyla nic sam z siebie — trzeba go wywolac z adresem.
set -euo pipefail
ADRES="${1:?podaj adres e-mail klienta}"
API="https://api.e-kancelaria.app"

echo "Wysylka odsylacza logowania na: $ADRES"
read -r -p "Potwierdz (wpisz TAK): " ZGODA
[ "$ZGODA" = "TAK" ] || { echo "Przerwano."; exit 1; }

KOD=$(curl -sS -o /tmp/odsylacz.out -w "%{http_code}" -X POST "$API/auth/request-link" \
  -H "Content-Type: application/json" -H "Origin: https://e-kancelaria.app" \
  -d "{\"email\":\"$ADRES\",\"purpose\":\"login\"}" --max-time 30)
echo "Odpowiedz Workera: $KOD"; head -c 200 /tmp/odsylacz.out; echo; rm -f /tmp/odsylacz.out
[ "$KOD" = "200" ] && echo "Odsylacz wyslany. Klient po zalogowaniu zobaczy sprawe w panelu."
