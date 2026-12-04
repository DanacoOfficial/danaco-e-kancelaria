---
name: ekancelaria-procedura-wdrozenia
description: >-
  Procedura wydania witryny e-kancelaria.app, konfiguracji serwera i Workera na danaco-kvm-gra2
  (układ /danaco-* po przeprowadzce z danaco-web, 15.09.2026). Kolejność kroków, kontrole
  powdrożeniowe i pułapki. Dokument obiegu wewnętrznego.
product: Danaco Core CRS
version: v0.2.0
date: 07.10.2026
mark: Danaco Core CRS
---
<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->

# Procedura wdrożenia

Od P11.7 (monorepo, 14.10.2026) projekt to `/srv/projects/danaco-e-kancelaria`, repozytorium
`danaco-e-kancelaria/repository`, a witrynę, usługi i engine wydaje silnik `danaco-managed-deploy --program`
(przepisy `deploy/<program>/`, opis `deploy/README.md`). Dawne ścieżki w dalszej części dokumentu: `aplikacja/` →
`apps/e-kancelaria/aplikacja/`, `worker/` → `apps/e-kancelaria/worker/`, `infrastruktura/<usługa>` →
`services/e-kancelaria/<usługa>` (generator PDF: `pdf-generator`), `infrastruktura/{monitoring,retencja,external-monitor}` i
`skrypty/` → `tools/e-kancelaria/…`, `infrastruktura/systemd` → `deploy/<program>/systemd` i `tools/e-kancelaria/systemd`,
`danaco-core-lexai-pro/` → `services/e-kancelaria/analysis/`, `danaco-core-lexarena/` → `services/e-kancelaria/lexarena/`.

## 1. Witryna (Next.js standalone)

Źródła: `apps/e-kancelaria/aplikacja` repozytorium. Wydania: `/srv/projects/danaco-e-kancelaria/releases/website/<data>-<skrót>`,
działające wskazuje dowiązanie `environments/production/website/current` (usługa `e-kancelaria`, 127.0.0.1:3000). Wydania są
tylko do odczytu (root); nigdy ich nie edytować.

```bash
P=/srv/projects/danaco-e-kancelaria
sudo danaco-managed-deploy --project $P --program website --stage staging                 # z main: kontrole, budowa, instancja próbna 127.0.0.1:4001
sudo danaco-managed-deploy --project $P --program website --stage production --release <wydanie>   # restart, czyszczenie Cloudflare, kontrola
sudo danaco-managed-deploy --project $P --program website --stage production --rollback   # powrót do poprzedniego udanego wydania
danaco-managed-deploy --project $P --program website --check                              # current zgodny z rejestrem
```

- Budowa (`deploy/website/steps/build`) idzie wyłącznie z zatwierdzonego commita (`git archive`); `npm ci` na **danaco-nexus**
  (pamięć `build/zaleznosci`), kontrole i `next build` na danaco-kvm-gra2 tym samym node co usługa; nieudana kontrola = brak wydania.
  Plik `WYDANIE` w wydaniu podaje commit, BUILD_ID i wynik kontroli.
- **Zmienne środowiska.** Usługa czyta `/etc/danaco/secrets/e-kancelaria-app/ekancelaria.env` w czasie działania. Zmienne `NEXT_PUBLIC_*`
  są wkompilowane w budowę — przepis przekazuje do budowy wyłącznie je, z tego samego pliku.
- **Pamięć podręczna ISR.** Wydanie jest tylko do odczytu (`ReadOnlyPaths`), a `experimental.isrFlushToDisk=false`.
  `.next/cache` w wydaniu to pusty punkt montowania: jednostka montuje `BindPaths=` z
  `environments/production/data/witryna/next-cache` (zapisywalne dla usługi; bez dowiązań w wydaniu).
- Po restarcie kontrola obejmuje m.in. `/`, `/przepisy/...`, `/sitemap-index.xml`, `/robots.txt`, `/apple-icon`, `/engine/stan`.
- **Pamięć Cloudflare (od 09.10.2026).** Reguła `ekancelaria_strony_prerenderowane` (faza `http_request_cache_settings`
  strefy e-kancelaria.app) trzyma na krawędzi strony apex bez rozszerzenia według `Cache-Control` z Next
  (`s-maxage`; bez nagłówka obejście, `private, no-store` nie trafia do pamięci). Poza regułą: host `login.`, `/api/`,
  `/engine/`, `/administracja`, `/_next/`, żądania RSC (nagłówki `rsc`, `next-router-*`, parametr `_rsc`) i ciasteczko
  `ek_session`. Przeglądarka dostaje nagłówki originu bez zmian. Każda aktywacja wydania na produkcji (`--stage production`,
  także `--rollback`) czyści pamięć hosta `e-kancelaria.app` przed kontrolą; nieudane czyszczenie cofa wydanie. Token:
  `DANACO_CF_TOKEN_PAMIECI_EKANCELARIA` w `/etc/danaco/secrets/api/cloudflare.env` na danaco-nexus (tylko ta strefa: Cache Purge,
  Cache Settings, Zone Read). Wyłączenie reguły: `PUT /zones/<strefa>/rulesets/phases/http_request_cache_settings/entrypoint`
  z `"rules": []`, potem czyszczenie hosta.

## 2. Konfiguracja serwera (systemd, Caddy)

Repozytorium jest źródłem prawdy dla jednostek i nakładek `.d`: programy (`deploy/<program>/systemd/`, instaluje je
`steps/activate` przy wydaniu) i narzędzia (`tools/e-kancelaria/systemd/`). Witryna Caddy (`e-kancelaria.caddy`) ma źródło
w danaco-config (`danaco-server-config/services/caddy/server/witryny/`, import wprost z repozytorium konfiguracji).

```bash
R=/srv/projects/danaco-e-kancelaria/repository
$R/tools/e-kancelaria/skrypty/instaluj-infrastrukture.sh               # różnice repozytorium -> /etc (narzędzia)
$R/tools/e-kancelaria/skrypty/instaluj-infrastrukture.sh --wykonaj     # instalacja, daemon-reload, włączenie timerów
```

Skrypt nie restartuje usług — wypisuje, które wymagają restartu. Po ręcznej zmianie w `/etc` przenieś ją do
repozytorium, inaczej następne wydanie albo instalacja ją cofnie.

Zasoby `apps/e-kancelaria/statyczne` (ikona, tła) Caddy serwuje z wydania witryny
(`environments/production/website/current/statyczne`), z pominięciem aplikacji.

Skrypt instaluje też `/usr/local/sbin/danaco-e-kancelaria-monitor.py` (monitor) i `/usr/local/sbin/danaco-e-kancelaria-retention.py`
(retencja plików serwera z `tools/e-kancelaria/retencja/retencja_ekancelaria.py`: wyniki, przebiegi i sprawy CRS,
transkrypty CLI, PDF — 30 dni, rotowane dzienniki Caddy — 90 dni; timer `danaco-e-kancelaria-retention.timer` o 03:40 UTC;
próba bez usuwania: `sudo python3 /usr/local/sbin/danaco-e-kancelaria-retention.py --szczegoly`; opis: `RETENCJA-DANYCH.md`).

**Serwer Caddy (wszystkie domeny serwera).** Od 07.10.2026 działa na koncie `caddy` (bez sudo, `ProtectSystem=strict`,
zapis tylko w `/var/lib/caddy` i `/danaco-server/danaco-services/logs`); opis w `/danaco-server/danaco-services/caddy/README.md`. Walidacja
konfiguracji zawsze jako to konto: `sudo -u caddy /danaco-server/danaco-services/caddy/app/caddy validate --config /etc/caddy/Caddyfile`,
potem `sudo systemctl reload danaco-caddy` (restart przerywa ruch na ok. 10 s). Witryna e-kancelaria.app przyjmuje
tylko połączenia z zakresów Cloudflare, sieci prywatnych i własnych adresów serwera (blok `@poza_cloudflare`): przy
wyłączeniu proxy Cloudflare dla apex blok trzeba usunąć, przy zmianie zakresów
(`https://api.cloudflare.com/client/v4/ips`) zaktualizować go razem z `trusted_proxies` w `/etc/caddy/Caddyfile`.

**Prawa do kodu (BEZ-5).** Wydania w `releases/` i `danaco-e-kancelaria/repository` nie mają zapisu dla
grupy `danaco-projekty` ani wpisów ACL innych kont; domyślny ACL katalogów (`g::r-x`) sprawia, że nowe pliki też nie
dostają zapisu grupy, nawet po `chmod g+w`. Skrypty wydań ustawiają `g=rX`. Przywrócenie dawnych praw:
`setfacl --restore=<plik acl-bez5-przed.txt z audytu infrastruktury z 07.10.2026>` (plus `chmod -R g+w`); plik nie leży dziś w
`materials/audyt-2026-10-07/` (katalog `infra-dodatek-20261007/` nie istnieje) — NIEZNANE, gdzie jest kopia; bez niej przywrócenie ACL nie jest możliwe.

## 3. Worker (api.e-kancelaria.app)

Źródła: `danaco-e-kancelaria/repository/apps/e-kancelaria/worker` (wdrożenie: `tools/e-kancelaria/skrypty/release-worker.sh`). Tryb analiz: `ENGINE_TRYB = "wylacznie"` (tylko Claude Code CLI; API Anthropic
nieaktywne). Wdrożenie wymaga tokenu Cloudflare z uprawnieniem Workers (na danaco-kvm-gra2 go nie ma; dostępny token
`DANACO_CF_API_TOKEN` obejmuje DNS strefy). Budowa i wdrożenie na danaco-nexus:

```bash
cd worker && npm ci && npx tsc --noEmit
CLOUDFLARE_API_TOKEN=<token Workers> CLOUDFLARE_ACCOUNT_ID=<konto> npx wrangler deploy
```

`wrangler deploy` nadpisuje zmienne jawne (`[vars]`), sekrety zostają. Blok `routes` jest wyłączony celowo.

## 4. Pułapki

1. Instancja próbna na 4001 to jednostka przejściowa `danaco-e-kancelaria-website-proba` (zatrzymanie: `sudo systemctl stop`), nie `pkill -f`.
2. Zmiana kontraktu Worker ↔ witryna idzie w dwóch krokach: najpierw strona luźniejsza, potem ściślejsza.
3. Zgodność wyrenderowanych stron nie dowodzi zgodności źródeł — trasy API nie generują HTML.
4. Kopii zapasowych e-kancelarii nie ma (decyzja właściciela); wycofanie = poprzednie wydanie w `releases/`.

## 5. Sprzątanie wydań

Silnik zostawia `KEEP_RELEASES` ostatnich wydań programu (`deploy/<program>/release.conf`) oraz wydania wskazywane przez
`current` i poprzednie udane każdego etapu; starsze przenosi do kosza.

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
