<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.png">
  <img src=".github/assets/banner.png" alt="e-kancelaria.app" width="100%">
</picture>
</p>

> **About.** Danaco e-Kancelaria: the e-kancelaria.app application — Next.js website, Cloudflare Worker, Danaco Core LexAI Pro engine and infrastructure. Part of [Danaco Official](https://github.com/DanacoOfficial), owned by Danaco Holding Group sp. z o.o. The documentation below is written in Polish.

# danaco-e-kancelaria/repository (e-kancelaria.app)

## Cel
Jedno repozytorium projektu e-kancelaria.app (GitHub `DanacoGroup/danaco-e-kancelaria`, gałąź `main`) w układzie monorepo
(P11.7): witryna i Worker Cloudflare, usługi na danaco-kvm-gra2 (proxy, generator PDF, engine LexAI Pro i LexArena),
przepisy wydań silnikiem `danaco-managed-deploy --program` i narzędzia serwera.

## Kto korzysta
Danaco Official, konta danaco-official i danaco-breakglass (praca nad kodem), silnik wydań (`deploy/<program>/` z wydawanego commita), jednostki
narzędzi (`tools/e-kancelaria/systemd`).

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | admin | tak |
| `apps/e-kancelaria/aplikacja/` | witryna Next.js (strony, trasy `/api`, kreator, płatności Stripe, dokumenty PDF) | admin, agenci | tak |
| `apps/e-kancelaria/worker/` | Worker Cloudflare `lexai-worker` (D1, R2): sprawy, płatności, konta, produkty, retencja; wdrożenie `tools/e-kancelaria/skrypty/release-worker.sh` | admin, agenci | tak |
| `apps/e-kancelaria/statyczne/` | zasoby serwowane przez Caddy z pominięciem aplikacji (z wydania witryny) | admin | tak |
| `services/e-kancelaria/analysis-proxy/`, `przepisy-proxy/`, `instytucje-proxy/`, `pdf-generator/` | proxy analiz (3100), przepisów (3200), instytucji (3400), generator PDF (3500) — program `services` | admin, agenci | tak |
| `services/e-kancelaria/analysis/` | Danaco Core LexAI Pro: engine analiz (`engine/`) i plugin Danaco Core CRS — program `analysis` | admin, agenci | tak |
| `services/e-kancelaria/lexarena/` | Danaco Core LexArena: engine sesji LexArena — program `lexarena` | admin, agenci | tak |
| `deploy/` | przepisy wydań programów `website`, `services`, `analysis`, `lexarena` (opis `deploy/README.md`) | admin | tak |
| `tools/e-kancelaria/` | narzędzia serwera: monitor, retencja, monitoring zewnętrzny (nexus), logrotate, jednostki narzędzi, skrypty (Worker, SEO i Search Console, próby staging LexAI Pro, rollback points) | admin | tak |
| `docs/` | dokumentacja projektu (architektura, niezawodność, procedura wdrożenia, retencja, zmiana nazw 10.2026) | admin | tak |
| `.github/` | kontrole GitHub (kontrole jakości witryny, testy LexAI Pro) | admin | tak |

Kopie robocze git (`git worktree`) agentów i sesji leżą poza repozytorium w `../worktrees/` (do P11.7 `.claude/worktrees/`).

## Sprzątanie
Bez plików roboczych w repozytorium; budowy, pamięć zależności i rollback points żyją w `../../build/`, wydania w
`../../releases/<program>/`. Zbędne pliki usuwa się commitem.
