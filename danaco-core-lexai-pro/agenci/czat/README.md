# czat — zestaw agenta „Pan Paragraf”

## Cel
Prompt systemowy i ustawienia CLI asystenta czatu na każdej stronie e-kancelaria.app (ikona czatu i panel
boczny). Bieg: `/asystent` silnika 8792, tryb `czat`, bez narzędzi.

## Kto korzysta
`silnik/serwer.py`, `uruchom_asystenta()`; właściciel przy redakcji promptu.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `prompt-systemowy.md` | prompt systemowy agenta (dawniej `silnik/prompt-asystent.md`, treść bez zmian) | właściciel | tak |
| `ustawienia.json` | ustawienia Claude Code biegu (`--settings`) | admin | tak |

## Sprzątanie
Nic do sprzątania.
