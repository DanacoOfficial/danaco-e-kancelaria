<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# agenci — zestawy agentów AI engine e-kancelaria.app

## Cel
Każdy agent AI platformy, którego obsługuje engine 8792 (LexAI Pro), ma tu własny zestaw: prompt systemowy
(zastępuje fabryczny prompt Claude Code przełącznikiem `--system-prompt-file`). Model, wysiłek, narzędzia, tryb
uprawnień, ustawienia CLI (`--settings`) i zmienne środowiska agenta pochodzą z jego config Code CLI
`e-kancelaria/<agent>` (`lexaipro`, `pan-paragraf`) w `danaco-config` (`danaco-code-cli command`). Bieg agenta ładuje wyłącznie swój zestaw
i swój config; sandbox `bwrap` montuje tylko katalog tego zestawu i katalog config (tylko do odczytu), zasłania
zarządzaną konfigurację serwera (`/etc/claude-code`), a konfiguracja CLI biegu jest ulotna.
Treść promptów przejdzie do sekcji `tresc/` miejsc (`tresc.zrodlo: repozytorium`), gdy właściciel ją tam wpisze;
do tego czasu pliki z tego katalogu pozostają źródłem instrukcji.

## Kto korzysta
- `engine/server.py` (`AGENT_CONFIGS`, `config_agenta`, `argumenty_agenta`, `polecenie_w_sandbox`).
- Właściciel: redakcja promptów i tożsamości agentów (pliki `prompt-systemowy.md`, `dopisek*.md`).
- `engine/context_check.py` i `engine/test_izolacja_agentow.py`: kontrola, że kontekst agenta nie zawiera treści spoza zestawu.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `pan-paragraf/` | awatar „Pan Paragraf”: czat i panel boczny (`/asystent`, tryb `czat`, `prompt-czat.md`) oraz omówienie wyników wyszukiwarki Danaco LEX i instytucji (tryb `wyszukiwanie`, `prompt-wyszukiwanie.md`) | właściciel | tak |
| `lexaipro/` | płatna analiza sprawy Danaco LexAI Pro z plugin Danaco Core CRS (`/analiza`) | właściciel | tak |

Pliki każdego zestawu:

| Plik | Rola |
|---|---|
| `prompt-systemowy.md` | prompt systemowy agenta (tożsamość i zasady); w `pan-paragraf/` zamiast niego `prompt-czat.md` i `prompt-wyszukiwanie.md` (prompt wybierany po trybie) |
| `dopisek.md`, `dopisek-pismo.md` | tylko `lexaipro/`: dopisek systemowy (`--append-system-prompt`) bez pisma i z pismem |
| `README.md` | opis zestawu |

Agent C (rozmowa z bazą Danaco LEX) działa w engine 8793 repozytorium `danaco-lex-pl` i nie ma tu zestawu.
Agenci symulatora LexArena (runda, ocena, skrypt) mają własny składnik `services/e-kancelaria/lexarena/agents/` (od 1.2.0 tego engine tu ich nie ma).

## Sprzątanie
Nic do sprzątania. Nowy agent engine dostaje nowy katalog z tymi samymi plikami i wpis w `AGENT_CONFIGS`.
