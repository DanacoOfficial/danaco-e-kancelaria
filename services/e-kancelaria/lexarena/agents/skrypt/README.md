<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# skrypt — zestaw kroku skryptu przygotowawczego LexArena

## Cel
Prompt systemowy kroku skryptu przygotowawczego symulatora rozprawy LexArena (dziesięć pytań z sugerowanymi odpowiedziami i kierunki
orzecznicze). Bieg: `POST /skrypt` engine LexArena (port 8798), bez narzędzi; wynik to jeden obiekt JSON. Każdy kierunek orzeczniczy
ma opcjonalne pole `sygnatura` (tylko ze źródeł `ŹRÓDŁA Z LEX` albo pusty tekst); Worker (`normalizujSkrypt`) przenosi je do raportu.

## Kto korzysta
`engine/server.py` (`wykonaj_krok("skrypt", …)`); właściciel przy redakcji promptu.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `prompt-systemowy.md` | prompt systemowy (z `lexarena-skrypt` w LexAI Pro 1.1.6, zmieniony o pole `sygnatura` i zasadę źródeł) | właściciel | tak |

## Sprzątanie
Nic do sprzątania.
