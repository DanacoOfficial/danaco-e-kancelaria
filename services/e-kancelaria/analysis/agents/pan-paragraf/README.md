<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# pan-paragraf — zestaw agenta „Pan Paragraf” (czat i wyszukiwarka)

## Cel
Prompty i ustawienia CLI awatara „Pan Paragraf” na e-kancelaria.app: pływający czat i panel boczny (tryb `czat`)
oraz omówienie wyników wyszukiwarki Danaco LEX i instytucji (tryb `wyszukiwanie`). Bieg: `/asystent` engine 8792,
bez narzędzi, config Code CLI `e-kancelaria/pan-paragraf` (dawniej `czat` i `wyszukiwanie`; jedna konfiguracja
modelu dla obu trybów). Tryby na przewodzie (`czat`, `wyszukiwanie`) bez zmian; prompt wybiera engine po trybie.

## Kto korzysta
`engine/server.py` (`uruchom_asystenta()`, `argumenty_agenta()`); właściciel przy redakcji promptów.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `prompt-czat.md` | prompt systemowy trybu `czat` (dawniej `agents/czat/prompt-systemowy.md`) | właściciel | tak |
| `prompt-wyszukiwanie.md` | prompt systemowy trybu `wyszukiwanie` (dawniej `agents/wyszukiwanie/prompt-systemowy.md`) | właściciel | tak |

Identyczne kopie promptów: `danaco-config/danaco-system-prompt-config/e-kancelaria/pan-paragraf/instrukcja-{czat,wyszukiwanie}.md`.

## Sprzątanie
Nic do sprzątania.
