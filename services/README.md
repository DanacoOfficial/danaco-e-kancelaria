# danaco-e-kancelaria/repository/services — usługi projektu

## Cel
Katalog `services/` monorepo `danaco-e-kancelaria`: usługi projektu (`services/<produkt>/<usługa>`) uruchamiane z wydania przez `environments/<etap>/current`.

## Kto korzysta
Jednostki systemd z `deploy/systemd`, budowa wydania.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | Danaco Agent (pakiet uzupełnienia luk: README katalogów funkcjonalnych) | tak |
| `e-kancelaria/` | produkt `e-kancelaria`: `analysis/` (Danaco Core LexAI Pro: engine analiz i plugin e-kancelaria.app (program wydań `analysis`)), `analysis-proxy/` (proxy analiz e-kancelaria.app (program wydań `services`)), `instytucje-proxy/` (proxy repozytorium instytucji e-kancelaria.app (program wydań `services`)), `lexarena/` (Danaco Core LexArena: engine symulatora rozprawy e-kancelaria.app (program wydań `lexarena`)), `pdf-generator/`, `przepisy-proxy/` (proxy przepisów (baza LEX) e-kancelaria.app (program wydań `services`)) | sesje rozwoju | tak |

## Sprzątanie
Zawartość zarządzana przez git; zmiany przez commit w repozytorium projektu. Pozycję spoza wykazu dopisuje ten, kto ją zakłada.
