---
name: ekancelaria-niezawodnosc
description: >-
  Niezawodność e-kancelaria.app (07.10.2026): pomiar i sloty kont Claude w engine, monitor stanu,
  dziennik zdarzeń Workera i niezależny monitoring z danaco-nexus. Konfiguracja, odczyt, kolejność wdrożenia.
  Dokument obiegu wewnętrznego.
product: Danaco Core CRS
version: v0.1.0
date: 07.10.2026
mark: Danaco Core CRS
---
<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->

# Niezawodność e-kancelaria.app

## 1. Limity kont Claude i bieg priorytetowy (engine)

Kod: `services/e-kancelaria/analysis/engine/konta.py` (pomiar, sloty), `server.py` (`uruchom_cli`, `uruchom_priorytet`).

**Pomiar na konto.** Każdy bieg CLI (analiza, część priorytetu, drugi przebieg, uzupełnienie, asystent) zostawia zdarzenie:
konto, wynik (`ok`, `limit`, `konto`, `przerwany`, `blad`), czas. Odstawienie konta na cooldown to osobne zdarzenie.

| Gdzie | Co |
|---|---|
| `GET 127.0.0.1:8792/stan` → `profile[].zuzycie.okna` | okna `1h`, `24h`, `7d`: `biegi`, `ok`, `czas_s`, `limity`, `odmowy_konta`, `bledy`, `przerwane`, `cooldowns` |
| `GET /stan` → `profile[]` | `cooldown_s`, `powod` (`limit` albo `konto`), `biegi` w toku, `sloty_wolne` |
| `GET /stan` → `sloty` | `sloty_na_konto`, `rezerwa_zwyklych`, `konta_dostepne`, `sloty_wolne`, `limit_priorytetu`, `limit_priorytetu_teraz`, `priorytet_w_toku`, `zwykle_w_toku`, `czeka_priorytet` |
| `journalctl -u ekancelaria-analysis-service` | `… zuzycie konto=… bieg=… tryb=… wynik=… czas_s=… sprawa=<8 znaków>`; `… ALARM limity_kont wyczerpane=N/M`, gdy większość kont głównych jest na cooldown |
| `/var/lib/ekancelaria-analysis-service/zuzycie-kont.jsonl` | zdarzenia z 7 dni (plik 0600, bez treści spraw); po restarcie wracają do liczników |

**Sloty.** Na jednym koncie liczy się naraz `ENGINE_SLOTY_KONTA` biegów (domyślnie 3). Zwykły bieg nigdy nie czeka:
bierze najmniej obciążone konto bez cooldown. Części Pakietu Sprawy (10 części i drugi przebieg) zajmują naraz
najwyżej wszystkie sloty kont dostępnych minus rezerwa dla zwykłych analiz, `ENGINE_REZERWA_ZWYKLYCH` (domyślnie
`ENGINE_ROWNOLEGLE`, nie mniej niż 1; rezerwa rośnie razem z liczbą zwykłych biegów w toku). Przy czterech kontach
i dwunastu slotach równolegle liczy się do 10 części, przy trzech kontach do 7, przy jednym koncie jedna. Pozostałe części
czekają na wolny slot (`ENGINE_CZEKANIE_SLOTU`, 900 s, potem idą mimo limitu). W `_meta.priorytet.rownolegle` wynik niesie
liczbę części liczonych naraz.

## 2. Monitor stanu (`ekancelaria-monitor`)

Plik: `tools/e-kancelaria/monitoring/monitor_ekancelaria.py` → `/usr/local/sbin/danaco-e-kancelaria-monitor.py`, timer co 15 min. Instalacja
i różnice: `tools/e-kancelaria/skrypty/instaluj-infrastrukture.sh` (podgląd), `--wykonaj` (kopia `*.przed-RRRRMMDD`, instalacja, po niej
`--test-run`). Nowe kontrole tej gałęzi:

| Klucz alarmu | Wyzwalacz |
|---|---|
| `generator-pdf` | `GET 127.0.0.1:3500/stan` bez HTTP 200 albo bez `ok` |
| `generator-pdf-sekret` | generator działa bez sekretu |
| `generator-pdf-bledy` | licznik błędów składu wzrósł od poprzedniej kontroli (restart zeruje licznik) |
| `konta-limity` | więcej niż połowa kont głównych engine na cooldown (limit użycia albo odmowa konta), z czasem do końca cooldown |
| `konta-limity-wszystkie` | wszystkie konta główne na cooldown |
| `worker-bledy` | co najmniej 5 zdarzeń `blad.http` i `blad.wyjatek` Workera w ostatniej godzinie (z dziennika zdarzeń; 404 = Worker bez dziennika, kontrola milczy) |

Usługa `ekancelaria-pdf-generator` jest też w kontroli usług i samoczynnych restartów. Ten sam alarm wraca najwyżej
co 6 godzin. Próba bez poczty: `sudo python3 /usr/local/sbin/ekancelaria-monitor.py --test-run`.

## 3. Dziennik zdarzeń Workera

Kod: `apps/e-kancelaria/worker/src/lib/dziennik.ts`, trasa `apps/e-kancelaria/worker/src/routes/dziennik.ts`, tabela D1 `dziennik_zdarzen`
(migracja `apps/e-kancelaria/worker/src/db/migracje/2026-10-07-niezawodnosc-dziennik-zdarzen.sql`), `[observability]` w `wrangler.toml`.

**Wpis** (obiekt JSON w Workers Logs na poziomie `log`, `warn` albo `error` i wiersz D1): `t`, `poziom`, `zdarzenie`, `sprawa`
(8 pierwszych znaków identyfikatora), `kod`, `czas_ms` oraz pola dodatkowe zdarzenia (D1: kolumna `szczegoly`).

| Zdarzenie | Poziom | Kiedy |
|---|---|---|
| `sprawa.zalozona` | info | zapis sprawy (`plan`, `kategoria`, `podtyp`) |
| `platnosc.oplacona` / `oczekuje` | info | zdarzenie Stripe (`plan`, `kwota_gr`, `dodatki`) |
| `platnosc.pominieta`, `nieudana`, `zwrot`, `spor` | warn | zdarzenia płatnicze wymagające uwagi |
| `platnosc.kwota_niezgodna` | error | kwota niezgodna z cennikiem |
| `zlecenie.wyslane` | info | zlecenie przyjęte przez proxy (`plan`, `proba`) |
| `zlecenie.nieudane`, `zlecenie.ponowione` | warn | błąd zlecenia, ponowienie przez monitor Workera |
| `wynik.ok` | info | wynik z engine (`czas_ms`, `model`) |
| `wynik.blad_engine` | warn / error | bieg nieudany (`kod`), error przy trzecim |
| `wynik.pominiety` | warn | spóźniony wynik do zakończonej sprawy |
| `wynik.niepowodzenie` | error | sprawa zakończona błędem, zwrot dla klienta |
| `poczta.wyslana` / `poczta.nieudana` | info / error | wysyłka do klienta (`kod` = rodzaj wiadomości) |
| `blad.http` | error | odpowiedź 5xx (`kod`, `sciezka` bez identyfikatorów, `metoda`) |
| `blad.wyjatek` | error | wyjątek poza obsługą trasy (klient dostaje JSON 500 z CORS) |
| `blad.<źródło>` | error | wyjątki w trasach, cronie i poczcie (np. `blad.sprawa_zaloz`, `blad.cron_retencja`) |
| `cron.*` | info | przebiegi zegarów (aktualizacja bazy, retencja, przypomnienia o porzuconych zgłoszeniach) |

**Dane osobowe.** Do wpisu nie trafiają adresy e-mail, tokeny, odpowiedzi klienta, treści wyników ani adresy IP: pola
przechodzą przez filtr (`czystePola`: tylko wartości proste, zakazane klucze odrzucane), teksty przez
`bezDanychOsobowych` (adresy, klucze, numery, IP, UUID skracany do 8 znaków). Testy `apps/e-kancelaria/worker/test/dziennik.test.ts`
sprawdzają to na pełnym przepływie sprawy.

**Retencja.** Cotygodniowy zegar (poniedziałek 03:00 UTC) usuwa wpisy `info` starsze niż 30 dni, ostrzeżenia i błędy
starsze niż 180 dni. Do D1 trafia najwyżej 120 wpisów na minutę na instancję; nadwyżka jest tylko w Workers Logs.
Brak tabeli albo awaria D1 nie przerywa żądania (wpis zostaje w Workers Logs, w logu pojawia się `dziennik.zapis_nieudany`).

**Odczyt.** `GET https://api.e-kancelaria.app/internal/dziennik` z nagłówkiem `X-Worker-Secret`; parametry `poziom`,
`zdarzenie` (przedrostek, np. `platnosc.`), `sprawa` (8 znaków), `od` (ms), `limit` (do 200), `podsumowanie=1`
(liczby wg zdarzenia, poziomu i kodu). Workers Logs: panel Cloudflare → Workers → `lexai-worker` → Logs.

## 4. Monitoring zewnętrzny z danaco-nexus

Katalog `tools/e-kancelaria/external-monitor/`: skrypt, jednostka i timer (co 5 minut), wzór konfiguracji i
`INSTALACJA.md` z krokami (klucz tunelu SSH zawężony do dwóch portów, poczta nexusa, próby, cofnięcie). Sprawdza stronę,
`/api/health`, Workera oraz przez tunel SSH generator PDF i engine; alarm mailem po dwóch kolejnych porażkach,
przypomnienie co 6 godzin, jedna wiadomość o odnowieniu. Pliki nie leżą w `deploy/<program>/systemd/` ani `tools/e-kancelaria/systemd/`, więc
`instaluj-infrastrukture.sh` ich nie zainstaluje na danaco-kvm-gra2.

## 5. Kolejność wdrożenia

1. **Monitor** (danaco-server): `tools/e-kancelaria/skrypty/instaluj-infrastrukture.sh` → przegląd różnic → `--wykonaj`. Nowe kontrole działają
   od razu; kontrola Workera milczy do kroku 3.
2. **Migracja D1** (danaco-nexus, przed Workerem):
   `wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-07-niezawodnosc-dziennik-zdarzen.sql`.
   Migracja jest addytywna; Worker sprzed zmiany działa po niej bez zmian.
3. **Worker**: `tools/e-kancelaria/skrypty/release-worker.sh --test-run`, potem `--wykonaj` (z zatwierdzonego commita; `[observability]` włącza
   Workers Logs). Po wdrożeniu: `GET /internal/dziennik?limit=5` zwraca wpisy, a `blad.http` pojawia się przy każdym 5xx.
4. **Engine** (danaco-server): `danaco-managed-deploy --project … --program analysis --stage staging`, po zatwierdzeniu `--stage production --release <wydanie>` (restart wyłącznie przy `w_toku 0` i
   `w_kolejce 0`). Po restarcie `GET /stan` ma pola `sloty` i `profile[].zuzycie`; plik `zuzycie-kont.jsonl` powstaje przy
   pierwszym biegu.
5. **Monitoring zewnętrzny** (danaco-nexus i jeden wiersz w `authorized_keys` na danaco-kvm-gra2): `external-monitor/INSTALACJA.md`.

Witryna (`apps/e-kancelaria/aplikacja/`) nie zmienia się: nie jest potrzebne nowe wydanie witryny.

## 6. Sprawdzenie po wdrożeniu

| Co | Jak |
|---|---|
| monitor | `sudo python3 /usr/local/sbin/ekancelaria-monitor.py --test-run` → `uwag=0` |
| sloty i pomiar | `curl -s 127.0.0.1:8792/stan` → `sloty.limit_priorytetu`, `profile[].zuzycie.okna["1h"]` rośnie po analizach |
| dziennik Workera | `GET /internal/dziennik?podsumowanie=1&od=<ms sprzed godziny>` → wiersze `sprawa.zalozona`, `platnosc.oplacona`, `wynik.ok` |
| monitoring zewnętrzny | `journalctl -u ekancelaria-external-monitor -n 20` na danaco-nexus: sześć kontroli „ok” |

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — Dariusz Naharnowicz*
