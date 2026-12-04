<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# services/e-kancelaria/analysis-proxy — proxy analiz e-kancelaria.app (program wydań `services`)

## Cel
Proxy HTTP z podpisem HMAC-SHA256 między wywołującym (Worker, aplikacja) a usługą analiz `ekancelaria-analysis-service` (engine Claude Code CLI). Nasłuch 127.0.0.1:3100 (publicznie przez Caddy `/engine/*`), wyjście wyłącznie na adres tunelu WireGuard. Dawniej `infrastruktura/most/` (`most.py`); nazwa według `plan-zmiany-nazw.md` E11g.

## Kto korzysta
Jednostka `danaco-e-kancelaria-analysis-proxy.service` (uruchamia `analysis_proxy.py` z tego katalogu, sekrety w `/etc/danaco/secrets/e-kancelaria-app/ekancelaria-analysis-proxy.env`), monitor `ekancelaria-monitor`, kontrole wydania `deploy/website/steps/build` i `.github/workflows/kontrole.yml`.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | admin | tak |
| `analysis_proxy.py` | serwer proxy (HMAC, przekazanie do engine, oddzwonienie do Workera) | admin (repozytorium) | tak |
| `test_analysis_proxy.py` | testy kontraktowe bez sieci zewnętrznej | admin (repozytorium) | tak |
| `konfiguracja.przyklad.env` | wzór zmiennych `PROXY_*` (bez wartości sekretów) | admin (repozytorium) | tak |

## Sprzątanie
Nic nie powstaje tu w czasie pracy: stan i dzienniki proxy leżą w `environments/production/data/analysis-proxy` i `/danaco-server/danaco-services/logs/danaco-e-kancelaria/production/proxy/`. Pliki zmienia się wyłącznie przez repozytorium.
