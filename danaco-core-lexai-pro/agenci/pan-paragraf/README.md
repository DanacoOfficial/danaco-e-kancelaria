# pan-paragraf — zestaw agenta „Pan Paragraf” (czat i wyszukiwarka)

## Cel
Prompty i ustawienia CLI awatara „Pan Paragraf” na e-kancelaria.app: pływający czat i panel boczny (tryb `czat`)
oraz omówienie wyników wyszukiwarki Danaco LEX i instytucji (tryb `wyszukiwanie`). Bieg: `/asystent` silnika 8792,
bez narzędzi, miejsce Code CLI `e-kancelaria/pan-paragraf` (dawniej `czat` i `wyszukiwanie`; jedna konfiguracja
modelu dla obu trybów). Tryby na przewodzie (`czat`, `wyszukiwanie`) bez zmian; prompt wybiera silnik po trybie.

## Kto korzysta
`silnik/serwer.py` (`uruchom_asystenta()`, `argumenty_agenta()`); właściciel przy redakcji promptów.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `prompt-czat.md` | prompt systemowy trybu `czat` (dawniej `agenci/czat/prompt-systemowy.md`) | właściciel | tak |
| `prompt-wyszukiwanie.md` | prompt systemowy trybu `wyszukiwanie` (dawniej `agenci/wyszukiwanie/prompt-systemowy.md`) | właściciel | tak |

Identyczne kopie promptów: `danaco-config/danaco-system-prompt-config/e-kancelaria/pan-paragraf/instrukcja-{czat,wyszukiwanie}.md`.

## Sprzątanie
Nic do sprzątania.
