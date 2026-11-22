<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# deploy — przepisy wydań programów e-kancelaria.app (P11.7, S-6 B)

## Cel
Cztery programy o rozłącznych cyklach wydań; każdy wydaje silnik z jednego commita repozytorium:

    sudo danaco-managed-deploy --project /srv/projects/danaco-e-kancelaria --program <program> --stage staging [--ref main]
    sudo danaco-managed-deploy --project … --program <program> --stage production --release <data>-<skrót>
    sudo danaco-managed-deploy --project … --program <program> --stage production --rollback [--release <wydanie>]
    danaco-managed-deploy --project … --program <program> --check

Wydanie: `releases/<program>/<data>-<skrót>` (tylko do odczytu, root:danaco-e-kancelaria), etap:
`environments/<etap>/<program>/current` → `../../../releases/<program>/<wydanie>` (jedyne dowiązania), rejestr i blokada:
`releases/<program>/rollback/`, podgląd dla Danaco Official: `previews/danaco-e-kancelaria-<program>/`.

| Program | Kod w wydaniu | Staging | Produkcja |
|---|---|---|---|
| `website` | standalone Next.js (`server.js`, `.next`, `public`), `statyczne/` dla Caddy | instancja próbna 127.0.0.1:4001 w `steps/check` (jednostka przejściowa, osobna pamięć ISR) | `e-kancelaria.service` (3000), `.next/cache` przez `BindPaths=` z `environments/production/data/witryna/next-cache`, czyszczenie pamięci Cloudflare w `steps/activate` |
| `services` | `services/e-kancelaria/{analysis-proxy,przepisy-proxy,instytucje-proxy,pdf-generator}` | składnia programów | 4 jednostki `danaco-e-kancelaria-*` (3100, 3200, 3400, 3500); restart przy bezczynnym engine 8792 |
| `analysis` | `services/e-kancelaria/analysis` (engine + plugin, `WYDANIE` obok `engine/`) | `danaco-e-kancelaria-analysis-service-staging` (8797) | `danaco-e-kancelaria-analysis-service` (8792); tylko wydanie z analizą kontrolną (`tools/e-kancelaria/skrypty/analysis-staging.sh`) |
| `lexarena` | `services/e-kancelaria/lexarena` | `danaco-e-kancelaria-lexarena-staging` (8799) | `danaco-e-kancelaria-lexarena` (8798) |

## Kto korzysta
Silnik wydań (`danaco-config/danaco-code-cli-config/deploy/danaco-project-release`), konto wydań (budowa, kontrola) i root
(aktywacja), Danaco Official (podgląd i zgoda na produkcję).

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | admin | tak |
| `<program>/release.conf` | etapy, jednostki etapów, porty i adresy kontroli (KLUCZ=wartość, plik czytany) | admin | tak |
| `<program>/steps/build` | budowa wydania z drzewa commita (konto wydań; kontrole i testy — nieudane = brak wydania) | admin | tak |
| `<program>/steps/activate` | aktywacja etapu (root): jednostki z `systemd/` jako pochodne „wygenerowane z …”, restart | admin | tak |
| `<program>/steps/check` | kontrola etapu (konto wydań); kod ≠ 0 = silnik wraca do poprzedniego wydania | admin | tak |
| `<program>/systemd/` | źródła jednostek programu (`@PROJECT_DIR@` = katalog projektu) i nakładek `.d` | admin | tak |
| `analysis/konfiguracja.przyklad.env`, `lexarena/konfiguracja.przyklad.env`, `lexarena/README.md` | wzory plików sekretów engine (`/etc/danaco/secrets/e-kancelaria-app/`) | admin | tak |
| `wspolne/kroki.sh` | funkcje wspólne kroków (instalacja jednostek, bezczynność engine, proces z wydania, plik WYDANIE) | admin | tak |

Jednostki narzędzi (monitor, retencja, Search Console, licznik Googlebota) nie są programem wydań:
`tools/e-kancelaria/systemd/`, instalacja `tools/e-kancelaria/skrypty/instaluj-infrastrukture.sh`. Witryna Caddy
(`e-kancelaria.caddy`) ma źródło w danaco-config (import z repozytorium konfiguracji).

## Sprzątanie
Stare wydania ponad `KEEP_RELEASES` silnik przenosi do kosza; jednostka usunięta z `systemd/` zostaje na serwerze do
ręcznego `systemctl disable` (silnik nie usuwa jednostek).
