---
name: ekancelaria-retention-danych
description: >-
  Retencja danych e-kancelaria.app zgodnie z Polityką prywatności § 9 ust. 2: okresy, mechanizmy
  (cron Workera, timer na serwerze), tryb próbny, uruchamianie i wdrożenie. Dokument obiegu wewnętrznego.
product: Danaco Core CRS
version: v0.1.0
date: 08.10.2026
mark: Danaco Core CRS
---
<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->

# Retencja danych

## 1. Okresy i miejsca

Okresy są identyczne w kodzie (`apps/e-kancelaria/worker/src/lib/retencja.ts`, `tools/e-kancelaria/retencja/retencja_ekancelaria.py`)
i w Polityce prywatności (`apps/e-kancelaria/aplikacja/src/data/legal/md/prywatnosc.md`, § 9 ust. 2). Zmiana okresu wymaga zmiany
w obu miejscach oraz nowej daty „Obowiązuje od” (`wersje.ts`, `content.ts` generuje `scripts/gen_legal_content.py`).

| Dane | Miejsce | Okres | Skutek |
|---|---|---|---|
| Treść sprawy: odpowiedzi, wynik, pliki | D1 `cases`, R2 `lexai-files` | 30 dni od ostatniej zmiany sprawy zakończonej, błędnej albo nieopłaconej; 90 dni dla sprawy w toku | `answers='{}'`, `result=NULL`, `file_keys='[]'`, `access_token=NULL`, adres → pseudonim `usuniete-<8 znaków id>@e-kancelaria.invalid`, obiekty R2 usunięte; wiersz zostaje jako dokumentacja rozliczeniowa |
| Dokumentacja rozliczeniowa (id, pakiet, płatność, daty, zgody) | D1 `cases` | 6 lat od utworzenia | wiersz usunięty razem z `analizy_cli` i `konsultacje` sprawy |
| Wynik biegu engine | D1 `analizy_cli.wynik` | 30 dni | `wynik=NULL` |
| Metadane biegu engine | D1 `analizy_cli` | 365 dni | wiersz usunięty |
| Zdarzenia statystyczne i pomiar czasu | D1 `funnel_events` | 365 dni | wiersz usunięty |
| Wpisy ograniczające nadużycia | D1 `demo_uzycia` | 30 dni | wiersz usunięty |
| Zdarzenia płatności (idempotencja) | D1 `stripe_zdarzenia` | 90 dni | wiersz usunięty |
| Dane umówienia konsultacji | D1 `konsultacje` | 30 dni od końca dostępu lub ostatniej zmiany | adres, terminy klienta, kontakt i uwagi usunięte |
| Konta z niepotwierdzonym adresem, bez spraw | D1 `users` | 30 dni | wiersz usunięty |
| Odsyłacze logowania, dziennik poczty, porzucone koszyki | D1 | 30, 90 i 30 dni | wiersze usunięte |
| Wyniki, przebiegi | `/var/lib/ekancelaria-analysis-service/{wyniki,przebiegi}` | 30 dni | plik usunięty |
| Katalogi spraw CRS | `/var/lib/ekancelaria-analysis-service/crs/sprawy/*` | 30 dni od ostatniej zmiany w katalogu | katalog usunięty |
| Akta przekazane engine (załączniki klienta) | `/var/lib/ekancelaria-analysis-service/crs/akta/*` | usuwane po biegu; katalog pozostały po przerwanym procesie — 30 dni od ostatniej zmiany | katalog usunięty |
| Dane biegów staging | `/var/lib/ekancelaria-analysis-service/staging/{wyniki,przebiegi,crs/sprawy,crs/akta}` | jak odpowiednie dane produkcji | jak wyżej |
| Transkrypty sesji CLI | `/var/lib/ekancelaria-analysis-service/<konto>/projects` | 30 dni | pliki usunięte; token i ustawienia konta zostają |
| PDF pism i raportów | `/var/lib/ekancelaria/dokumenty-pdf` | 30 dni | plik usunięty |
| Rotowane dzienniki dostępu Caddy | `/danaco-server/danaco-services/logs/danaco-e-kancelaria/production/caddy` | 90 dni | plik `e-kancelaria.access-*` usunięty (aktywnego dziennika nie ruszamy) |

Po usunięciu treści strona wyniku pokazuje komunikat o usunięciu zamiast czekać na analizę (`GET /cases/<id>`
zwraca `status: error`), a trasy dokupień (`/dokupienie`) odpowiadają 410 `wygasla`.

## 2. Worker (D1, R2)

- Cron dobowy `30 2 * * *` (wrangler.toml) uruchamia `uruchomRetencje()`; raport trafia do dziennika Workera
  i do tabeli `meta` (klucz `retencja_ostatni_bieg`). Zmienna `RETENCJA_TRYB`: `wykonaj` (domyślnie) usuwa,
  `proba` tylko liczy.
- Przebieg przetwarza najwyżej 50 spraw; resztę zabiera kolejna doba.
- Tryb próbny na żądanie (bez zmian w danych): `GET /internal/retencja` z nagłówkiem `X-Worker-Secret`.
  Odpowiedź: liczba kandydatów w każdym kroku i do 20 przykładów (skrót id, status, wiek, liczba plików; bez adresów).
  Usunięcie ręczne: `POST /internal/retencja?tryb=wykonaj`.
- Migracji D1 nie ma: retencja używa istniejących tabel i kolumn.

## 3. Serwer (pliki)

Jedna implementacja: `tools/e-kancelaria/retencja/retencja_ekancelaria.py`, instalowana przez
`tools/e-kancelaria/skrypty/instaluj-infrastrukture.sh --wykonaj` jako `/usr/local/sbin/danaco-e-kancelaria-retention.py` (root:root 0755),
jednostka `danaco-e-kancelaria-retention.service` (root z ograniczonymi uprawnieniami, zapis tylko w trzech katalogach celu)
i timer `danaco-e-kancelaria-retention.timer` (03:40 UTC, losowe opóźnienie do 10 min). Od 07.10.2026 do wdrożenia tej wersji
na serwerze działała wersja z gałęzi dodatek-infra pod tą samą nazwą (tylko wyniki, przebiegi i sprawy CRS, 30 dni).

```bash
sudo python3 /usr/local/sbin/danaco-e-kancelaria-retention.py --szczegoly      # próba: co zostałoby usunięte
sudo python3 /usr/local/sbin/danaco-e-kancelaria-retention.py --wykonaj        # usunięcie
sudo python3 /usr/local/sbin/danaco-e-kancelaria-retention.py --dni 7          # próba z innym okresem treści (minimum 7 dni)
systemctl list-timers danaco-e-kancelaria-retention.timer; journalctl -u danaco-e-kancelaria-retention -n 30
```

Bezpieczniki: okres treści i dzienników co najmniej 7 dni; skrypt nie podąża za dowiązaniami symbolicznymi, pomija
katalog celu leżący za dowiązaniem i każdy wpis, który po rozwinięciu ścieżki wychodzi poza katalog celu; nie rusza
wpisów młodszych niż okres ani plików spoza celów, a bez `--wykonaj` niczego nie kasuje. Usuwa naprawdę
(`os.remove`, `shutil.rmtree`), nie do kosza `/danaco-server/danaco-trash`.

## 4. Kolejność wdrożenia

1. Wydanie witryny (`release-website.sh`): pasek zgody, pomiar, polityki z datą 08.10.2026, komunikat po usunięciu.
2. Worker (`release-worker.sh`): nowy cron i trasa. Przed pierwszym usunięciem wykonać `GET /internal/retencja`
   i obejrzeć liczby; ewentualnie ustawić `RETENCJA_TRYB = "proba"` na pierwszą dobę.
3. Serwer: `tools/e-kancelaria/skrypty/instaluj-infrastrukture.sh --wykonaj` (jednostka i timer), potem próba skryptu bez `--wykonaj`.

## 5. Wycofanie

Wyłączenie timera: `sudo systemctl disable --now danaco-e-kancelaria-retention.timer`. Wyłączenie crona Workera:
`RETENCJA_TRYB = "proba"` i wdrożenie. Usunięte dane nie wracają (kopii zapasowych nie ma).

## 6. Testy

`apps/e-kancelaria/worker/test/retencja.test.ts` (D1 na sqlite, mock R2), `tools/e-kancelaria/retencja/test_retencja.py`
(unittest na katalogu tymczasowym); oba wchodzą do kontroli wydania witryny (`deploy/website/steps/build`).

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — Dariusz Naharnowicz*
