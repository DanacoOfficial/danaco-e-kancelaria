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

Stan na 02.09.2026, godzina 00:32 UTC. Poprzednia sesja: audyt witryny, naprawy mozliwe z serwerow Danaco oraz uruchomienie rownoleglej sciezki analizy na Claude Code CLI.

## 1. Czym jest ten produkt i gdzie stoi

`e-kancelaria.app` to platforma konsumencka B2C dla klientow polskich: klient opisuje sprawe, placi przez Stripe, dostaje analize prawna i pismo procesowe.

| Warstwa | Miejsce |
|---|---|
| Front (Next.js 16.2.3 standalone) | `danaco-web` 137.74.41.149, usluga `e-kancelaria.service`, port 3000 za nginx |
| Katalog aplikacji | `/srv/e-kancelaria/current` → `releases/live`, poprzednie wydanie w `releases/prev` |
| Sekrety produkcyjne | `/srv/e-kancelaria/.env.production` (600, klucze Stripe **live**) |
| Zaplecze API, baza, pliki | Cloudflare: Worker `lexai-worker` pod `api.e-kancelaria.app`, D1 `lexai-db`, R2 `lexai-files`, Vectorize |
| DNS strefy | Cloudflare (`dave`/`melany.ns.cloudflare.com`) |
| Silnik analizy Code CLI | `danaco-system` 10.66.0.1:8792, usluga `ekancelaria-silnik.service` |
| Most do silnika | `danaco-web` 127.0.0.1:3100, usluga `ekancelaria-most.service`, wystawiony jako `/silnik/` |

Dostep do serwerow: `danaco-data` to maszyna, na ktorej pracuje sesja (pelne sudo); `ssh ubuntu@10.66.0.3` to `danaco-web`; `ssh ubuntu@10.66.0.1` to `danaco-system`. Klucz domyslny, `BatchMode` dziala.

**Zrodla aplikacji nie sa wersjonowane na serwerach.** Na `danaco-web` lezy wylacznie build. Kopia zrodel `danaco-data:/srv/danaco/wzorzec-ekancelaria` pochodzi z 15.07.2026, jest **starsza niz produkcja** (build 29.07) i ma inny zakres tras — nie budowac z niej produkcji. Aktualne zrodla sa na komputerze Operatora.

## 2. Co jest zrobione i dziala

Protokol z pomiarami: `dokumentacja/naprawy-2026-09-02.md`. W skrocie:

- `/apple-icon` juz nie zwraca 502 — statyczny PNG serwowany przez nginx.
- HTTP/2, tla stron w WebP (111 kB zamiast 315 kB), `/sitemap.xml` przekierowany na indeks, HSTS z jednego zrodla, `server_tokens off`, pelna lista `gzip_types`.
- Dziennik per witryna, fail2ban z filtrem skanowania, limity `limit_req` na `/api/` i `/silnik/`.
- Kopia zapasowa codziennie 03:10 na `danaco-data:/srv/danaco/kopie-ekancelaria` (retencja 5, kontrola spojnosci).
- Straznik stanu co 30 minut: `danaco-ekancelaria-alarm.timer` na `danaco-data`, poczta przy problemie.
- Repozytorium konfiguracji: `danaco-data:/srv/danaco/repozytoria/ekancelaria-konfiguracja` z `ODTWORZENIE.md`.
- Sciezka Claude Code CLI uruchomiona i przetestowana przez pelny lancuch. Kontrola: `./sprawdz.sh` — 12 pozycji, wszystkie przechodza.

Kontrola calosci jednym poleceniem:

```bash
/srv/danaco/pakiet-ekancelaria-cli/sprawdz.sh
```

## 3. Co pozostaje — trzy sprawy w Cloudflare

Do panelu Cloudflare nie ma zadnych poswiadczen na serwerach Danaco (`/srv/danaco/.sekrety` zawiera wylacznie token OVH). Sprawdzone: `danaco-data` ma polaczenie z `api.cloudflare.com`, wiec token dostepowy wystarczy, zeby wykonac wszystko ponizej z serwera. Na `danaco-data` nie ma `npm` ani `wrangler` — same rekordy DNS, sekrety i zapytania do D1 mozna wykonac zwyklym `curl` po API Cloudflare, bez instalowania czegokolwiek.

### 3.1. Sekret mostu Stripe — pozycja krytyczna

To jedyna usterka, przez ktora **oplacona sprawa nie trafia do analizy**: witryna podpisuje zadanie do Workera, Worker odrzuca podpis kodem 401, blad jest polykany, a Stripe dostaje potwierdzenie. Klient placi i oglada animacje postepu bez konca.

Sekret po stronie witryny zostal 01.09 wymieniony na nowy. Brakuje ustawienia tej samej wartosci w Workerze:

```bash
wrangler secret put WORKER_SECRET
```

Wartosc do wpisania odczytuje sie z serwera, nie z tej rozmowy:

```bash
ssh ubuntu@10.66.0.3 "sudo grep -oP '(?<=^WORKER_SECRET=).*' /srv/e-kancelaria/.env.production"
```

Kontrola po ustawieniu — odtwarza dokladnie ten podpis, ktory wysyla wdrozony build:

```bash
/srv/danaco/pakiet-ekancelaria-cli/sprawdz-most-stripe.sh
```

Odpowiedz 401 oznacza dalszy rozjazd, odpowiedz 2xx — most dziala. Po domknieciu sprawdzic w panelu Stripe adres zwrotny zdarzen i liste zdarzen nieudanych, a sprawy zawieszone w stanie `pending` wznowic przez `POST /analyze/<id>` z naglowkiem `X-Worker-Secret`.

### 3.2. Rekordy DNS i limity zadan

Gotowe wartosci: `dokumentacja/do-wykonania-przez-operatora.md`, punkty 2 i 3. Rekordy AAAA sa sprawdzone — nginx na `danaco-web` odpowiada po IPv6 kodem 200, brakuje samego wpisu w strefie.

### 3.3. Wlaczenie pracy rownoleglej silnika CLI

Pliki gotowe w katalogu `worker/`: `silnik-cli.ts`, `zmiana-analyze.md`, `analizy-cli.sql`. Do wykonania: zalozenie tabeli `analizy_cli`, `wrangler secret put SILNIK_SEKRET` (wartosc = `MOST_SEKRET` z `danaco-web:/srv/e-kancelaria/most/konfiguracja.env`), zmienne `SILNIK_TRYB="cien"` i `SILNIK_URL="https://e-kancelaria.app"`, wdrozenie Workera.

## 4. Co pozostaje — zrodla aplikacji

Wymaga zrodel z komputera Operatora. Kazda pozycja ma gotowa tresc w `dokumentacja/do-wykonania-przez-operatora.md`, punkt 5:

- § 14 polityki prywatnosci — brakuje **Anthropic** (odbiorca tresci zgloszen, poza EOG), Resend i OVH; gotowy tekst do wklejenia,
- 143 tytuly stron dluzsze niz 65 znakow — gotowa lista propozycji w `dokumentacja/tytuly-do-skrocenia.csv`,
- etykieta pola newslettera i nazwy piecu przyciskow karuzeli (WCAG, wszystkie strony),
- `lastmod` map witryny generowany z czasu zadania,
- brak dzialajacej analityki przy 690 wejsciach na `/zgloszenie` i zerowej liczbie prob zaplaty,
- deklarowany limit zalacznikow: interfejs mowi 10 MB, API przyjmuje 20 MB.

Po stronie Workera (kod, nie panel): brak uwierzytelnienia przy wgrywaniu plikow, brak listy dozwolonych podtypow, modele poprzedniej generacji, brak ograniczenia polozenia danych przy deklaracji „Serwery w UE".

## 5. Otwarta decyzja Operatora

Zadano pytanie, jak domknac strone Cloudflare, i nie zostalo rozstrzygniete. Warianty: Operator tworzy token dostepowy i sesja wykonuje wszystko z serwera; Operator klika w panelu wedlug podanych wartosci; albo temat czeka. **Nie podejmowac tej decyzji za Operatora.**

## 6. Zaplanowany bieg kontrolny

Na 02.09.2026 o 02:20 UTC zaplanowany jest jednorazowy bieg pelnej analizy na koncie **support@danaco-core.pl** (konto bylo wczesniej na limicie sesyjnym, reset o 02:10 UTC). Jednostka: `ekancelaria-kontrola-core.timer` na `danaco-data`. Wynik:

```bash
cat /srv/danaco/ekancelaria-cli/kontrola-konta-core.txt
```

Oczekiwany zapis: `OK konto=.claude model=claude-sonnet-5 ustalen=... czas_ms=...`. Zapis `NIEUDANE: limit_konta` oznacza, ze konto nadal jest na limicie.

Jednostka jest przejsciowa (`systemd-run`) i **nie przetrwa restartu serwera**. Bieg mozna powtorzyc recznie w dowolnej chwili:

```bash
/srv/danaco/monitoring-ekancelaria/kontrola-konta-core.sh
```

## 7. Slad po pracach do usuniecia

W bazie D1 zostaly dwie sprawy kontrolne — usuniecie wymaga `wrangler d1`, do ktorego sesja nie ma dostepu:

- `b4406dba-231c-4c4f-a470-4c20e26051fd` — kontrola walidacji, pole `subtype` zawiera `<script>alert(1)</script>`, adres `a@b.pl`,
- `aca3c520-040c-409c-8f19-0723ca18369a` — sprawa kontrolna na adres `support@danaco-core.pl`, stan `pending`.

Trzy nieoplacone sesje Stripe z kontroli sciezki platnosci wygasaja samoczynnie.

## 8. Pulapki, o ktorych trzeba pamietac

1. **Zasoby poza aplikacja.** `apple-icon.png` oraz tla stron sa serwowane przez nginx z `/var/www/e-kancelaria-statyczne`, z pominieciem Next.js. Po kazdym wdrozeniu nowej wersji witryny sprawdzic, czy oryginaly w `public/` sie nie zmienily.
2. **HTTP/2 objelo caly serwer.** Wlaczenie `http2 on` w vhoscie e-kancelarii dziala na calym gniezdzie 443 `danaco-web`, wiec korzystaja z niego rowniez pozostale witryny tej maszyny. Sprawdzone, wszystkie odpowiadaja poprawnie.
3. **Konto abonamentowe ma limity sesyjne.** Silnik CLI oddaje wtedy `{"ok": false, "kod": "limit_konta"}` z kodem 429 i to jest sygnal, na ktory Worker ma zejsc na sciezke API. Silnik CLI nigdy nie moze byc jedyna droga.
4. **Pelne pismo procesowe powstaje dlugo.** Zmierzone 591 sekund na pakiecie `pro`. Limity czasu ustawione na 900 s w silniku, 960 s w moscie, 980 s w nginx, 900 s w kliencie Workera.
5. **Sekretow nie wypisywac na ekran.** Sekret mostu zostal raz wypisany przez skrypt wdrozeniowy i z tego powodu wymieniony; `wdroz.sh` zapisuje go teraz do pliku o uprawnieniach 600.
6. **Tryb pracy.** Zmiany wylacznie na wyrazne polecenie Operatora. Diagnozy i odpowiedzi bez ograniczen.

## 9. Punkty wejscia

| Co | Gdzie |
|---|---|
| Ten dokument | `/srv/danaco/pakiet-ekancelaria-cli/PRZEKAZANIE.md` |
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
