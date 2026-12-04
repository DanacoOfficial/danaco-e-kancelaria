<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# tools/e-kancelaria/external-monitor — monitoring zewnętrzny e-kancelaria.app (z danaco-nexus)

## Cel
Niezależna kontrola e-kancelaria.app uruchamiana na danaco-nexus co 5 minut: strona, `/api/health`, Worker oraz przez tunel SSH generator PDF i engine analiz (`/engine/stan`). Alarm idzie pocztą z serwera pocztowego nexusa, więc działa także przy niedostępnym danaco-server. Dawniej `infrastruktura/monitoring-zewnetrzny/` i jednostka `ekancelaria-monitor-zewnetrzny`; nazwa według `plan-zmiany-nazw.md` E11g.

## Kto korzysta
Na danaco-nexus: `/usr/local/sbin/danaco-e-kancelaria-external-monitor.py` i jednostki `danaco-e-kancelaria-external-monitor.{service,timer}` instalowane z tego katalogu według `INSTALACJA.md`; kontrola `external-monitor` w `deploy/website/steps/build`.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | admin | tak |
| `INSTALACJA.md` | instalacja, sprawdzenie i wycofanie na danaco-nexus | admin (repozytorium) | tak |
| `external_monitor.py` | program kontroli (opcje `--test-run`, `--test-mail`) | admin (repozytorium) | tak |
| `test_monitor.py` | testy bez sieci, SSH i poczty | admin (repozytorium) | tak |
| `danaco-e-kancelaria-external-monitor.service` | jednostka przebiegu (nexus) | admin (repozytorium) | tak |
| `danaco-e-kancelaria-external-monitor.timer` | harmonogram co 5 minut (nexus) | admin (repozytorium) | tak |
| `konfiguracja.przyklad.env` | wzór zmiennych `MONITOR_*` (bez wartości sekretów) | admin (repozytorium) | tak |

## Sprzątanie
Nic nie powstaje tu w czasie pracy; stan i dziennik są na danaco-nexus (journal jednostki). Pliki zmienia się wyłącznie przez repozytorium.
