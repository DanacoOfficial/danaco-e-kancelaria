# danaco-e-kancelaria/repository/apps — aplikacje projektu

## Cel
Katalog `apps/` monorepo `danaco-e-kancelaria`: aplikacje projektu (`apps/<produkt>/<aplikacja>`).

## Kto korzysta
Budowa wydania (`deploy/steps/build`), sesje rozwoju.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | Danaco Agent (pakiet uzupełnienia luk: README katalogów funkcjonalnych) | tak |
| `e-kancelaria/` | produkt `e-kancelaria`: `aplikacja/` (e-kancelaria.app), `statyczne/`, `worker/` | sesje rozwoju | tak |

## Sprzątanie
Zawartość zarządzana przez git; zmiany przez commit w repozytorium projektu. Pozycję spoza wykazu dopisuje ten, kto ją zakłada.
