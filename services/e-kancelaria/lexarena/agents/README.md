<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# agenci — zestawy kroków engine LexArena

## Cel
Każdy krok symulatora ma tu własny zestaw: prompt systemowy (zastępuje fabryczny prompt Claude Code przełącznikiem
`--system-prompt-file`). Model, wysiłek, narzędzia, tryb uprawnień, ustawienia CLI (`--settings`), zmienne środowiska i limit czasu biegu
pochodzą z jednego config Code CLI `e-kancelaria/lexarena` w `danaco-config` (`danaco-code-cli command`), wspólnego dla trzech kroków.
Bieg kroku ładuje wyłącznie swój zestaw; sandbox `bwrap` montuje tylko katalog tego zestawu i katalog config (tylko do odczytu),
zasłania zarządzaną konfigurację serwera (`/etc/claude-code`), a konfiguracja CLI biegu jest ulotna.

## Kto korzysta
- `engine/server.py` (`AGENT_CONFIGS`, `argumenty_agenta`, `polecenie_w_sandbox`).
- Właściciel: redakcja promptów (pliki `prompt-systemowy.md`).
- `engine/context_check.py` i `engine/test_izolacja_agentow.py`: kontrola, że kontekst kroku nie zawiera treści spoza zestawu.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `runda/` | krok `runda`: kolejna runda pytań sędziego i zarzutów pełnomocnika przeciwnika (`POST /runda`) | właściciel | tak |
| `ocena/` | krok `ocena`: ocena sesji w postaci obiektu JSON (`POST /ocena`) | właściciel | tak |
| `skrypt/` | krok `skrypt`: skrypt przygotowawczy z kierunkami orzeczniczymi w postaci obiektu JSON (`POST /skrypt`) | właściciel | tak |

Pliki każdego zestawu: `prompt-systemowy.md` (tożsamość i zasady kroku) i `README.md` (opis zestawu).
Wejście modelu (rodzaj sprawy, opis, źródła z LEX, przebieg sesji, stan sesji, lista zadanych pytań) składa `engine/sesja.py`; prompty
odwołują się do jego sekcji po nazwach: `ŹRÓDŁA Z LEX`, `PYTANIA, KTÓRE JUŻ PADŁY`, `STAN SESJI`.

## Sprzątanie
Nic do sprzątania. Prompty mają identyczną kopię w `danaco-config` (`danaco-system-prompt-config/e-kancelaria/lexarena/`).
