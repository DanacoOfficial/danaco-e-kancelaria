---
name: ekancelaria-przekazanie-20260902
description: >-
  Przekazanie prowadzenia e-kancelaria.app nowej sesji. Stan produktu, jak dziala
  lancuch od zgloszenia do wyniku, co zostalo zrobione 01-02.09.2026, co czeka
  na decyzje Operatora, pulapki i punkty powrotu. Dokument obiegu wewnetrznego.
product: Danaco Core CRS
version: v0.1.0
date: 02.09.2026
mark: Danaco Core CRS
---

# Przekazanie prowadzenia — e-kancelaria.app

> **Prowadzenie laczne od 02.09.2026:** punktem wejscia jest `/srv/danaco/PROWADZENIE-ekancelaria.md`. Ten dokument pozostaje pakietem szczegolowym swojego nurtu.
>
> **Stan biezacy (04.09.2026):** `dokumentacja/prace-20260904.md` — wdrozenia, pomiary, decyzje. Zapisy nizej o tokenie Cloudflare, trybie `cien` i najstarszych usterkach sa historyczne.


Stan na 02.09.2026, 04:15 UTC. Dokument zastepuje wszystkie wczesniejsze wersje.

## 0. Pierwsze piec minut

Zanim cokolwiek zmienisz, wykonaj to i przeczytaj wynik:

```bash
/srv/danaco/pakiet-ekancelaria-cli/sprawdz.sh              # 12 pozycji, oczekiwane 12/12
/srv/danaco/pakiet-ekancelaria-cli/sprawdz-most-stripe.sh  # oczekiwane 200
```

Trzy rzeczy, ktore musisz wiedziec od razu:

1. **Operator nie ma dostepu do serwerow.** Pracuje wylacznie w panelach (Cloudflare, Stripe, OVH) i na wlasnym komputerze. Nie odsylaj go do `ssh` ani do plikow — wszystko, co da sie zrobic z maszyn, robi sesja. Od Operatora prosi sie tylko o poswiadczenia do paneli, decyzje i kliniecia w cudzych panelach.
2. **Tryb pracy: zmiany wylacznie na wyrazne polecenie.** Diagnozy i odpowiedzi bez ograniczen.
3. **Front wdrazaja rownolegle inne sesje.** 02.09 poszlo siedem wydan w ciagu kilku godzin. Nie buduj i nie wdrazaj witryny bez uzgodnienia — patrz § 6.

## 1. Czym jest produkt i gdzie stoi

Platforma konsumencka B2C dla klientow polskich: klient opisuje sprawe, placi przez Stripe, dostaje analize prawna i pismo procesowe.

| Warstwa | Miejsce |
|---|---|
| Front (Next.js 16.2.3 standalone) | `danaco-web` 137.74.41.149, `e-kancelaria.service`, port 3000 za nginx |
| Katalog wdrozen | `/srv/e-kancelaria/current` → `releases/<data>-<nazwa>`; `releases/live` to dziala jaca wersja z 29.07, zostawiona jako punkt odniesienia |
| Sekrety produkcyjne | `danaco-web:/srv/e-kancelaria/.env.production` (600, klucze Stripe **live**) |
| Zaplecze API, baza, pliki | Cloudflare: Worker `lexai-worker` pod `api.e-kancelaria.app`, D1 `lexai-db`, R2 `lexai-files`, Vectorize |
| Silnik analizy | `danaco-system` 10.66.0.1:8792, `ekancelaria-silnik.service` |
| Most do silnika | `danaco-web` 127.0.0.1:3100, `ekancelaria-most.service`, wystawiony jako `/silnik/` |
| Strefa DNS | Cloudflare `77919870cd6654776f6c5e1ede5a39f3`, plan **Free**, tryb TLS **full** |
| Konto Cloudflare | `c3deb1c3e1edbbc79a9dc39dc470e5e3` |
| Baza D1 | `38ccea44-ade4-41aa-934a-2e3c6bb9d57b` |

Dostep: sesja pracuje na `danaco-data` (pelne sudo); `ssh ubuntu@10.66.0.3` to `danaco-web`, `ssh ubuntu@10.66.0.1` to `danaco-system`. Klucz domyslny, `BatchMode` dziala.

### Zrodla — czytaj uwaznie, tu latwo zniszczyc prace

| Drzewo | Co to jest |
|---|---|
| `danaco-web:/srv/danaco/budowa-ekancelaria/e-kancelaria` | **JEDYNE zrodlo produkcji witryny.** Pod gitem od 02.09. Z niego powstaly wszystkie dzisiejsze wydania. |
| `danaco-data:/srv/danaco/wzorzec-ekancelaria` | Migawka z 15.07, **starsza linia rozwojowa**. Dla **witryny** trujaca (ma `p24` w kasie i wadliwy `apple-icon`). Dla **Workera** wierna produkcji — to z niej powstal biezacy Worker. |
| `E:\ekancelaria\e-kancelaria` (komputer Operatora) | Oryginal bez poprawek z 02.09 i bez nowej identyfikacji. Budowa z niego cofnelaby witryne. Jesli kiedys trzeba — **scalenie, nigdy podmiana**. |

Wdrozonego kodu Workera **nie da sie pobrac tokenem API** (kod 10405).

### Cloudflare — dostep

`/srv/danaco/.sekrety/cloudflare-api.conf` (600) zawiera dwa tokeny:

- `CF_API_TOKEN` — roboczy, od 02.09 po poludniu id `70507bd3…`, **wazny do 01.11.2026** (poprzedni `fd622a53…` uniewazniony),
- `CF_TOKEN_ZARZADCA` — token Operatora `API key`, id `ab4a4941…`, ma **wylacznie** uprawnienie API Tokens (sam nie widzi ani konta, ani strefy).

Gdy roboczy wygasnie, nowy tworzy sie tokenem zarzadcy przez `POST /user/tokens`. Potrzebne grupy uprawnien:

| Zakres | Grupa | Identyfikator |
|---|---|---|
| konto | Workers Scripts Write | `e086da7e2179491d91ee5f35b3ca210a` |
| konto | D1 Write | `09b2857d1c31407795e75e3fed8617a1` |
| konto | Account Settings Read | `c1fde68c7bcc44588cbb6ddbc16d6480` |
| strefa | DNS Write | `4755a26eedb94da69e1066d98aa820be` |
| strefa | Zone Read | `c8fed203ed3043cba015a93ad1616f1f` |
| strefa | Zone WAF Write | `fb6778dc191143babbfaa57993f1d275` |
| strefa | Zone Settings Read / Write | `517b21aee92c4d89936c976ba6e4be55` / `3030687196b94b638145a3953da2b699` |

Pomocnik: `pakiet-ekancelaria-cli/cf.sh <METODA> <SCIEZKA> [dane | @plik]`. **Sekrety przekazywac wylacznie przez `@plik`**, nigdy argumentem — argumenty widac w liscie procesow.

## 2. Jak dziala lancuch od zgloszenia do wyniku

```
klient → formularz /zgloszenie
       → POST {Worker}/cases                     (sprawa w D1, stan pending)
       → POST /api/stripe/checkout               (witryna → Stripe, sesja platnosci)
       → Stripe → POST /api/stripe/webhook       (witryna, podpis Stripe)
       → POST {Worker}/webhook                   (podpis HMAC WORKER_SECRET)
       → Worker: stan analyzing, konto klienta, wiadomosc powitalna
       → POST {most}/silnik/zlec                 (podpis HMAC SILNIK_SEKRET, odpowiedz 202)
       → most → silnik CLI na danaco-system      (claude-opus-5, wysilek medium)
       → most → POST {Worker}/wynik-cli/<sprawa> (naglowek X-Worker-Secret)
       → Worker: stan completed, wynik w D1
       → klient: /wynik/<sprawa>
```

Rzeczy, ktore latwo przeoczyc:

- **Analiza NIE idzie przez platne API Anthropic.** Liczy sie na koncie abonamentowym `support@danaco-core.pl` (profil `/home/ubuntu/.claude` na danaco-system), model `claude-opus-5`, wysilek `medium`, dla **wszystkich** pakietow. Sciezka API (haiku/sonnet, `ANTHROPIC_API_KEY`) zostala wylacznie jako **zapasowa**.
- **Zapasowa sciezka wlacza sie sama** przy kazdym niepowodzeniu silnika: limit konta, przekroczony czas, most nieosiagalny, wynik bez tresci. Silnik nigdy nie jest jedyna droga.
- **Straznik spraw zawieszonych**: wyzwalacz `*/15 * * * *` w Workerze dopycha sciezka API kazda sprawe wiszaca w `analyzing` dluzej niz 20 minut.
- **Kontekst prawny nie ginie** przy przejsciu na silnik — Worker przekazuje mu `kontekst_prawny` z Vectorize, silnik go wlicza (`_meta.hasRag = true`).

Pomiar sciezki API kontra silnik, ta sama sprawa kontrolna:

| | sciezka API | silnik CLI |
|---|---|---|
| model | `claude-haiku-4-5` | **`claude-opus-5`**, wysilek `medium` |
| czas | ~40 s | 96–112 s |
| dlugosc wyniku | ~4,8 kB | **13,5 kB** |
| ustalenia / warstwy / orzeczenia | 5 / 5 / 1 | **6 / 5 / 1** |

Limity silnika: 2 analizy rownolegle, 900 s na analize. Most: 960 s. nginx: 980 s.

## 3. Stan na teraz

| Element | Wartosc |
|---|---|
| Worker, wersja biezaca | `bc8e52ba-0f78-4284-b26e-78e45d406b21` |
| Witryna, wydanie | `2026-09-02-potwierdzenie` |
| Silnik | `claude-opus-5`, wysilek `medium`, 4 analizy wykonane, 0 bledow |
| Baza D1 | 10 spraw (5 zawieszonych sprzed 29.07), 0 uzytkownikow, 0 wpisow diagnostycznych |
| Kasa Stripe | tworzy sesje; metody: karta, BLIK |
| Most Stripe | podpis przyjmowany, kod 200 |

## 4. Co zostalo zrobione 01–02.09

Protokoly: `dokumentacja/naprawy-2026-09-02.md`, audyt: `dokumentacja/audyt-ekancelaria-2026-09-01.md`.

**Infrastruktura (danaco-web, danaco-data):** koniec 502 na `/apple-icon`, HTTP/2, tla w WebP (111 kB zamiast 315 kB), dziennik per witryna, fail2ban, limity `limit_req`, `/sitemap.xml` → 301, HSTS z jednego zrodla, kopia zapasowa codziennie 03:10 (retencja 5), straznik stanu co 30 minut, repozytorium konfiguracji z `ODTWORZENIE.md`.

**Cloudflare:** rekordy AAAA dla domeny i `www`, cztery rekordy CAA, DMARC `p=none` → `p=quarantine`, tabela `analizy_cli`, sekret `SILNIK_SEKRET`, tryb TLS strefy `off` → **`full`**.

**Cztery usterki, ktore blokowaly sprzedaz albo psuly produkt:**

1. **Most Stripe zerwany.** Przyczyna nie byla brakiem sekretu: w Workerze obok `WORKER_SECRET` istnial wpis `WORKER_SECRETc0b7119f…` — ktos podal `wrangler secret put` nazwe i wartosc razem, wiec 64 znaki wartosci wladowaly sie do **nazwy**. Sekret ustawiony poprawnie, zniekształcony wpis usuniety.
2. **Pusta analiza.** `max_tokens` 1800 dla pakietu basic nie miescilo wymaganej struktury; odpowiedz urywala sie w polowie zdania, JSON sie nie domykal, parser przegrywal wszystkimi trzema probami i zapisywal `{"raw": …}`. Klient placil 99 zl i widzial strone bez ani jednego ustalenia. **Cztery z szesciu** zakonczonych analiz w bazie mialy ta postac. Naprawa: limity 4000/6000/8000, ponowienie przy `stop_reason === "max_tokens"`, oraz status `error` zamiast `completed`, gdy wynik nie ma tresci.
3. **Przelewy24 w liscie metod platnosci.** Wydania z 02.09 wpisywaly `payment_method_types` na sztywno z `p24`, a metoda **nie jest aktywna** na koncie Stripe. Jawna lista bierze gore nad konfiguracja konta, wiec Stripe odrzucal **kazda** sesje platnosci. Zdarzylo sie dwa razy tego samego wieczoru. Naprawione w zrodlach przez sesje prowadzaca front; `p24` ustawione na `off` takze w konfiguracji Stripe.
4. **Potwierdzenie adresu e-mail.** `/potwierdz-email` przerzucalo przegladarke na `api.e-kancelaria.app`, wiec przy kazdym niepowodzeniu klient widzial surowe `{"error":"…"}` na obcej domenie. Teraz Worker wraca na witryne z kodem przyczyny, a strona pokazuje komunikat po polsku z przyciskiem do logowania.

**Ustalenie handlowe:** z e-kancelarii **nigdy nie przeszla zadna platnosc**. Potwierdzone przez Operatora i w Stripe: jedyne udane obciazenie na koncie to 1058 zl z 31.07 za „Usluge hotelowa" z recznego linku platniczego — inna linia dzialalnosci na tym samym koncie Stripe.

## 5. Co czeka na decyzje Operatora

1. **Piec zawieszonych zgloszen** w bazie, w tym dwa od klientow zewnetrznych z pakietem `pro` (`t.markowski23@gmail.com` 07.07, `martajarzab92@gmail.com` 16.07). Wszystkie sprzed migracji, bez sesji Stripe. Czy wznawiamy analizy i czy odzywamy sie do tych osob — to decyzja Operatora, sesja niczego z nimi nie robila.
2. **Obciazenie abonamentu.** Analiza kazdego klienta idzie z konta `support@danaco-core.pl`, ktore ma limity sesyjne. Przy wiekszym ruchu obserwowac wpisy `limit_konta` w tabeli `analizy_cli` i zdecydowac: wiecej rownoleglych (dzis 2) czy dokupienie przepustowosci.
3. **Reguly limitu zadan.** Plan Free dopuszcza **jedna** regule limitu, a zajmuje ja `Leaked credential check`. Warianty: wyzszy plan, oddanie tego miejsca regule API, limitowanie w kodzie Workera, albo nic. Dzis licznik w kodzie siedzi w pamieci jednej instancji i **nie dziala** — 40 rownoleglych zadan przeszlo bez jednej odpowiedzi 429.
4. **Token Cloudflare** — wymieniony 02.09 (`70507bd3…`, wazny do 01.11.2026); kolejna wymiana przed ta data, tokenem zarzadcy.

## 6. Co zostalo do zrobienia

Wszystko ponizej da sie zrobic z serwerow, bo zrodla witryny sa na `danaco-web`. **Ale wdrozenie witryny nalezy uzgodnic** z sesja prowadzaca front — 02.09 wypuszczala wydania co kilkanascie minut, a kolizja juz raz skonczyla sie zablokowana sprzedaza. Sprawdzony tryb: zmiana w drzewie `budowa-ekancelaria`, osobny zapis w gicie, prosba o dolaczenie do najblizszego wdrozenia.

**Witryna:** brak dzialajacej analityki (aplikacja emituje zdarzenia lejka `checkout_initiated`, `checkout_redirect`, `wizard_step_back`, ale **nie ma ich kto odebrac** — zaden identyfikator pomiaru w buildzie ani w srodowisku); § 14 polityki prywatnosci bez **Anthropic**, Resend i OVH (gotowa tresc w `dokumentacja/do-wykonania-przez-operatora.md` § 5.1); 143 tytuly dluzsze niz 65 znakow (`dokumentacja/tytuly-do-skrocenia.csv`); etykieta pola newslettera i nazwy pieciu przyciskow karuzeli (WCAG); `lastmod` map witryny generowany z czasu zadania; rozjazd limitu zalacznikow 10 MB w interfejsie kontra 20 MB w API; trasa `/apple-icon` wywraca sie na 502 przez znak `§` w SVG przekazanym do generatora obrazu (dzis maskuje to alias w nginx — to obejscie, nie naprawa).

**Worker:** wgrywanie plikow bez uwierzytelnienia (`handleUploadFile` przyjmuje 20 MB dla dowolnego poprawnie sformatowanego identyfikatora sprawy); brak listy dozwolonych podtypow (dowolny ciag do 100 znakow trafia wprost do polecenia dla modelu); `MODEL_MAP` sciezki zapasowej wskazuje poprzednia generacje; brak ograniczenia polozenia danych przy deklaracji „Serwery w UE".

**Skala problemu, ktora to wszystko oswietla:** w dwa tygodnie kilkaset wejsc ludzi na `/zgloszenie` i **ani jednego wyslania formularza**. Rejestr porzucen ma jeden wpis za caly czas — porzucenie na kroku 0. Bez analityki nie da sie ustalic, gdzie klienci odpadaja; to dlatego pomiar jest pozycja pierwsza.

## 7. Pulapki

1. **Zgodnosc wyrenderowanego HTML nie dowodzi zgodnosci zrodel.** Sesja prowadzaca front porownala migawke 15.07 z produkcja na 174 stronach — tresc, metadane, klasy CSS, wszystko zgodne — i uznala ja za wierna. Trasy API nie generuja HTML, wiec roznica `p24` byla niewidoczna i zablokowala cala sprzedaz. To samo dotyczy sond zachowania: **piec zgodnych odpowiedzi Workera tez nie jest dowodem**. Sprawdzac wprost te miejsca, gdzie kod wola cos platnego albo zewnetrznego.
2. **Cloudflare zrywa subzadanie Workera po okolo 100 s.** Dlatego silnik oddzwania, zamiast Worker czekal. Nie wracac do synchronicznego czekania — analiza trwa 96–112 s dla basic i do dziesieciu minut dla pisma.
3. **Cloudflare blokuje sygnature `Python-urllib`** (blad 1010). Most wysyla wlasny `User-Agent`; kazdy nowy skrypt wolajacy `api.e-kancelaria.app` musi robic to samo.
4. **Posrednik Next.js odrzuca POST do `/api/` bez naglowka `Origin`** z wlasnej domeny (403, tresc „Niedozwolone zadanie"). To ochrona przed CSRF, nie usterka — kazda kontrola `curl`-em musi podac `Origin`.
5. **`wrangler deploy` nadpisuje zmienne jawne**, sekrety przezywaja. Zmiany `[vars]` robic w `wrangler.toml`, nie przez API.
6. **W kopii `wrangler.toml` blok `routes` jest wylaczony celowo.** Produkcja stoi na domenie wlasnej (Workers Custom Domain), trasy strefowe sa puste — wdrozenie z oryginalnym plikiem dorobiloby trase i zmienilo routing.
7. **Zasoby serwowane poza aplikacja.** `apple-icon.png` oraz tla stron ida z nginx z `/var/www/e-kancelaria-statyczne`, z pominieciem Next.js. Po kazdym wdrozeniu sprawdzac, czy oryginaly w `public/` sie nie zmienily.
8. **Nazwa sekretu to nie miejsce na wartosc.** Zob. § 4, usterka 1 — jeden bledny `wrangler secret put` kosztowal miesiace niedzialajacej sciezki platnosci. Po kazdej zmianie sekretu sprawdzac **liste nazw**.
9. **Sekretow nie wypisywac na ekran** ani nie przekazywac argumentem polecenia.

## 8. Punkty powrotu i automaty

**Worker — wersje do cofniecia** (`POST /accounts/<konto>/workers/scripts/lexai-worker/deployments`):

| Wersja | Stan |
|---|---|
| `e9588ff9-7bd7-43ec-84f0-77a3e16fd981` | sprzed calego wieczoru, kod z 10.06 |
| `c4f3b684` | po naprawie pustej analizy |
| `d3aee16f` | po wpieciu silnika CLI |
| `bc8e52ba` | biezaca, z naprawa potwierdzenia adresu |

**Witryna:** poprzednie wydania leza w `/srv/e-kancelaria/releases/`; `live` to dzialajaca wersja z 29.07. Powrot = przepiecie dowiazania `current` i restart uslugi.

**Silnik:** kopia przed zmiana modelu — `serwer.py.przed-opus5-*`. **Most:** `most.py.przed-oddzwonieniem-*`.

**Automaty na danaco-data:**

| Jednostka | Co robi |
|---|---|
| `danaco-ekancelaria-alarm.timer` | co 30 min: punkty koncowe, uslugi, certyfikat, dysk **oraz kontrola kasy** — jesli w pakiecie pojawi sie `p24`, robi kopie, usuwa pozycje, restartuje usluge i wysyla poczte. Historia napraw: `monitoring-ekancelaria/naprawy-p24.log`; przy powtorce komunikat mowi „PO RAZ N" i wskazuje na rozjazd zrodel. |
| `danaco-backup-ekancelaria.timer` | kopia zapasowa codziennie 03:10, retencja 5 |

W Workerze: wyzwalacz `0 3 * * 1` (aktualizacja bazy prawnej) i `*/15 * * * *` (straznik spraw zawieszonych).

## 9. Punkty wejscia

| Co | Gdzie |
|---|---|
| Ten dokument | `/srv/danaco/pakiet-ekancelaria-cli/PRZEKAZANIE.md` (skrot: `/srv/danaco/PRZEKAZANIE-ekancelaria.md`) |
| Kontrola calosci | `pakiet-ekancelaria-cli/sprawdz.sh`, `sprawdz-most-stripe.sh` |
| Pomocnik API Cloudflare | `pakiet-ekancelaria-cli/cf.sh` |
| Audyt witryny | `dokumentacja/audyt-ekancelaria-2026-09-01.md` |
| Protokol napraw | `dokumentacja/naprawy-2026-09-02.md` |
| Zadania wymagajace paneli | `dokumentacja/do-wykonania-przez-operatora.md` |
| Wyniki kontrolne z pomiarami | `dokumentacja/kontrola-*.json` |
| Architektura silnika | `ARCHITEKTURA.md` |
| Odtworzenie po awarii | `/srv/danaco/repozytoria/ekancelaria-konfiguracja/ODTWORZENIE.md` |
| Historia zmian konfiguracji | `/srv/danaco/repozytoria/ekancelaria-konfiguracja` (git) |
| Zrodla witryny | `danaco-web:/srv/danaco/budowa-ekancelaria/e-kancelaria` (git) |
| Zrodla Workera (robocze) | `danaco-web:~/naprawa-worker/lexai-worker` |

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE), Dariusz Naharnowicz*
