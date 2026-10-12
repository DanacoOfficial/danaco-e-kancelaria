# ocena — zestaw kroku oceny LexArena

## Cel
Prompt systemowy kroku oceny sesji symulatora rozprawy LexArena (raport: scoring, ryzyka, spójność, ton, rekomendacje).
Bieg: `POST /ocena` silnika LexArena (port 8798), bez narzędzi; wynik to jeden obiekt JSON. Sygnatury orzeczeń tylko ze źródeł
(`ŹRÓDŁA Z LEX`); sygnatura spoza źródeł jest wycinana przez `silnik/walidacja_zrodel.py`.

## Kto korzysta
`silnik/serwer.py` (`wykonaj_krok("ocena", …)`); właściciel przy redakcji promptu.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `prompt-systemowy.md` | prompt systemowy (z `lexarena-ocena` w LexAI Pro 1.1.6, zmieniony o zasadę źródeł sygnatur) | właściciel | tak |

## Sprzątanie
Nic do sprzątania.
