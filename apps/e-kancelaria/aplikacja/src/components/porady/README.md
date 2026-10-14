# components/porady — komponenty poradników zapisanych jako dane

## Cel
Szablon poradnika sprawy, którego treść jest w `src/data/tresci/poradniki.ts` (część A: problem). Części B i C (jak przygotować pismo, wzór) dokłada `components/wzory/PismoWPoradniku.tsx`.

## Kto korzysta
Strony `/porady/<sprawa>` zapisane jako dane (dziś `spadek-krok-po-kroku`).

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `PoradnikZRejestru.tsx` | nagłówek, krótka odpowiedź, sekcje, części B i C, miasta, FAQ, zastrzeżenie; dane strukturalne Article, FAQPage, BreadcrumbList | agenci | tak |
| `README.md` | ten opis | agenci | tak |

## Sprzątanie
Nie dotyczy: kod w repozytorium.
