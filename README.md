# repositories/aplikacja (e-kancelaria.app)

## Cel
Jedno repozytorium projektu e-kancelaria.app (GitHub `DanacoGroup/danaco-e-kancelaria`, gałąź `main`): witryna, Worker
Cloudflare, engine analiz Danaco Core LexAI Pro, infrastruktura usług na danaco-server i skrypty wydań.

## Kto korzysta
Właściciel, konta admin i agent (praca nad kodem), skrypty wydań w `skrypty/` (budują wyłącznie z zatwierdzonego commita).

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | admin | tak |
| `CLAUDE.md` | instrukcja systemowa Danaco Core LexAI Pro dla sesji Claude w repozytorium | właściciel | tak |
| `aplikacja/` | witryna Next.js (strony, trasy `/api`, kreator, płatności Stripe, dokumenty PDF) | admin, agenci | tak |
| `worker/` | Worker Cloudflare `lexai-worker` (D1, R2): sprawy, płatności, konta, produkty, retencja | admin, agenci | tak |
| `danaco-core-lexai-pro/` | engine analiz (`engine/`) i plugin Danaco Core CRS; własny cykl wydań (`skrypty/release-danaco-core-lexai-pro.sh`) | admin, agenci | tak |
| `infrastruktura/` | proxy (3100, 3200, 3400), generator PDF (3500), monitoring, retencja, systemd, Caddy | admin, agenci | tak |
| `skrypty/` | wydania witryny, Workera i engine, rollback points (`../../releases/e-kancelaria/rollback/`), instalacja infrastruktury, kontrole SEO i Search Console (klucze z `/etc/danaco/secrets/api/` na danaco-nexus), zgłoszenia Indexing API | admin | tak |
| `.github/` | konfiguracja GitHub (kontrole) | admin | tak |
| `.claude/worktrees/` | kopie robocze git (`git worktree`) agentów i sesji, także innych projektów; nie śledzone, usuwa je `git worktree remove` po scaleniu | agenci, koordynator | nie |

## Sprzątanie
Bez plików roboczych w repozytorium; budowy i kopie robocze żyją w `../../build/`. Zbędne pliki usuwa się commitem.
