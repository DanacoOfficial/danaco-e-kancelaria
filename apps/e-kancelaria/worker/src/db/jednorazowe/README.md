# jednorazowe

## Cel
Jednorazowe instrukcje SQL dla bazy D1 `lexai-db`, wykonywane ręcznie przy wydaniu. To nie są migracje schematu:
zmieniają dane (porządki po audycie, konta właściciela) i nie wchodzą do kontroli `schema.sql`.

## Kto korzysta
Koordynator wydania (`wrangler d1 execute lexai-db --remote --file=…`); polecenie wykonania jest w nagłówku każdego pliku.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | agent | tak |
| `2026-10-07-usun-sprawe-testowa-db160e60.sql` | usunięcie nieopłaconej sprawy testowej z audytu 07.10.2026 | agent | tak |
| `2026-10-09-konta-wlasciciela.sql` | dwa konta właściciela z planem przyznanym (Kancelaria/100 i Premium/20), idempotentny; po migracji `2026-10-09-plany-przyznane.sql` | agent | tak |

## Sprzątanie
Pliki zostają w historii repozytorium jako zapis wykonanych zmian danych; usuwa się je commitem, gdy przestaną być potrzebne.
