# agenci — zestawy agentów AI silnika e-kancelaria.app

## Cel
Każdy agent AI platformy, którego obsługuje silnik 8792, ma tu własny, kompletny zestaw: prompt systemowy
(zastępuje fabryczny prompt Claude Code przełącznikiem `--system-prompt-file`) i ustawienia CLI
(`--settings`). Bieg agenta ładuje wyłącznie swój zestaw; piaskownica `bwrap` montuje tylko katalog tego
zestawu, zasłania zarządzaną konfigurację serwera (`/etc/claude-code`), a konfiguracja CLI biegu jest ulotna.
Podmiana treści agenta to zmiana jednego pliku w jego katalogu.

## Kto korzysta
- `silnik/serwer.py` (`ZESTAWY_AGENTOW`, `argumenty_zestawu`, `polecenie_w_piaskownicy`).
- Właściciel: redakcja promptów i tożsamości agentów (pliki `prompt-systemowy.md`, `dopisek*.md`).
- `silnik/proba_kontekstu.py` i `silnik/test_izolacja_agentow.py`: kontrola, że kontekst agenta nie zawiera treści spoza zestawu.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `czat/` | agent A „Pan Paragraf”: pływający czat i panel boczny (`/asystent`, tryb `czat`) | właściciel | tak |
| `wyszukiwanie/` | agent B: omówienie wyników wyszukiwarki Danaco LEX (`/asystent`, tryb `wyszukiwanie`) | właściciel | tak |
| `analiza/` | agent D: płatna analiza sprawy Danaco LexAI Pro z wtyczką Danaco Core CRS (`/analiza`) | właściciel | tak |
| `lexarena-runda/` | agent E: runda symulatora rozprawy LexArena | właściciel | tak |
| `lexarena-ocena/` | agent E: ocena sesji LexArena | właściciel | tak |
| `lexarena-skrypt/` | agent E: skrypt przygotowawczy LexArena | właściciel | tak |

Pliki każdego zestawu:

| Plik | Rola |
|---|---|
| `prompt-systemowy.md` | prompt systemowy agenta (tożsamość i zasady) |
| `ustawienia.json` | ustawienia Claude Code biegu (`--settings`): wyłączenie skilli wbudowanych, pamięci, instrukcji git, atrybucji, konektorów claude.ai; język odpowiedzi |
| `dopisek.md`, `dopisek-pismo.md` | tylko `analiza/`: dopisek systemowy (`--append-system-prompt`) bez pisma i z pismem |
| `README.md` | opis zestawu |

Agent C (rozmowa z bazą Danaco LEX) działa w silniku 8793 repozytorium `danaco-lex-pl` i nie ma tu zestawu.

## Sprzątanie
Nic do sprzątania. Nowy agent silnika dostaje nowy katalog z tymi samymi plikami i wpis w `ZESTAWY_AGENTOW`.
