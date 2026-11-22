<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# runda — zestaw kroku rundy LexArena

## Cel
Prompt systemowy rundy symulatora rozprawy LexArena (pytanie sędziego i zarzut pełnomocnika przeciwnika). Bieg: `POST /runda`
engine LexArena (port 8798), bez narzędzi. Od 1.0.0 sygnatury i tezy orzeczeń wolno powoływać wyłącznie z sekcji `ŹRÓDŁA Z LEX`,
a model nie powtarza pytań z listy `PYTANIA, KTÓRE JUŻ PADŁY` i trzyma się etapu ze `STAN SESJI`.

## Kto korzysta
`engine/server.py` (`wykonaj_krok("runda", …)`); właściciel przy redakcji promptu.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `prompt-systemowy.md` | prompt systemowy (z `lexarena-runda` w LexAI Pro 1.1.6, zmieniony o zasady źródeł, listy pytań i etapu) | właściciel | tak |

## Sprzątanie
Nic do sprzątania.
