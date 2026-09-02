---
name: ekancelaria-przekazanie-20260902
description: >-
  Przekazanie stanu prac nad e-kancelaria.app do nowej sesji. Opisuje co zostalo
  zrobione, co dziala, co pozostaje do wykonania oraz gdzie odczytac sekrety i wyniki.
  Punkt wejscia dla sesji prowadzonej na innym koncie. Dokument obiegu wewnetrznego.
product: Danaco Core CRS
version: v0.1.0
date: 02.09.2026
mark: Danaco Core CRS
---

# Przekazanie — e-kancelaria.app

Stan na 02.09.2026, godzina 01:35 UTC. Dwie sesje: audyt i naprawy z serwerow Danaco (01.09–02.09 00:30), nastepnie domkniecie strony Cloudflare tokenem dostepowym (02.09 01:00–01:35).

## 1. Czym jest ten produkt i gdzie stoi

`e-kancelaria.app` to platforma konsumencka B2C dla klientow polskich: klient opisuje sprawe, placi przez Stripe, dostaje analize prawna i pismo procesowe.

| Warstwa | Miejsce |
|---|---|
| Front (Next.js 16.2.3 standalone) | `danaco-web` 137.74.41.149, usluga `e-kancelaria.service`, port 3000 za nginx |
| Katalog aplikacji | `/srv/e-kancelaria/current` → `releases/live`, poprzednie wydanie w `releases/prev` |
| Sekrety produkcyjne | `/srv/e-kancelaria/.env.production` (600, klucze Stripe **live**) |
| Zaplecze API, baza, pliki | Cloudflare: Worker `lexai-worker` pod `api.e-kancelaria.app`, D1 `lexai-db`, R2 `lexai-files`, Vectorize |
| DNS strefy | Cloudflare (`dave`/`melany.ns.cloudflare.com`), strefa `77919870cd6654776f6c5e1ede5a39f3`, plan **Free** |
| Konto Cloudflare | `c3deb1c3e1edbbc79a9dc39dc470e5e3` |
| Silnik analizy Code CLI | `danaco-system` 10.66.0.1:8792, usluga `ekancelaria-silnik.service` |
| Most do silnika | `danaco-web` 127.0.0.1:3100, usluga `ekancelaria-most.service`, wystawiony jako `/silnik/` |

Dostep do serwerow: `danaco-data` to maszyna, na ktorej pracuje sesja (pelne sudo); `ssh ubuntu@10.66.0.3` to `danaco-web`; `ssh ubuntu@10.66.0.1` to `danaco-system`. Klucz domyslny, `BatchMode` dziala.

**Operator nie ma dostepu do serwerow** — pracuje wylacznie w panelach. Wszystko po stronie maszyn wykonuje sesja.

**Dostep do Cloudflare:** `/srv/danaco/.sekrety/cloudflare-api.conf` (600). Zawiera token roboczy `danaco-ekancelaria-domkniecie` (id `fd622a53…`, **wygasa 04.09.2026 00:00 UTC**) oraz token nadrzedny Operatora `API key` (id `ab4a4941…`, wylacznie uprawnienie API Tokens — sluzy do utworzenia kolejnego tokenu roboczego, gdy ten wygasnie). Pomocnik: `cf.sh <METODA> <SCIEZKA> [dane | @plik]`.

**Zrodla aplikacji nie sa wersjonowane na serwerach.** Na `danaco-web` lezy wylacznie build. Kopia zrodel `danaco-data:/srv/danaco/wzorzec-ekancelaria` pochodzi z 15.07.2026, jest **starsza niz produkcja** (build 29.07) i ma inny zakres tras — nie budowac z niej produkcji. Aktualne zrodla sa na komputerze Operatora. Wdrozonego kodu Workera **nie da sie pobrac tokenem API** (kod 10405 — endpoint wymaga klucza globalnego).

## 2. Co jest zrobione i dziala

Protokol z pomiarami: `dokumentacja/naprawy-2026-09-02.md`.

Serwery Danaco (01.09–02.09):

- `/apple-icon` juz nie zwraca 502 — statyczny PNG serwowany przez nginx.
- HTTP/2, tla stron w WebP (111 kB zamiast 315 kB), `/sitemap.xml` przekierowany na indeks, HSTS z jednego zrodla, `server_tokens off`, pelna lista `gzip_types`.
- Dziennik per witryna, fail2ban z filtrem skanowania, limity `limit_req` na `/api/` i `/silnik/`.
- Kopia zapasowa codziennie 03:10 na `danaco-data:/srv/danaco/kopie-ekancelaria` (retencja 5, kontrola spojnosci).
- Straznik stanu co 30 minut: `danaco-ekancelaria-alarm.timer` na `danaco-data`, poczta przy problemie.
- Repozytorium konfiguracji: `danaco-data:/srv/danaco/repozytoria/ekancelaria-konfiguracja` z `ODTWORZENIE.md`.
- Sciezka Claude Code CLI uruchomiona i przetestowana przez pelny lancuch. Kontrola: `./sprawdz.sh` — 12 pozycji, wszystkie przechodza.

Cloudflare (02.09 01:00–01:35):

- **Most Stripe naprawiony** — szczegoly w § 3.1.
- Rekordy AAAA dla `e-kancelaria.app` i `www` (IPv6 sprawdzone: adres na interfejsie, nginx na `[::]:443`, odpowiedz 200).
- Cztery rekordy CAA; DMARC podniesiony z `p=none` na `p=quarantine`.
- Tabela `analizy_cli` z dwoma indeksami zalozona w D1.
- Sekret `SILNIK_SEKRET` ustawiony w Workerze.
- Dwie sprawy kontrolne usuniete z bazy, kopia w `dokumentacja/usuniete-sprawy-kontrolne-20260902.json`.

Kontrola calosci:

```bash
/srv/danaco/pakiet-ekancelaria-cli/sprawdz.sh          # 12/12
/srv/danaco/pakiet-ekancelaria-cli/sprawdz-most-stripe.sh   # 200
```

## 3. Cloudflare — stan pozycji

### 3.1. Sekret mostu Stripe — ZAMKNIETE

Przyczyna okazala sie inna niz zakladano. W Workerze **byl** sekret `WORKER_SECRET`, ale obok niego istnial drugi wpis o nazwie:

```
WORKER_SECRETc0b7119f8cbc91f50b5ce1c94f890c382b376ebf84a9ede6ad0d128d34c020da
```

Ktos wpisal nazwe i wartosc razem — 64 znaki szesnastkowe wladowaly sie do **nazwy** sekretu, a wlasciwy `WORKER_SECRET` zostal ze stara wartoscia. Stad 401 przy kazdym podpisie.

Wykonane: `WORKER_SECRET` ustawiony na wartosc z `danaco-web:/srv/e-kancelaria/.env.production`, zniekształcony wpis usuniety. Kod Workera odwoluje sie wylacznie do `env.WORKER_SECRET` (sprawdzone w zrodlach), wiec usuniecie jest bezpieczne. Kontrola zwraca **200**.

Pozostaje po stronie Operatora, w panelu Stripe: sprawdzic adres zwrotny zdarzen (`https://e-kancelaria.app/api/stripe/webhook`) oraz liste zdarzen nieudanych.

### 3.2. Rekordy DNS — WYKONANE; limity zadan — ZABLOKOWANE PLANEM

Dodane: `AAAA e-kancelaria.app` i `AAAA www` → `2001:41d0:305:2100::1:3f9f` (bez proxy, para do rekordow A); CAA dla `letsencrypt.org`, `pki.goog`, `ssl.com`, `digicert.com`; DMARC → `v=DMARC1; p=quarantine; rua=…; pct=100; adkim=s; aspf=s`.

**Odejscie od wartosci z dokumentu:** plan zakladal CAA wylacznie dla `letsencrypt.org`. Taki zapis zablokowalby odnowienie certyfikatu brzegowego Cloudflare dla `api.e-kancelaria.app` (host jest za proxy, Universal SSL wystawiaja Google Trust Services i inni). Dodano wiec komplet wystawcow zgodny z Cloudflare. Sama Cloudflare dokłada jeszcze do odpowiedzi DNS wpisy `comodoca.com` i warianty `issuewild`.

**Reguly limitu zadan nie daly sie zalozyc.** Strefa jest na planie **Free**, ktory dopuszcza dokladnie **jedna** regule limitu, a ta jest juz zajeta przez `Leaked credential check` (blokada, 5 zadan na 10 s). Blad API: `exceeded the maximum number of rules in the phase http_ratelimit: 2 out of 1`. Decyzja Operatora — warianty w § 5.

### 3.3. Praca rownolegla silnika CLI — CZESCIOWO

Wykonane: tabela `analizy_cli` (+ indeksy `analizy_cli_case`, `analizy_cli_czas`), sekret `SILNIK_SEKRET` = `MOST_SEKRET` z `danaco-web:/srv/e-kancelaria/most/konfiguracja.env`.

Nie wykonane celowo: zmienne jawne `SILNIK_TRYB="cien"` i `SILNIK_URL`. Ustawione dzis przez API **zniknelyby przy najblizszym `wrangler deploy`**, bo wdrozenie nadpisuje powiazania trescia `wrangler.toml`. Ich miejsce jest w sekcji `[vars]` pliku `wrangler.toml` w zrodlach — razem z wdrozeniem kodu z `worker/silnik-cli.ts`. Sekrety wdrozenia przezywaja, wiec `SILNIK_SEKRET` juz czeka.

## 4. Ustalenie handlowe — wymaga uwagi Operatora

Przy przegladzie bazy D1 wyszlo cos, czego wczesniejszy audyt nie pokazal.

**Zadna platnosc produkcyjna nigdy nie doszla do skutku.** Wszystkie piec spraw ze stanem `completed` pochodzi z 10.04.2026, z wlasnych adresow Operatora, a ich identyfikatory sesji zaczynaja sie od `cs_test_` — to tryb testowy Stripe.

**Cztery prawdziwe zgloszenia stoja bez odpowiedzi**, wszystkie z pustym `stripe_session_id`, czyli platnosc nigdy nie zostala zarejestrowana:

| Data | Pakiet | Adres | Sprawa |
|---|---|---|---|
| 08.05.2026 19:29 | standard | dnaharnowicz@naharnowicz.com.pl | `13ba79ca-85d7-4bb8-afef-8e11348fb59f` |
| 07.07.2026 18:55 | **pro** | **t.markowski23@gmail.com** | `a23e6f77-3322-414e-89eb-91006f2b58ea` |
| 16.07.2026 05:05 | **pro** | **martajarzab92@gmail.com** | `fe5f03e3-924c-4af0-8e7b-749236a726b3` |
| 27.07.2026 19:28 | basic | dnaharnowicz@danaco-group.pl | `5f6758ef-ddad-435d-ae0e-a7b095df9583` |

Dwa srodkowe wiersze to osoby z zewnatrz. Wypelnily formularz, wybraly platny pakiet i nie dostaly nic. W polaczeniu z zerowa liczba prob zaplaty w dziennikach nginx i brakiem dzialajacej analityki oznacza to, ze **sciezka platnosci nie domyka sie od strony klienta** — usterka jest przed Stripe, nie za nim.

Sesja **nie podejmowala** zadnych dzialan wobec tych spraw: nie wznawiala analiz i nie wysylala poczty. To decyzja Operatora, bo dotyczy kontaktu z klientami.

## 5. Decyzje czekajace na Operatora

1. **Sciezka platnosci** — ustalic, dlaczego klient nie dochodzi do Stripe (panel Stripe: klucze live, adresy zwrotne, tryb konta). Bez tego naprawiony most nie ma czego przenosic.
2. **Cztery zawieszone zgloszenia** — czy wznowic analizy i odezwac sie do dwoch klientow zewnetrznych, czy zostawic.
3. **Limity zadan** — warianty: (a) podniesc plan strefy z Free, (b) oddac jedyne wolne miejsce regule API kosztem `Leaked credential check`, (c) zrobic limitowanie w kodzie Workera (dzis licznik siedzi w pamieci jednej instancji i nie dziala — 40 rownoleglych zadan przeszlo bez jednej odpowiedzi 429), (d) zostawic.
4. **Token Cloudflare** — token roboczy wygasa **04.09.2026 00:00 UTC**. Po zakonczeniu prac uniewaznic go w panelu; token nadrzedny `API key` zostawic albo tez uniewaznic.

## 6. Zaplanowany bieg kontrolny

Na 02.09.2026 o 02:20 UTC zaplanowany jest jednorazowy bieg pelnej analizy na koncie **support@danaco-core.pl** (reset limitu sesyjnego o 02:10 UTC). Jednostka: `ekancelaria-kontrola-core.timer` na `danaco-data`. Wynik:

```bash
cat /srv/danaco/ekancelaria-cli/kontrola-konta-core.txt
```

Oczekiwany zapis: `OK konto=.claude model=claude-sonnet-5 ustalen=… czas_ms=…`. Zapis `NIEUDANE: limit_konta` oznacza, ze konto nadal jest na limicie. Jednostka jest przejsciowa (`systemd-run`) i **nie przetrwa restartu serwera**; powtorka recznie: `/srv/danaco/monitoring-ekancelaria/kontrola-konta-core.sh`.

## 7. Slad po pracach — usuniety

Obie sprawy kontrolne skasowane z D1 02.09 o 01:30 UTC, kopia wierszy w `dokumentacja/usuniete-sprawy-kontrolne-20260902.json`. Trzy nieoplacone sesje Stripe z kontroli sciezki platnosci wygasaja samoczynnie.

## 8. Pulapki, o ktorych trzeba pamietac

1. **Zasoby poza aplikacja.** `apple-icon.png` oraz tla stron sa serwowane przez nginx z `/var/www/e-kancelaria-statyczne`, z pominieciem Next.js. Po kazdym wdrozeniu nowej wersji witryny sprawdzic, czy oryginaly w `public/` sie nie zmienily.
2. **HTTP/2 objelo caly serwer.** Wlaczenie `http2 on` w vhoscie e-kancelarii dziala na calym gniezdzie 443 `danaco-web`, wiec korzystaja z niego rowniez pozostale witryny tej maszyny. Sprawdzone, wszystkie odpowiadaja poprawnie.
3. **Konto abonamentowe ma limity sesyjne.** Silnik CLI oddaje wtedy `{"ok": false, "kod": "limit_konta"}` z kodem 429 i to jest sygnal, na ktory Worker ma zejsc na sciezke API. Silnik CLI nigdy nie moze byc jedyna droga.
4. **Pelne pismo procesowe powstaje dlugo.** Zmierzone 591 sekund na pakiecie `pro`. Limity czasu: 900 s w silniku, 960 s w moscie, 980 s w nginx, 900 s w kliencie Workera.
5. **Sekretow nie wypisywac na ekran.** Sekret mostu zostal raz wypisany przez skrypt wdrozeniowy i z tego powodu wymieniony; `wdroz.sh` zapisuje go teraz do pliku o uprawnieniach 600. Sekrety do API Cloudflare przekazywac przez `@plik`, nigdy jako argument.
6. **Wdrozenie nadpisuje zmienne jawne.** `wrangler deploy` zastepuje powiazania trescia `wrangler.toml`; sekrety przezywaja, zmienne `[vars]` nie. Zmiany zmiennych robic w zrodlach, nie przez API.
7. **Nazwa sekretu to nie miejsce na wartosc.** Zob. § 3.1 — jeden bledny wpis w `wrangler secret put` kosztowal miesiace niedzialajacej sciezki platnosci. Po kazdej zmianie sekretu sprawdzac liste nazw.
8. **Tryb pracy.** Zmiany wylacznie na wyrazne polecenie Operatora. Diagnozy i odpowiedzi bez ograniczen.

## 9. Punkty wejscia

| Co | Gdzie |
|---|---|
| Ten dokument | `/srv/danaco/pakiet-ekancelaria-cli/PRZEKAZANIE.md` (skrot: `/srv/danaco/PRZEKAZANIE-ekancelaria.md`) |
| Pomocnik API Cloudflare | `/srv/danaco/pakiet-ekancelaria-cli/cf.sh` |
| Audyt witryny | `dokumentacja/audyt-ekancelaria-2026-09-01.md` |
| Protokol napraw | `dokumentacja/naprawy-2026-09-02.md` |
| Zadania dla Operatora | `dokumentacja/do-wykonania-przez-operatora.md` |
| Architektura silnika | `ARCHITEKTURA.md` |
| Instrukcja pakietu | `README.md` |
| Odtworzenie po awarii | `/srv/danaco/repozytoria/ekancelaria-konfiguracja/ODTWORZENIE.md` |
| Kopia sprzed zmian | `danaco-web:/root/kopie/naprawa-ekancelaria-20260901` |
| Wyniki biegow silnika | `danaco-system:/srv/danaco/ekancelaria-cli/wyniki` |

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE), Dariusz Naharnowicz*
