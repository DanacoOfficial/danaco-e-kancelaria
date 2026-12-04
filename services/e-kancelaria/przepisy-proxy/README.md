<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# services/e-kancelaria/przepisy-proxy — proxy przepisów (baza LEX) e-kancelaria.app (program wydań `services`)

## Cel
Reverse proxy z białą listą czynności (tylko odczyt przepisów i orzecznictwa) między serwerem aplikacji (Next.js SSR) a API bazy prawa LEX. Nasłuch wyłącznie 127.0.0.1:3200. Dawniej `infrastruktura/most-przepisy/` (`most_przepisy.py`); nazwa według `plan-zmiany-nazw.md` E11g.

## Kto korzysta
Jednostka `danaco-e-kancelaria-przepisy-proxy.service` (sekrety w `/etc/danaco/secrets/e-kancelaria-app/ekancelaria-przepisy-proxy.env`), aplikacja (`PRZEPISY_PROXY_URL`, `src/lib/przepisy.ts`, `src/app/repozytorium/przepisy-proxy.ts`), engine LexArena (`zrodla.py`), monitor `ekancelaria-monitor`.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | admin | tak |
| `przepisy_proxy.py` | serwer proxy (biała lista, rezerwa pamięci, koperta JSON) | admin (repozytorium) | tak |
| `test_przepisy_proxy.py` | testy z mockiem API LEX | admin (repozytorium) | tak |
| `konfiguracja.przyklad.env` | wzór zmiennych `PROXY_*` (bez wartości sekretów) | admin (repozytorium) | tak |

## Sprzątanie
Nic nie powstaje tu w czasie pracy; dziennik w `/danaco-server/danaco-services/logs/danaco-e-kancelaria/production/proxy/ekancelaria-przepisy-proxy.log`. Pliki zmienia się wyłącznie przez repozytorium.
