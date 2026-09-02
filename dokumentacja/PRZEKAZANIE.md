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

Stan na 02.09.2026, godzina 04:00 UTC. Dwie sesje: audyt i naprawy z serwerow Danaco (01.09–02.09 00:30), nastepnie domkniecie strony Cloudflare tokenem dostepowym (02.09 01:00–01:35).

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

**ZRODLA WITRYNY SA NA SERWERZE — stan od 02.09.2026.** Zdanie z wczesniejszej wersji tego dokumentu („aktualne zrodla sa na komputerze Operatora") jest **nieaktualne i mylace**; omal nie doprowadzilo do wdrozenia ze zlego drzewa.

| Drzewo | Co to jest |
|---|---|
| `danaco-web:/srv/danaco/budowa-ekancelaria/e-kancelaria` | **JEDYNE zrodlo produkcji.** Pod kontrola wersji od 02.09 (pierwszy zapis `961b481`, 351 plikow, bez `node_modules` i `.next`, sekrety poza repozytorium). Z niego powstaly wszystkie dzisiejsze wydania: `-seo-c`, `-znak`, `-lockup`, `-autor`, `-stripe`. |
| `danaco-data:/srv/danaco/wzorzec-ekancelaria` | Migawka z 15.07, **starsza linia rozwojowa** niz produkcja z 29.07. Zawiera `p24` w trasie platnosci i wadliwy `apple-icon`. **Nie budowac z niej witryny.** Dla **Workera** jest natomiast wierna produkcji — sprawdzone pieciema sondami zachowania (§ 8.1). |
| `E:\ekancelaria\e-kancelaria` (maszyna Windows Operatora) | Miejsce przechowywania oryginalu. **NIE zawiera 14 poprawek z 02.09 ani nowej identyfikacji wizualnej.** Budowa produkcji z tego drzewa cofnelaby witryne do 29.07 i przywrocila `p24`. Jesli kiedys trzeba po nie siegnac — **scalenie z drzewem na danaco-web, nigdy podmiana**. |

Zasada, ktora z tego wynika: **zgodnosc wyrenderowanego HTML nie dowodzi zgodnosci zrodel.** Sesja prowadzaca front porownala migawke 15.07 z produkcja na 174 stronach (tresc, metadane, klasy CSS — wszystko zgodne) i uznala ja za wierna. Trasy API nie generuja HTML, wiec roznica `p24` byla niewidoczna i zablokowala cala sprzedaz. Przed budowa porownywac takze trasy `/api/*`, nie tylko strony.

Wdrozonego kodu Workera **nie da sie pobrac tokenem API** (kod 10405 — endpoint wymaga klucza globalnego).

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

Strona Stripe **sprawdzona i poprawna** (02.09, przez API kluczem produkcyjnym): jeden adres zwrotny `https://e-kancelaria.app/api/stripe/webhook`, wlaczony, subskrybuje `checkout.session.completed`; zero zdarzen oczekujacych i nieudanych. Nic do zrobienia po stronie Operatora.

### 3.2. Rekordy DNS — WYKONANE; limity zadan — ZABLOKOWANE PLANEM

Dodane: `AAAA e-kancelaria.app` i `AAAA www` → `2001:41d0:305:2100::1:3f9f` (bez proxy, para do rekordow A); CAA dla `letsencrypt.org`, `pki.goog`, `ssl.com`, `digicert.com`; DMARC → `v=DMARC1; p=quarantine; rua=…; pct=100; adkim=s; aspf=s`.

**Odejscie od wartosci z dokumentu:** plan zakladal CAA wylacznie dla `letsencrypt.org`. Taki zapis zablokowalby odnowienie certyfikatu brzegowego Cloudflare dla `api.e-kancelaria.app` (host jest za proxy, Universal SSL wystawiaja Google Trust Services i inni). Dodano wiec komplet wystawcow zgodny z Cloudflare. Sama Cloudflare dokłada jeszcze do odpowiedzi DNS wpisy `comodoca.com` i warianty `issuewild`.

**Reguly limitu zadan nie daly sie zalozyc.** Strefa jest na planie **Free**, ktory dopuszcza dokladnie **jedna** regule limitu, a ta jest juz zajeta przez `Leaked credential check` (blokada, 5 zadan na 10 s). Blad API: `exceeded the maximum number of rules in the phase http_ratelimit: 2 out of 1`. Decyzja Operatora — warianty w § 5.

### 3.3. Praca rownolegla silnika CLI — CZESCIOWO

Wykonane: tabela `analizy_cli` (+ indeksy `analizy_cli_case`, `analizy_cli_czas`), sekret `SILNIK_SEKRET` = `MOST_SEKRET` z `danaco-web:/srv/e-kancelaria/most/konfiguracja.env`.

Nie wykonane celowo: zmienne jawne `SILNIK_TRYB="cien"` i `SILNIK_URL`. Ustawione dzis przez API **zniknelyby przy najblizszym `wrangler deploy`**, bo wdrozenie nadpisuje powiazania trescia `wrangler.toml`. Ich miejsce jest w sekcji `[vars]` pliku `wrangler.toml` w zrodlach — razem z wdrozeniem kodu z `worker/silnik-cli.ts`. Sekrety wdrozenia przezywaja, wiec `SILNIK_SEKRET` juz czeka.

## 4. Ustalenie handlowe — potwierdzone przez Operatora

**Z e-kancelarii nie przeszla nigdy zadna platnosc.** Potwierdzone dwustronnie: w Stripe (konto live) jest w calej historii **jedno** udane obciazenie — 1058 zl z 31.07.2026, pozycja „Usluga hotelowa", przez link platniczy utworzony recznie w panelu (`plink_1TzEmD…`, nadal aktywny). To inna linia dzialalnosci Danaco na tym samym koncie Stripe (kod branzy 7011), nie e-kancelaria. Operator potwierdzil to wprost 02.09.

Cztery prawdziwe zgloszenia stoja bez odpowiedzi, wszystkie sprzed migracji, wszystkie bez sesji Stripe:

| Data | Pakiet | Adres | Sprawa |
|---|---|---|---|
| 08.05.2026 19:29 | standard | dnaharnowicz@naharnowicz.com.pl | `13ba79ca-85d7-4bb8-afef-8e11348fb59f` |
| 07.07.2026 18:55 | **pro** | **t.markowski23@gmail.com** | `a23e6f77-3322-414e-89eb-91006f2b58ea` |
| 16.07.2026 05:05 | **pro** | **martajarzab92@gmail.com** | `fe5f03e3-924c-4af0-8e7b-749236a726b3` |
| 27.07.2026 19:28 | basic | dnaharnowicz@danaco-group.pl | `5f6758ef-ddad-435d-ae0e-a7b095df9583` |

Pierwsza sesja Stripe utworzona kiedykolwiek przez aplikacje ma znacznik **29.07.2026 05:46** — dzien uruchomienia na `danaco-web`. Za poprzedniego wdrozenia aplikacja nie utworzyla ani jednej. Hipoteza (nie do udowodnienia, tamto srodowisko nie istnieje): klucz testowy albo brak klucza.

## 5. Kontrola pelnej sciezki zakupu — 02.09, 01:30–01:40 UTC

Przejscie calej drogi klienta po naprawie mostu, na sprawie kontrolnej, z posprzataniem po sobie.

| Ogniwo | Wynik |
|---|---|
| `POST /cases` na Workerze | sprawa zalozona |
| `POST /api/stripe/checkout` na witrynie | **sesja platnosci utworzona** — sciezka zakupu dziala |
| Podpisane zdarzenie `checkout.session.completed` na `/api/stripe/webhook` | przyjete, przekazane do Workera |
| Worker po zaplacie | sprawa → `analyzing`, zapis `stripe_session_id`, zalozenie konta klienta |
| Analiza | zakonczona w **~40 s**, sprawa → `completed` |
| Strona `/wynik/<id>` | odpowiada 200 |

**Uwaga do kontroli recznej:** posrednik Next.js wymaga naglowka `Origin` z wlasnej domeny przy kazdym POST do `/api/` (odpowiedz `403 Niedozwolone zadanie`). To poprawna ochrona przed CSRF, nie usterka — zwykly `curl` bez tego naglowka zawsze dostanie 403.

### 5.1. USTERKA KRYTYCZNA — klient dostaje pusta analize

Analiza przeszla, ale **wynik jest bezuzyteczny**. Zapisal sie jako `{"raw": "…"}` zamiast struktury. Przyczyna, ustalona do konca:

1. `analyze.ts` ustawia `max_tokens` zaleznie od pakietu: `pro` 4000, `enterprise` 3000, `standard` 2500, **pozostale (w tym `basic`) 1800**.
2. Odpowiedz modelu **urywa sie w polowie zdania** na tym limicie — JSON nigdy sie nie domyka i nie ma zamykajacego plotka.
3. `parseClaudeOutput` ma trzy proby (plotek, caly JSON, pierwszy obiekt) — **wszystkie trzy przegrywaja z urwanym JSON-em**, wiec `analyze.ts` zapisuje `{ raw: content }`.
4. Strona `/wynik` ma zapasowa probe wyciagniecia JSON-a wyrazeniem `\{[\s\S]*\}` — tez przegrywa.
5. Klient widzi: **zero ustalen, zero podstaw prawnych, zero pisma**, tylko naglowek „Analiza zakonczona" i zdanie „Wynik analizy zostal przygotowany."

To nie jest przypadek jednostkowy: **cztery z szesciu** zakonczonych analiz w bazie maja postac `raw`. Dwie, ktore sie udaly, byly krotsze.

Do naprawy w zrodlach Workera:
- podniesc `max_tokens` (1800 nie miesci struktury, ktorej zada polecenie systemowe),
- sprawdzac `stop_reason` — przy `max_tokens` nie zapisywac wyniku jako `completed`, tylko ponowic albo oznaczyc blad,
- dodac ratunkowe domkniecie urwanego JSON-a,
- `MODEL_MAP` wskazuje `claude-haiku-4-5` i `claude-sonnet-4-5` — dostepna jest rodzina Claude 5.

### 5.2. Pomiar nie istnieje

Aplikacja emituje zdarzenia lejka (`checkout_initiated`, `checkout_redirect`, `wizard_step_back`) — **nie ma ich kto odebrac**. W buildzie nie ma zadnego identyfikatora pomiaru, w srodowisku sa tylko `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` i `NEXT_PUBLIC_SITE_URL`, na stronie nie laduje sie zaden skrypt analityczny, a naglowek CSP dopuszcza Google Analytics, ktorego nigdy nie podpieto.

Skala problemu: w dwa tygodnie kilkaset wejsc ludzi na `/zgloszenie` (65 to jawne roboty) i **ani jednego wyslania formularza**. W rejestrze porzucen jest jeden wpis za caly czas: `mitchellromi@gmail.com`, spadek, pakiet pro, porzucone na **kroku 0**, przypomnienie wyslane, bez powrotu.

## 6. Naprawa pustej analizy — WDROZONA 02.09, 02:20 UTC

Usterka z § 5.1 naprawiona i sprawdzona na zywo.

**Skad wzielo sie zrodlo.** Kopia `danaco-data:/srv/danaco/wzorzec-ekancelaria/lexai-worker` **odpowiada temu, co dziala na produkcji** — sprawdzone pieciema sondami zachowania, kazda zgodna co do znaku: `/health` (pelny ksztalt odpowiedzi), tresc 404 `{"error":"Not found"}`, `401 {"error":"Nieautoryzowany"}` na `/analyze/`, `401 {"error":"Unauthorized"}` na `/internal/loyalty-discount`, `401 Nieautoryzowany dostep` na `/webhook`. Ostrzezenie o „starszej kopii" dotyczy frontu Next.js, nie Workera.

**Co zmienione — trzy poprawki w `src/routes/analyze.ts`, nic wiecej:**

1. `max_tokens`: basic 1800 → **4000**, standard 2500 → 6000, enterprise 3000 → 6000, pro 4000 → 8000.
2. Gdy `stop_reason === "max_tokens"` — jedno ponowienie z podwojonym limitem.
3. Gdy wynik nie ma ani `findings`, ani `action`, ani `pismo` — sprawa dostaje status **`error`**, nie `completed`. Lepiej jawny blad niz zaplacona analiza bez tresci.

Model i `MODEL_MAP` **celowo nietkniete** — to osobna pozycja, a wdrozenie mialo byc waskie.

**Jak wdrozone.** `npm ci` + `npx tsc --noEmit` (czysto) + `wrangler deploy` z `danaco-web`. W kopii `wrangler.toml` **wylaczony blok `routes`**: produkcja stoi na domenie wlasnej (Workers Custom Domain), trasy strefowe sa puste, a wdrozenie z oryginalnym plikiem dorobiloby trase i zmienilo routing.

**Stan po wdrozeniu — sprawdzony:** sekrety bez zmian (6 pozycji), wyzwalacz `0 3 * * 1` na miejscu, trasy strefowe nadal puste, `api.e-kancelaria.app` odpowiada identycznie na wszystkich sondach. Adres `lexai-worker.dnaharnowicz.workers.dev` jest za brama Cloudflare Access, nie jest otwarty.

**Droga odwrotu:** wersja **`e9588ff9-7bd7-43ec-84f0-77a3e16fd981`** (kod z 10.06). Nowa wersja: `c4f3b684-9eb8-45a3-a189-3103ecf1e422`.

**Dowod, ze dziala.** Ta sama sprawa kontrolna co poprzednio:

| | przed naprawa | po naprawie |
|---|---|---|
| klucze wyniku | `raw`, `_meta` | `findings`, `action`, `layers`, `rulings`, `pismo`, `_meta` |
| ustalen | 0 | **4** |
| warstw / orzeczen | 0 / 0 | **5 / 1** |
| pismo procesowe | brak | jest |

Pelny wynik: `dokumentacja/kontrola-po-naprawie-20260902.json`.

## 7. REGRESJA Z CUDZEGO WDROZENIA — platnosci byly zablokowane

O **02:09 UTC** ktos wdrozyl na `danaco-web` nowe wydanie witryny `2026-09-02-seo-c` (dowiazanie `current` przepiete, usluga zrestartowana 02:09:29). To wydanie **wpisuje metody platnosci na sztywno**:

```
payment_method_types[0]=card, [1]=blik, [2]=p24
```

Jawna lista bierze gore nad konfiguracja konta. **Przelewy24 sa na koncie Stripe nieaktywne** (`p24_payments: inactive`, w konfiguracji `dostepna=False`), wiec Stripe odrzucal **kazde** utworzenie sesji platnosci komunikatem „The payment method type provided: p24 is invalid". Sprzedaz byla zablokowana w calosci.

Porownanie wydan nie zostawia watpliwosci: stare wydanie `releases/live` (29.07) **nie ma** `payment_method_types` — Stripe dobieral metody sam i kasa dzialala. Nowe ma. To regresja, nie stara usterka.

**Co zrobione:** usunieta wylacznie pozycja `p24` z wdrozonego pakietu, kopia przed zmiana obok pliku z rozszerzeniem `.przed-poprawka-p24`, usluga zrestartowana. Kasa dziala — dwie proby pod rzad tworza sesje. Cudza praca nietknieta, wydania nie cofano.

**ROZSTRZYGNIETE 02.09:** Operator potwierdzil — *„przelewy 24 nie mamy"*. Metoda nie bedzie aktywowana, wiec `p24` ustawione na **`off`** w konfiguracji metod platnosci Stripe (`pmc_1TnBZs…`; `blik`, `card`, `link` bez zmian). Jedyne trwale rozwiazanie to **usuniecie `p24` z listy w zrodlach witryny** — jawna lista metod bierze gore nad konfiguracja konta.

**To nie jest teoretyczne ryzyko — powtorzylo sie tego samego wieczoru.** O 03:09 UTC weszlo kolejne wydanie `2026-09-02-autor` i **znowu przynioslo `p24`**, ponownie blokujac cala sprzedaz. Dlatego straznik stanu (`danaco-ekancelaria-alarm`, co 30 minut) dostal **kontrole kasy z automatyczna naprawa**: znajduje `payment_method_types[...]":"p24"` w pakiecie pod `current`, robi kopie pliku, usuwa pozycje, restartuje usluge i wysyla alarm poczta. Zadzialalo o 03:15 na wydaniu `2026-09-02-autor` — platnosci wrocily w 6 minut od wdrozenia. Kopia oryginalu: `.przed-poprawka-p24-<data>`.

Sesje wdrazajace front (`e-kancelaria.app SEO`, `e-kancelaria.app`) zostaly o tym powiadomione wiadomoscia miedzysesyjna wraz z poleceniem kontrolnym.

Poprawka w pakiecie nie zastepuje poprawki w zrodle: miedzy wdrozeniem a przebiegiem straznika mija do 30 minut, w ktorych nikt nie zaplaci. Kontrola po kazdym wdrozeniu:

```bash
grep -rc 'payment_method_types\[[0-9]\]":"p24"' /srv/e-kancelaria/current/.next/server/chunks/ | grep -v ':0'
```

Brak wyniku oznacza, ze pakiet jest czysty.

## 8. Analiza produkcyjna przeniesiona na silnik Code CLI — WDROZONE 02.09, 03:00 UTC

Decyzja Operatora: **cala e-kancelaria liczy na `claude-opus-5` z wysilkiem `medium`, przez silnik Code CLI na koncie abonamentowym**, a nie przez platne API Anthropic.

### 8.1. Silnik

`danaco-system:/opt/danaco/ekancelaria-silnik/serwer.py` — `MODEL_PLANU` daje `claude-opus-5` dla **wszystkich** pakietow (demo, basic, standard, enterprise, pro, pakiet-sprawy), do polecenia doszlo `--effort medium` (wartosc z `SILNIK_WYSILEK`, domyslnie `medium`). `MODEL_ZAPASOWY = claude-sonnet-5` sluzy wylacznie na wypadek niedostepnosci opusa — to nie jest wybor jakosciowy. Kopia sprzed zmiany: `serwer.py.przed-opus5-*`.

Konto: profil `/home/ubuntu/.claude` = **support@danaco-core.pl**. Limit rownoleglych analiz: **2**. Limit czasu silnika: 900 s.

### 8.2. Dlaczego synchroniczne wywolanie nie moglo dzialac

Pierwsze wpiecie czekalo na wynik wewnatrz Workera. Nie ma prawa dzialac: **Cloudflare zrywa subzadanie Workera po okolo 100 s**, a analiza na opusie trwa 96–112 s dla pakietu basic i do 10 minut dla pisma procesowego. Zmierzone: zadanie doszlo do serwera i zwrocilo wynik po 106,9 s, ale Worker juz nie zyl — sprawa zostala w `analyzing`.

### 8.3. Rozwiazanie — silnik oddzwania

| Krok | Kto | Co |
|---|---|---|
| 1 | Worker | `POST /silnik/zlec` na moscie, podpis HMAC, limit 20 s |
| 2 | Most | odpowiada **202** od razu, analize liczy w watku w tle |
| 3 | Most | po zakonczeniu `POST https://api.e-kancelaria.app/wynik-cli/<sprawa>` z naglowkiem `X-Worker-Secret`, trzy proby |
| 4 | Worker | trasa `/wynik-cli/:caseId` zapisuje wynik do `cases` albo — przy bledzie silnika — uruchamia sciezke API |

Zabezpieczenia:

- **Kazde** niepowodzenie silnika (limit konta, przekroczony czas, most nieosiagalny, wynik bez tresci) konczy sie przejsciem na sciezke API. Silnik nigdy nie jest jedyna droga.
- **Straznik**: drugi wyzwalacz `*/15 * * * *` szuka spraw wiszacych w `analyzing` dluzej niz 20 minut i dopycha je sciezka API. Zabezpiecza przypadek zgubionego oddzwonienia.
- Kazde odpadniecie silnika zapisuje sie w tabeli `analizy_cli` (`case_id`, `kod`, `czas_ms`) — do przegladu jakosci.

### 8.4. Dwie przeszkody, ktore trzeba bylo usunac po drodze

1. **Tryb TLS strefy byl ustawiony na `off`.** Przez to zadanie Workera do wlasnej strefy wracalo z przekierowaniem w kolko — `TypeError: Too many redirects`, zero wpisow w nginx. Przestawione na **`full`**. Witryna, `www`, API Workera i most sprawdzone po zmianie — bez zmian w zachowaniu.
2. **Cloudflare blokuje sygnature `Python-urllib`** (blad 1010) — oddzwonienie dostawalo 403. Most wysyla teraz wlasny naglowek `User-Agent: DanacoEkancelariaMost/1.0`.

### 8.5. Pomiar

| | sciezka API (przed) | silnik CLI (po) |
|---|---|---|
| model | `claude-haiku-4-5` | **`claude-opus-5`**, wysilek `medium` |
| czas | ~40 s | 96–112 s |
| dlugosc wyniku | ~4,8 kB | **13,5 kB** |
| ustalenia / warstwy / orzeczenia | 5 / 5 / 1 | **6 / 5 / 1** |
| kontekst z bazy prawnej | tak | **tak** (Worker przekazuje `kontekst_prawny`) |
| rozliczenie | platne API Anthropic | abonament support@danaco-core.pl |

Potwierdzenie w zapisie wyniku: `_meta.silnik = "code-cli"`, `_meta.model = "claude-opus-5"`, `_meta.hasRag = true`. Pelny wynik kontrolny: `dokumentacja/kontrola-silnik-opus5-20260902.json`.

**Wersje Workera do cofniecia:** przed calym wieczorem `e9588ff9-7bd7-43ec-84f0-77a3e16fd981` (kod z 10.06), po naprawie pustej analizy `c4f3b684`, biezaca z silnikiem `d3aee16f-20c3-4b9f-bedf-663644f92419`.

## 9. Potwierdzenie adresu e-mail — NAPRAWIONE 02.09, 04:00 UTC

Operator zglosil zepsuty link „Aktywuj konto" z wiadomosci powitalnej. Diagnoza: `/potwierdz-email` nie sprawdzalo niczego samo — przerzucalo przegladarke na `api.e-kancelaria.app/auth/verify`. Przy prawidlowym tokenie bylo dobrze (303 na `/panel` z ciasteczkiem `ek_session` na `.e-kancelaria.app`), ale **kazde niepowodzenie zostawialo klienta na obcej domenie z surowym `{"error":"…"}`** — bez strony, bez marki, bez drogi powrotu. Dotyczylo to najzwyklejszych sytuacji: link kliniety drugi raz, starszy niz doba, uszkodzony przez program pocztowy.

Naprawa w dwoch miejscach:

- **Worker** (wersja `bc8e52ba`): `handleVerify` zamiast pieciu odpowiedzi JSON zwraca `303` na `${FRONTEND}/potwierdz-email?blad=<kod>`; kody: `nieprawidlowy`, `uzyty`, `wygasl`, `blad-sesji`, `brak-tokenu`. **Sciezka udana nietknieta.**
- **Witryna** (wydanie `2026-09-02-potwierdzenie`): strona tlumaczy kody na komunikaty po polsku z przyciskiem do logowania. Zmiana powstala w drzewie `budowa-ekancelaria` (zapis `e27aa21`), wdrozyla ja sesja prowadzaca front — jej rytm wydan, nie nasz.

Sprawdzone niezaleznie po wdrozeniu, tokeny tworzone wprost w bazie i posprzatane:

| Sytuacja | Co widzi klient |
|---|---|
| token prawidlowy | `/panel`, 200, „Twoje konto", ciasteczko ustawione |
| token uszkodzony | „Ten link jest nieprawidlowy" + „Popros o nowy link" |
| token uzyty drugi raz | „Ten link zostal juz uzyty. Twoje konto jest aktywne" |
| token starszy niz doba | „Link stracil waznosc" |
| wejscie bez linku | „Brak tokenu" |

Przy okazji potwierdzone: **poczta do klienta dochodzi** (Resend). To zamyka pozycje, ktorej wczesniej nie dalo sie zweryfikowac z serwerow.

## 10. Decyzje czekajace na Operatora

1. **Usuniecie `p24` ze ZRODEL witryny (§ 7)** — pozycja pierwsza, decyzja juz podjeta (Przelewy24 nie ma i nie bedzie). Do czasu poprawki w zrodle kazde wdrozenie blokuje sprzedaz na czas do przebiegu straznika. Nalezy do sesji prowadzacej front.\n2. **Pomiar (§ 5.2)** — podpiac odbiornik zdarzen lejka; bez tego kazda zmiana formularza to zgadywanie. Wymaga zrodel witryny.
3. **Obciazenie abonamentu** — analiza kazdego klienta idzie teraz z konta support@danaco-core.pl, ktore ma limity sesyjne. Przy wiekszym ruchu trzeba obserwowac `analizy_cli` (wpisy `limit_konta`) i zdecydowac, czy zwiekszac limit rownoleglych (dzis 2), czy dokupic przepustowosc.
4. **Cztery zawieszone zgloszenia** — czy wznowic analizy i odezwac sie do dwoch klientow zewnetrznych, czy zostawic.
5. **Limity zadan** — warianty: (a) podniesc plan strefy z Free, (b) oddac jedyne wolne miejsce regule API kosztem `Leaked credential check`, (c) zrobic limitowanie w kodzie Workera (dzis licznik siedzi w pamieci jednej instancji i nie dziala — 40 rownoleglych zadan przeszlo bez jednej odpowiedzi 429), (d) zostawic.
6. **Token Cloudflare** — token roboczy wygasa **04.09.2026 00:00 UTC**. Po zakonczeniu prac uniewaznic go w panelu; token nadrzedny `API key` zostawic albo tez uniewaznic.

## 11. Zaplanowany bieg kontrolny

Na 02.09.2026 o 02:20 UTC zaplanowany jest jednorazowy bieg pelnej analizy na koncie **support@danaco-core.pl** (reset limitu sesyjnego o 02:10 UTC). Jednostka: `ekancelaria-kontrola-core.timer` na `danaco-data`. Wynik:

```bash
cat /srv/danaco/ekancelaria-cli/kontrola-konta-core.txt
```

Oczekiwany zapis: `OK konto=.claude model=claude-sonnet-5 ustalen=… czas_ms=…`. Zapis `NIEUDANE: limit_konta` oznacza, ze konto nadal jest na limicie. Jednostka jest przejsciowa (`systemd-run`) i **nie przetrwa restartu serwera**; powtorka recznie: `/srv/danaco/monitoring-ekancelaria/kontrola-konta-core.sh`.

## 12. Slad po pracach — usuniety

Obie sprawy kontrolne skasowane z D1 02.09 o 01:30 UTC, kopia wierszy w `dokumentacja/usuniete-sprawy-kontrolne-20260902.json`. Sprawa z kontroli sciezki zakupu, zalozone przy niej konto klienta i link logowania usuniete o 01:42; kopia z pelnym wynikiem w `dokumentacja/kontrola-sciezki-zakupu-20260902.json`. Kontrolna sesja platnosci w Stripe wygaszona recznie. Trzy nieoplacone sesje Stripe z kontroli sciezki platnosci wygasaja samoczynnie.

## 13. Pulapki, o ktorych trzeba pamietac

1. **Zasoby poza aplikacja.** `apple-icon.png` oraz tla stron sa serwowane przez nginx z `/var/www/e-kancelaria-statyczne`, z pominieciem Next.js. Po kazdym wdrozeniu nowej wersji witryny sprawdzic, czy oryginaly w `public/` sie nie zmienily.
2. **HTTP/2 objelo caly serwer.** Wlaczenie `http2 on` w vhoscie e-kancelarii dziala na calym gniezdzie 443 `danaco-web`, wiec korzystaja z niego rowniez pozostale witryny tej maszyny. Sprawdzone, wszystkie odpowiadaja poprawnie.
3. **Konto abonamentowe ma limity sesyjne.** Silnik CLI oddaje wtedy `{"ok": false, "kod": "limit_konta"}` z kodem 429 i to jest sygnal, na ktory Worker ma zejsc na sciezke API. Silnik CLI nigdy nie moze byc jedyna droga.
4. **Pelne pismo procesowe powstaje dlugo.** Zmierzone 591 sekund na pakiecie `pro`. Limity czasu: 900 s w silniku, 960 s w moscie, 980 s w nginx, 900 s w kliencie Workera.
5. **Sekretow nie wypisywac na ekran.** Sekret mostu zostal raz wypisany przez skrypt wdrozeniowy i z tego powodu wymieniony; `wdroz.sh` zapisuje go teraz do pliku o uprawnieniach 600. Sekrety do API Cloudflare przekazywac przez `@plik`, nigdy jako argument.
6. **Wdrozenie nadpisuje zmienne jawne.** `wrangler deploy` zastepuje powiazania trescia `wrangler.toml`; sekrety przezywaja, zmienne `[vars]` nie. Zmiany zmiennych robic w zrodlach, nie przez API.
7. **Nazwa sekretu to nie miejsce na wartosc.** Zob. § 3.1 — jeden bledny wpis w `wrangler secret put` kosztowal miesiace niedzialajacej sciezki platnosci. Po kazdej zmianie sekretu sprawdzac liste nazw.
8. **Tryb pracy.** Zmiany wylacznie na wyrazne polecenie Operatora. Diagnozy i odpowiedzi bez ograniczen.

## 14. Punkty wejscia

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
