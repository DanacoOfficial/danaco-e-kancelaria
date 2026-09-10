---
name: ekancelaria-etap0-srodowisko-20260910
description: >-
  Etap 0 — inicjalizacja i weryfikacja środowiska projektu e-kancelaria.app przed audytem SEO.
  Inwentaryzacja lokalizacji, repozytoriów Git, wdrożeń i pozostałości na hoście danaco-web,
  wykryte nieprawidłowości, struktura docelowa, plan reorganizacji, ryzyka i plan wykonania.
product: Danaco Core CRS
version: v1.0.0
date: 10.09.2026
status: raport wstępny — zmiany NIE zostały wykonane, czekają na akceptację Operatora
---

# Etap 0 — raport środowiska e-kancelaria.app (10.09.2026)

Zakres pomiaru: host **danaco-web** (137.74.41.149, WireGuard 10.66.0.3), pełny obchód
systemu plików `/` oraz osobnego wolumenu `/srv/danaco` (sdb, 98 GB), jednostki systemd,
nginx, Docker, katalogi domowe, `/root`, `/opt`, `/var/www`, dzienniki nginx.
Kubernetes: brak (`kubectl`/`k3s` nieobecne). Docker: wyłącznie Nextcloud `danaco-core-cloud` —
niezwiązany z projektem.

**Ograniczenie:** projekt jest rozproszony na trzy hosty i Cloudflare. Hosty `danaco-system`
(10.66.0.1 — silnik analizy CLI) i `danaco-data` (10.66.0.2 — baza LEX, lustro źródeł, monitoring,
pakiety przekazania) **nie są osiągalne z tej sesji** (brak klucza SSH na danaco-web). Ich stan
opisano wyłącznie na podstawie dokumentacji z repozytorium konfiguracji — do potwierdzenia
pomiarem w kroku 0 planu wykonania.

## 1. Aktualny stan środowiska

### 1.1. Topologia systemu

```
przeglądarka → e-kancelaria.app  (danaco-web, nginx 443)
                 ├─ Next.js 16 standalone 127.0.0.1:3000   usługa e-kancelaria.service
                 ├─ /silnik/ → most 127.0.0.1:3100          usługa ekancelaria-most.service
                 │               └─ WireGuard → silnik CLI 10.66.0.1:8792 (danaco-system)
                 ├─ most przepisów → baza LEX (danaco-data)  ekancelaria-most-przepisy.service
                 └─ most instytucji → API danaco-data        ekancelaria-most-instytucje.service
             → api.e-kancelaria.app  (Cloudflare Worker lexai-worker, D1)
zbieracz statystyk co 15 min (danaco-statystyki-ekancelaria.timer, root)
obserwator indeksacji + strażnik stanu (danaco-data, czytają dziennik nginx przez SSH)
```

### 1.2. Inwentarz lokalizacji — LOKALIZACJA → TYP → ZAWARTOŚĆ → STATUS → REKOMENDACJA

| # | Lokalizacja | Typ | Zawartość | Status | Rekomendacja |
|---|---|---|---|---|---|
| 1 | `/srv/danaco/e-kancelaria/` | katalog główny projektu + repo Git `glowna` (4 commity) | mosty, zbieracz statystyk, wydania, dokumenty prac | **aktywny — produkcja** | zostaje katalogiem głównym (zgodny ze standardem `/srv/danaco/<projekt>`, jak `danaco-lex-pl`) |
| 2 | `/srv/danaco/e-kancelaria/budowa/e-kancelaria/` | repo Git `master` (128 commitów), źródła Next.js, `node_modules`, `.next` | kod aplikacji | **aktywny — źródło produkcji**, zagnieżdżone i wykluczone w `.gitignore` repo #1 | scalić do repo głównego jako `aplikacja/` z zachowaniem historii |
| 3 | `/srv/danaco/e-kancelaria/serwis/` | katalog wdrożeń | `current` → `releases/2026-09-07-p9-wejscia-prezentacja`, `prev`, 14 wydań (1,6 GB), `.env.production`, dzienniki | **aktywny — produkcja** | zostaje; retencja wydań: 3 ostatnie |
| 4 | `serwis/releases/live`, `serwis/releases/prev` | wydania z 29.07.2026 (era sprzed migracji) | stary build | **martwe** | usunąć |
| 5 | `serwis/releases/2026-09-04…2026-09-06-*` (9 szt.) | stare wydania | buildy | nieużywane | usunąć poza 3 ostatnimi |
| 6 | `serwis/most`, `most-przepisy`, `most-instytucje` | kod usług Python + `konfiguracja.env` | mosty | **aktywne** (systemd) | zostają; kod śledzony w repo głównym |
| 7 | `serwis/statystyki/`, `serwis/dzienniki/` | dane czasu wykonania | JSON statystyk, dzienniki usług AI | aktywne | zostają poza Git; `dzienniki` → `logi/` |
| 8 | `/srv/danaco/e-kancelaria/cli/most.log` | dziennik mostu | log | aktywny | przenieść do `logi/` (zmiana `MOST_DZIENNIK` + `ReadWritePaths`) |
| 9 | `/srv/danaco/e-kancelaria/cli-pakiet/dokumentacja/` | katalog | **pusty** | martwy | usunąć |
| 10 | `/srv/danaco/e-kancelaria/budowa/*.md, *.patch, *.sh`, `kopie-O6/*.log` | dokumenty prac, łaty, logi budowy | luźne pliki | archiwalne | przenieść do `dokumentacja/archiwum/` i `logi/budowa/` |
| 11 | `/srv/danaco/e-kancelaria/statystyki-zbieranie/zbieraj.py` | skrypt zbieracza | kod | aktywny (timer) | przenieść do `skrypty/` w repo głównym |
| 12 | `/srv/danaco/budowa-ekancelaria/e-kancelaria/.next/build` | **pozostałość** po starym katalogu źródeł | pusty szkielet builda (904 kB) | martwy; **nadal wskazywany jako źródło w PROCEDURA-WDROZENIA.md** | usunąć; poprawić procedurę |
| 13 | `/srv/_e-kancelaria-stare-20260907/` | stary katalog wdrożeń sprzed relokacji 07.09 | 9 wydań + `live`/`prev` (1,2 GB), **`.env.production` z sekretami**, mosty, statystyki; symlinki `current`/`prev` → nieistniejący `/srv/e-kancelaria` | martwy, **sekrety na dysku poza projektem** | usunąć po weryfikacji, że sekrety są aktualne w #3 |
| 14 | `/srv/_danaco-lex-stare-20260907/` | stary katalog innego projektu (danaco-lex.pl) | — | poza zakresem | zgłosić właścicielowi danaco-lex.pl |
| 15 | `/home/ubuntu/repozytoria/ekancelaria-konfiguracja.git` | **repo Git bare** (konfiguracja, silnik, monitoring, dokumentacja) | nginx, systemd, silnik `serwer.py`, prompty, monitoring, `wdroz.sh`, 20 dokumentów | **nieaktualne od 04.09**, rozjazd z produkcją (vhost −13 linii, jednostki, `most_przepisy.py` 42 linie) | scalić do repo głównego jako `infrastruktura/`; zsynchronizować ze stanem produkcji |
| 16 | `/home/ubuntu/naprawa-worker/lexai-worker/` | repo Git `master` (30 commitów) | źródła Cloudflare Worker `api.e-kancelaria.app` | **aktywne — produkcja Workera**, w katalogu domowym | scalić do repo głównego jako `worker/` |
| 17 | `/var/www/e-kancelaria-statyczne/` | zasoby serwowane przez nginx z pominięciem aplikacji | `apple-icon.png`, tła JPG/WebP, `CZYTAJ.txt` (wskazuje nieistniejące ścieżki) | aktywne | przenieść do `serwis/statyczne/`, zmienić `root`/`alias` w vhoście |
| 18 | `/etc/nginx/sites-available/e-kancelaria` (+ `conf.d/e-kancelaria-wspolne.conf`) | vhost | konfiguracja produkcyjna | aktywny | źródło prawdy w `infrastruktura/nginx/`, instalacja z repo |
| 19 | `/etc/nginx/kopie/e-kancelaria.*` (3), `sites-available/e-kancelaria.przed-silnikiem` | kopie vhosta | kopie | naruszają decyzję „zakaz kopii” z 07–08.09 | usunąć (treść jest w repo konfiguracji) |
| 20 | `/etc/systemd/system/e-kancelaria*.service`, `ekancelaria-most*.service`, `danaco-statystyki-ekancelaria.*` | jednostki systemd (6) | usługi | aktywne | źródło prawdy w `infrastruktura/systemd/` |
| 21 | `/root/kopie/naprawa-ekancelaria-20260901`, `…-20260902`, `env.production.przed-asystentem-…` | kopie z napraw 01–03.09 | oryginały zasobów, **stary plik env** | naruszają „zakaz kopii” | usunąć po akceptacji |
| 22 | `/srv/danaco/_propozycje-20260904/`, `/srv/danaco/_prace-w-toku/plan-prac.html`, `/home/ubuntu/plan prac.html` | dokumenty prac | propozycje zmian, plan | archiwalne, rozproszone | przenieść do `dokumentacja/archiwum/` |
| 23 | `/home/ubuntu/design.zip`, `danaco-lex*.zip`, `temida-hero2.jpeg`, `termida-hero.webp` | archiwa w katalogu domowym | materiały projektowe (przynależność częściowo do danaco-lex) | nieuporządkowane | przypisać do projektów; e-kancelaria → `dokumentacja/design/` |
| 24 | `/var/log/nginx/e-kancelaria.*` | dzienniki nginx | 7 dni retencji | aktywne | zostają (standard systemu); w `logi/` dowiązanie + zrzut dobowy Googlebota |
| 25 | `/etc/letsencrypt/live/e-kancelaria.app` | certyfikat | Let's Encrypt, odnawianie certbot | aktywny | bez zmian |
| 26 | danaco-system: `/opt/danaco/ekancelaria-silnik`, `/srv/danaco/ekancelaria-cli` | silnik CLI | wg dokumentacji | **niezweryfikowane** | potwierdzić pomiarem; źródła w `infrastruktura/silnik/` |
| 27 | danaco-data: lustro `e-kancelaria.git`, `/srv/danaco/monitoring-ekancelaria`, `/srv/danaco/pakiet-ekancelaria-cli`, `/srv/danaco/ekancelaria-indeksacja` | lustro, monitoring, pakiety przekazania | wg dokumentacji | **niezweryfikowane** — lustro prawdopodobnie nieaktualne | potwierdzić; lustro odtworzyć z repo głównego |
| 28 | `/srv/danaco/danaco-lex-pl/` | odrębny projekt danaco-lex.pl (własne repo) | — | poza zakresem, poprawnie wydzielony | bez zmian |

## 2. Aktualny stan repozytoriów (przypadek C — więcej niż jedno repozytorium)

| Repo | Gałęzie | Commity | Zakres dat | Zdalne | Stan roboczy | Pokrycie |
|---|---|---|---|---|---|---|
| R1 `/srv/danaco/e-kancelaria` | `glowna` | 4 | 07–08.09.2026 | brak | czysty | mosty, zbieracz, wskaźniki wydań, dokumenty prac |
| R2 `budowa/e-kancelaria` | `master` | 128 | 02.09–08.09.2026 | brak | czysty | 100% kodu aplikacji Next.js |
| R3 `ekancelaria-konfiguracja.git` (bare) | `master` | ~15 | do 04.09.2026 | brak | — | nginx, systemd, silnik, monitoring, dokumentacja |
| R4 `lexai-worker` | `master` | 30 | od 02.09.2026 | brak | czysty | 100% Workera Cloudflare |

Obserwacje:

- **Brak jakiegokolwiek zdalnego repozytorium** (`git remote -v` puste we wszystkich czterech).
  Jedyną kopią historii jest dysk `sdb` jednego hosta — przy decyzji „zakaz kopii” to pojedynczy
  punkt awarii całej historii projektu.
- **Historia niekompletna:** R2 zaczyna się commitem „Stan źródeł z 02.09.2026” — historia
  sprzed 02.09 (okres Vercel, z którego pochodzą adresy `?dpl=dpl_…` w GSC) nie istnieje.
- **Pokrycie się nie dubluje, lecz zazębia:** `most.py` i `most_przepisy.py` występują w R1
  (stan produkcyjny z 08.09) i w R3 (stan z 04.09) — R3 jest nieaktualny o 8 i 42 linie.
- **Zgodność z produkcją:** wydanie `current` (`2026-09-07-p9-wejscia-prezentacja`, BUILD_ID
  `e_dXED22IwF47AtUKdcPT`) zbudowane 07.09 23:15; ostatni commit R2 (`b1c4369`, 08.09 05:03)
  zapisano po budowie, drzewo robocze czyste. Próba znacznikowa: tekst dodany w `b1c4369`
  (`Webhook: brak WORKER_SECRET` w `src/app/api/stripe/webhook/route.ts`) **jest** w buildzie
  `current` i **nie ma** go w poprzednim wydaniu `2026-09-07-rozdzial-uslug` — produkcja zawiera
  zmiany z HEAD. To dowód częściowy (jeden znacznik, nie suma kontrolna drzewa); wydanie nie
  zapisuje SHA commitu — rekomendacja w planie (plik `WYDANIE` z SHA w każdym wydaniu).
- **Konwencje gałęzi niespójne:** `glowna` (R1) vs `master` (R2–R4).

## 3. Wykryte nieprawidłowości

| Kod | Nieprawidłowość | Waga |
|---|---|---|
| E0-01 | Cztery repozytoria jednego projektu, w tym zagnieżdżone (R2 w R1) i dwa w katalogu domowym (R3, R4) | wysoka |
| E0-02 | Brak zdalnego repozytorium i lustra na tym hoście; historia w jednym egzemplarzu | **krytyczna** |
| E0-03 | Stary katalog wdrożeń `/srv/_e-kancelaria-stare-20260907` z plikiem `.env.production` (sekrety) i martwymi symlinkami | wysoka |
| E0-04 | Dokumentacja wdrożeniowa (R3 `PROCEDURA-WDROZENIA.md`, `skrypty/wdroz.sh`, `CZYTAJ.txt`) wskazuje nieistniejące ścieżki `/srv/e-kancelaria/…` i `/srv/danaco/budowa-ekancelaria/…` | wysoka |
| E0-05 | Rozjazd konfiguracji: repo R3 ≠ produkcja (vhost, 2 jednostki, 2 mosty) | średnia |
| E0-06 | Pliki projektu poza katalogiem głównym: `/var/www/e-kancelaria-statyczne`, `/root/kopie/…`, `/home/ubuntu/…`, `/srv/danaco/_propozycje…`, `/srv/danaco/_prace-w-toku` | średnia |
| E0-07 | Kopie konfiguracji w `/etc/nginx/kopie` i `/root/kopie` sprzeczne z decyzją „zakaz kopii” | niska |
| E0-08 | 11 nieużywanych wydań (≈1,2 GB), w tym `live`/`prev` z 29.07 | niska |
| E0-09 | Dziennik mostu w `cli/most.log` w katalogu głównym; pusty `cli-pakiet/` | niska |
| E0-10 | Wydanie bez zapisanego SHA commitu — brak śladu „który kod działa na produkcji” | średnia |
| E0-11 | Monitoring indeksacji i strażnik żyją na innym hoście i czytają dziennik przez SSH; poza repozytorium projektu na tym hoście | średnia |

## 4. Plan reorganizacji i scalenia repozytoriów

**Repozytorium główne:** R1 `/srv/danaco/e-kancelaria` (gałąź `glowna`) — już jest w katalogu
głównym i ma właściwe wykluczenia sekretów. Pozostałe repozytoria wchodzą do niego jako
podkatalogi **z pełną historią** (technika `git subtree add` z historią — każdy commit źródłowy
zachowany, SHA źródeł zapisane w tagach `zrodlo/<repo>-<sha>`):

| Źródło | Cel w repo głównym | Metoda |
|---|---|---|
| R2 `budowa/e-kancelaria` | `aplikacja/` | `git subtree add --prefix=aplikacja <R2> master` |
| R4 `lexai-worker` | `worker/` | `git subtree add --prefix=worker <R4> master` |
| R3 `ekancelaria-konfiguracja.git` | `infrastruktura/` | `git subtree add --prefix=infrastruktura <R3> master`, potem commit synchronizujący ze stanem produkcji |
| pliki R1 (`serwis/most*`, `statystyki-zbieranie`) | `uslugi/most*`, `skrypty/statystyki/` | `git mv` + instalacja przez dowiązania lub krok wdrożenia |

Strategia gałęzi po scaleniu: `glowna` = stan produkcyjny (tylko zmiany po weryfikacji),
`zmiana/<opis>` dla prac, tag `wydanie/<data>-<nazwa>` przy każdym wydaniu, SHA w pliku
`serwis/releases/<wydanie>/WYDANIE`. Po scaleniu: lustro na danaco-data odtworzone z repo
głównego (`git push --mirror`), stare repozytoria usunięte dopiero po weryfikacji integralności.

## 5. Rekomendowana struktura docelowa

```
/srv/danaco/e-kancelaria/                 katalog główny = repozytorium główne (glowna)
├── aplikacja/                            źródła Next.js (dawne budowa/e-kancelaria, historia R2)
├── worker/                               Cloudflare Worker api.e-kancelaria.app (historia R4)
├── uslugi/                               most, most-przepisy, most-instytucje (kod)
├── infrastruktura/                       nginx, systemd, silnik, monitoring (historia R3)
├── skrypty/                              wdrożenie, statystyki, kontrole powdrożeniowe
├── dokumentacja/                         architektura, procedury, audyty (w tym audyt SEO), archiwum/
├── konfiguracja/                         wzory .env.wzor (bez sekretów)
├── serwis/            (poza Git)         releases/, current, prev, .env.production, statyczne/, statystyki/
├── logi/              (poza Git)         dzienniki mostów, budowy, zrzuty Googlebota
└── kopie/             (poza Git)         pusty do czasu zniesienia „zakazu kopii”
```

Ścieżki działającej produkcji (`serwis/current`, `serwis/.env.production`, `serwis/most/…`)
**nie zmieniają się** w pierwszym przebiegu — jednostki systemd i nginx pozostają zgodne.
Kod mostów przechodzi do `uslugi/`, a `serwis/most*` staje się katalogiem wdrożenia.

## 6. Ryzyka migracji

| Ryzyko | Skutek | Ograniczenie |
|---|---|---|
| Zmiana ścieżki działającej usługi | przestój witryny lub mostu | pierwszy przebieg nie zmienia ścieżek `serwis/*`; zmiany ścieżek osobno, z `systemctl` i kontrolą 200 |
| Scalenie przepisze SHA commitów | utrata odwołań do SHA w dokumentach | `subtree` zachowuje oryginalne commity; tagi `zrodlo/*` |
| Wyciek sekretu do Git przy przenoszeniu | kompromitacja kluczy | `.gitignore` P-2 + kontrola `git grep` na wzorce kluczy przed commitem |
| Usunięcie starego katalogu z jedynym egzemplarzem danych | utrata danych | przed usunięciem porównanie `diff -r` z `serwis/` i spis różnic |
| „Zakaz kopii” vs zabezpieczenie historii | brak kopii przy awarii dysku | kopia w postaci lustra Git na danaco-data (to replika repozytorium, nie kopia robocza) — wymaga decyzji Operatora |
| Brak dostępu do danaco-system/danaco-data z tej sesji | niepełny obraz | krok 0: pomiar na tych hostach przez Operatora albo dodanie klucza |

## 7. Plan zabezpieczenia danych

1. Przed scaleniem: `git fsck --full` na R1–R4, zapis SHA głów i liczby commitów.
2. Replika historii: `git push --mirror` każdego repo do lustra na danaco-data (decyzja Operatora
   wobec „zakazu kopii”; replika Git jest zgodna z zasadą „rolę kopii przejmuje historia repozytorium”).
3. Sekrety (`.env.production`, `konfiguracja.env`) nie wchodzą do Git; przed usunięciem starego
   katalogu — porównanie kluczy (tylko nazwy zmiennych) z plikami produkcyjnymi.
4. Po scaleniu: `git log --follow` na próbie 10 plików z każdego źródła, porównanie drzew
   `git diff <tag-zrodla> HEAD:<prefiks>` = puste.

## 8. Plan wykonania zmian (po akceptacji)

| Krok | Działanie | Kontrola | Odwracalność |
|---|---|---|---|
| 0 | Pomiar danaco-system i danaco-data (lustro, monitoring, silnik) | spis ścieżek | — |
| 1 | `fsck` + replika lustrzana R1–R4 | SHA głów zgodne w lustrze | pełna |
| 2 | Scalenie R2, R4, R3 do R1 (`subtree`), tagi `zrodlo/*` | diff drzew = pusty, liczba commitów | `git reset` do tagu |
| 3 | Synchronizacja `infrastruktura/` ze stanem produkcji (vhost, jednostki, mosty) | `diff` z `/etc` = pusty | pełna |
| 4 | Aktualizacja procedury wdrożenia i `wdroz.sh` na nowe ścieżki, plik `WYDANIE` z SHA | wydanie próbne na porcie 4001 | pełna |
| 5 | Przeniesienie `/var/www/e-kancelaria-statyczne` → `serwis/statyczne`, zmiana vhosta | `nginx -t`, 200 na 5 zasobach | przywrócenie vhosta z Git |
| 6 | Przeniesienie `cli/most.log` → `logi/`, zmiana jednostki mostu | `systemctl status`, zapis w logu | pełna |
| 7 | Usunięcie: `/srv/_e-kancelaria-stare-20260907`, `/srv/danaco/budowa-ekancelaria`, 11 wydań, `cli-pakiet/`, `/etc/nginx/kopie/e-kancelaria.*`, `/root/kopie/naprawa-ekancelaria-*` | spis różnic przed usunięciem | nieodwracalne — osobna zgoda |
| 8 | Usunięcie R2 (katalog `.git` w `budowa/`), R3, R4 po tygodniu stabilności | źródła budują się z `aplikacja/` | po replice |

---

Danaco Core CRS v1.0.0 / © Danaco Holding Group
