---
name: ekancelaria-procedura-wdrozenia
description: >-
  Procedura wydania witryny e-kancelaria.app, konfiguracji serwera i Workera na danaco-server
  (układ /danaco-* po przeprowadzce z danaco-web, 15.09.2026). Kolejność kroków, kontrole
  powdrożeniowe i pułapki. Dokument obiegu wewnętrznego.
product: Danaco Core CRS
version: v0.2.0
date: 07.10.2026
mark: Danaco Core CRS
---

# Procedura wdrożenia

## 1. Witryna (Next.js standalone)

Źródła: `/danaco-server/danaco-projects/e-kancelaria-app/repositories/aplikacja/aplikacja`. Wydania:
`/danaco-server/danaco-projects/e-kancelaria-app/releases/e-kancelaria/<data>-<nazwa>`, działające wskazuje dowiązanie `releases/e-kancelaria/current`
(usługa `e-kancelaria`, 127.0.0.1:3000). Nigdy nie edytować plików w katalogach wydań.

Na danaco-server nie ma `node_modules` — budowa (npm ci, tsc, vitest, next build) idzie na **danaco-nexus**.
Skrypt robi to sam przez SSH:

```bash
R=/danaco-server/danaco-projects/e-kancelaria-app/repositories/aplikacja
$R/skrypty/release-website.sh                         # podgląd kroków, niczego nie zmienia
$R/skrypty/release-website.sh --test-run <nazwa>         # wydanie w releases/ + instancja próbna 127.0.0.1:4001
$R/skrypty/release-website.sh --przelacz <katalog>    # przełączenie current na gotowe wydanie (także wycofanie)
$R/skrypty/release-website.sh --wykonaj <nazwa>       # budowa, przełączenie, restart, kontrola
```

- `--wykonaj` odmawia, gdy `aplikacja/` ma niezapisane zmiany; plik `WYDANIE` w wydaniu podaje commit.
- **Zmienne środowiska.** Usługa czyta `/etc/danaco/secrets/e-kancelaria-app/ekancelaria.env` w czasie działania. Zmienne `NEXT_PUBLIC_*`
  są wkompilowane w budowę — skrypt przekazuje do budowy wyłącznie je, z tego samego pliku.
- **Pamięć podręczna ISR.** Wydanie jest tylko do odczytu (`ReadOnlyPaths`), a `experimental.isrFlushToDisk=false`.
  `.next/cache` w wydaniu jest dowiązaniem do `/var/lib/ekancelaria/next-cache` (zapisywalne dla usługi).
- Po restarcie kontrola obejmuje m.in. `/`, `/przepisy/...`, `/sitemap-index.xml`, `/robots.txt`, `/apple-icon`, `/engine/stan`.
- **Pamięć Cloudflare (od 09.10.2026).** Reguła `ekancelaria_strony_prerenderowane` (faza `http_request_cache_settings`
  strefy e-kancelaria.app) trzyma na krawędzi strony apex bez rozszerzenia według `Cache-Control` z Next
  (`s-maxage`; bez nagłówka obejście, `private, no-store` nie trafia do pamięci). Poza regułą: host `login.`, `/api/`,
  `/engine/`, `/administracja`, `/_next/`, żądania RSC (nagłówki `rsc`, `next-router-*`, parametr `_rsc`) i ciasteczko
  `ek_session`. Przeglądarka dostaje nagłówki originu bez zmian. Każde przełączenie wydania (`--wykonaj`, `--przelacz`,
  `--rollback`) czyści pamięć hosta `e-kancelaria.app` przed kontrolą; nieudane czyszczenie cofa wydanie. Token:
  `DANACO_CF_TOKEN_PAMIECI_EKANCELARIA` w `/etc/danaco/secrets/api/cloudflare.env` na danaco-nexus (tylko ta strefa: Cache Purge,
  Cache Settings, Zone Read). Wyłączenie reguły: `PUT /zones/<strefa>/rulesets/phases/http_request_cache_settings/entrypoint`
  z `"rules": []`, potem czyszczenie hosta.

## 2. Konfiguracja serwera (systemd, Caddy)

Repozytorium jest źródłem prawdy dla jednostek i nakładek `.d` (`infrastruktura/systemd/`) oraz witryny Caddy
(`infrastruktura/caddy/e-kancelaria.caddy` → `/etc/caddy/witryny/`).

```bash
$R/skrypty/instaluj-infrastrukture.sh               # różnice repozytorium -> /etc
$R/skrypty/instaluj-infrastrukture.sh --wykonaj     # kopia *.przed-RRRRMMDD, instalacja, daemon-reload, reload Caddy
```

Skrypt nie restartuje usług — wypisuje, które wymagają restartu. Po ręcznej zmianie w `/etc` przenieś ją do
repozytorium (`cp` do `infrastruktura/...`), inaczej następna instalacja ją cofnie.

Zasoby `infrastruktura/statyczne` (ikona, tła) Caddy serwuje wprost z repozytorium, z pominięciem aplikacji.

Skrypt instaluje też `/usr/local/sbin/danaco-e-kancelaria-monitor.py` (monitor) i `/usr/local/sbin/danaco-e-kancelaria-retention.py`
(retencja plików serwera z `infrastruktura/retencja/retencja_ekancelaria.py`: wyniki, przebiegi i sprawy CRS,
transkrypty CLI, PDF — 30 dni, rotowane dzienniki Caddy — 90 dni; timer `danaco-e-kancelaria-retention.timer` o 03:40 UTC;
próba bez usuwania: `sudo python3 /usr/local/sbin/danaco-e-kancelaria-retention.py --szczegoly`; opis: `RETENCJA-DANYCH.md`).

**Brama Caddy (wszystkie domeny serwera).** Od 07.10.2026 działa na koncie `caddy` (bez sudo, `ProtectSystem=strict`,
zapis tylko w `/var/lib/caddy` i `/danaco-server/danaco-services/logs`); opis w `/danaco-server/danaco-services/caddy/README.md`. Walidacja
konfiguracji zawsze jako to konto: `sudo -u caddy /danaco-server/danaco-services/caddy/app/caddy validate --config /etc/caddy/Caddyfile`,
potem `sudo systemctl reload danaco-caddy` (restart przerywa ruch na ok. 10 s). Witryna e-kancelaria.app przyjmuje
tylko połączenia z zakresów Cloudflare, sieci prywatnych i własnych adresów serwera (blok `@poza_cloudflare`): przy
wyłączeniu proxy Cloudflare dla apex blok trzeba usunąć, przy zmianie zakresów
(`https://api.cloudflare.com/client/v4/ips`) zaktualizować go razem z `trusted_proxies` w `/etc/caddy/Caddyfile`.

**Prawa do kodu (BEZ-5).** Wydania w `releases/` i `repositories/aplikacja` nie mają zapisu dla
grupy `danaco-projekty` ani wpisów ACL innych kont; domyślny ACL katalogów (`g::r-x`) sprawia, że nowe pliki też nie
dostają zapisu grupy, nawet po `chmod g+w`. Skrypty wydań ustawiają `g=rX`. Przywrócenie dawnych praw:
`setfacl --restore=<plik acl-bez5-przed.txt z audytu infrastruktury z 07.10.2026>` (plus `chmod -R g+w`); plik nie leży dziś w
`materials/audyt-2026-10-07/` (katalog `infra-dodatek-20261007/` nie istnieje) — NIEZNANE, gdzie jest kopia; bez niej przywrócenie ACL nie jest możliwe.

## 3. Worker (api.e-kancelaria.app)

Źródła: `repositories/aplikacja/worker`. Tryb analiz: `ENGINE_TRYB = "wylacznie"` (tylko Claude Code CLI; API Anthropic
nieaktywne). Wdrożenie wymaga tokenu Cloudflare z uprawnieniem Workers (na danaco-server go nie ma; dostępny token
`DANACO_CF_API_TOKEN` obejmuje DNS strefy). Budowa i wdrożenie na danaco-nexus:

```bash
cd worker && npm ci && npx tsc --noEmit
CLOUDFLARE_API_TOKEN=<token Workers> CLOUDFLARE_ACCOUNT_ID=<konto> npx wrangler deploy
```

`wrangler deploy` nadpisuje zmienne jawne (`[vars]`), sekrety zostają. Blok `routes` jest wyłączony celowo.

## 4. Pułapki

1. Instancję próbną na 4001 zatrzymuj po porcie (`sudo fuser -k 4001/tcp`), nie `pkill -f`.
2. Zmiana kontraktu Worker ↔ witryna idzie w dwóch krokach: najpierw strona luźniejsza, potem ściślejsza.
3. Zgodność wyrenderowanych stron nie dowodzi zgodności źródeł — trasy API nie generują HTML.
4. Kopii zapasowych e-kancelarii nie ma (decyzja właściciela); wycofanie = poprzednie wydanie w `releases/`.

## 5. Sprzątanie wydań

Zostaje działające wydanie i jedno poprzednie; starsze usuwa się (do kosza) po wdrożeniu nowego.

*Danaco Core CRS v0.2.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — Dariusz Naharnowicz*

## Dane do pisma i nagłówek sprawy (gałąź dane-sprawy, 07.10.2026) — kolejność wdrożenia

Zmiana obejmuje engine (`wynik.sprawa` w każdym pakiecie), Worker (kolumny `cases.dane_pisma`, `cases.dane_pisma_at`),
generator PDF (komparycja i metryka z nagłówka sprawy i danych klienta) oraz witrynę (formularz w kreatorze i na stronie
wyniku, trasa `POST /api/dokumenty/usun`). Każdy krok jest wstecznie zgodny z poprzednim stanem pozostałych, więc kolejność
chroni przed 404/500, nie przed utratą danych:

1. **Migracja D1** (danaco-nexus): `wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-07-dane-pisma.sql`.
   Addytywna; wycofanie: D1 Time Travel.
2. **Generator PDF**: `skrypty/release-services.sh` (restart `ekancelaria-pdf-generator`). Stary generator ignoruje `dane_pisma`.
3. **Engine**: restart `ekancelaria-analysis-service` wyłącznie przy `w_toku: 0` (`curl 127.0.0.1:8792/stan`). Stary engine ignoruje `dane_stron`
   i nie zwraca `sprawa` — generator czyta wtedy sąd, sygnaturę i wartość sporu z treści analizy.
4. **Worker**: `skrypty/release-worker.sh` (po migracji; bez niej `POST /cases` kończy się błędem kolumny).
5. **Witryna**: `skrypty/release-website.sh --wykonaj <nazwa>` (po Workerze; formularz woła `POST /cases/:id/dane-pisma`).
   Środowisko witryny musi mieć `WORKER_SECRET` (trasa `/api/dokumenty/usun` odrzuca żądania bez niego).

Kontrola po wdrożeniu: nowa sprawa z danymi w kreatorze → w D1 `dane_pisma` wypełnione (bez wypisywania wartości),
PDF pisma ma imię, adres i sygnaturę w komparycji, `_meta.sprawa_odrzucone` w wyniku engine pokazuje, co kontrola materiału klienta
usunęła z nagłówka. Polityka prywatności obowiązuje od 08.10.2026 (`WERSJE_DOKUMENTOW.prywatnosc`).
