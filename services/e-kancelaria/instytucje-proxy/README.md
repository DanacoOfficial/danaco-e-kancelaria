<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# services/e-kancelaria/instytucje-proxy — proxy repozytorium instytucji e-kancelaria.app (program wydań `services`)

## Cel
Reverse proxy z białą listą czynności (tylko odczyt), semaforem równoległości, limitami czasu i tokenem w nagłówku `X-Danaco-Instytucje-Token` między serwerem aplikacji (Next.js SSR) a API instytucji (127.0.0.1:8772). Nasłuch wyłącznie 127.0.0.1:3400. Dawniej `infrastruktura/most-instytucje/` (`most_instytucje.py`); nazwa według `plan-zmiany-nazw.md` E11g.

## Kto korzysta
Jednostka `danaco-e-kancelaria-instytucje-proxy.service` (sekrety w `/etc/danaco/secrets/e-kancelaria-app/ekancelaria-instytucje-proxy.env`), aplikacja (`INSTYTUCJE_PROXY_URL`, `src/lib/instytucje.ts`), monitor `ekancelaria-monitor`.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | admin | tak |
| `instytucje_proxy.py` | serwer proxy (biała lista, semafor, koperta JSON) | admin (repozytorium) | tak |
| `test_instytucje_proxy.py` | testy z mockiem API instytucji | admin (repozytorium) | tak |
| `konfiguracja.przyklad.env` | wzór zmiennych `PROXY_*` (bez wartości sekretów) | admin (repozytorium) | tak |

## Sprzątanie
Nic nie powstaje tu w czasie pracy; dziennik jednostki w journalu (`journalctl -u danaco-e-kancelaria-instytucje-proxy`). Pliki zmienia się wyłącznie przez repozytorium.
