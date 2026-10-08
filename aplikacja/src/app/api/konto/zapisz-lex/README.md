# zapisz-lex

## Cel
Trasa `POST /api/konto/zapisz-lex`: serwer pobiera przepis albo orzeczenie z bazy LEX i zapisuje je w przestrzeni konta (notatka albo PDF) przez Workera.

## Kto korzysta
Komponent `ZapiszWPrzestrzeni`.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | agent | tak |
| `route.ts` | obsługa trasy | agent | tak |

## Sprzątanie
Plik usuwa się commitem razem z funkcją, której dotyczy.
