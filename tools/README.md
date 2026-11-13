# danaco-e-kancelaria/repository/tools — narzędzia pracy z projektem

## Cel
Katalog `tools/` monorepo `danaco-e-kancelaria`: narzędzia pracy z projektem (skrypty administracyjne, budowy, kopii, kontroli), nie są częścią wydania usług.

## Kto korzysta
Sesje Danaco Agent i administrator.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | Danaco Agent (pakiet uzupełnienia luk: README katalogów funkcjonalnych) | tak |
| `e-kancelaria/` | produkt `e-kancelaria`: `external-monitor/` (monitoring zewnętrzny e-kancelaria.app (z danaco-nexus)), `logrotate/`, `monitoring/` (tools/e-kancelaria/monitoring), `retencja/`, `skrypty/`, `systemd/`, `wyslij-odsylacz-logowania.sh` | sesje rozwoju | tak |

## Sprzątanie
Zawartość zarządzana przez git; zmiany przez commit w repozytorium projektu. Pozycję spoza wykazu dopisuje ten, kto ją zakłada.
