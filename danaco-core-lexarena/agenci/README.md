# agenci — zestawy kroków silnika LexArena

## Cel
Każdy krok symulatora ma tu własny zestaw: prompt systemowy (zastępuje fabryczny prompt Claude Code przełącznikiem
`--system-prompt-file`). Model, wysiłek, narzędzia, tryb uprawnień, ustawienia CLI (`--settings`), zmienne środowiska i limit czasu biegu
pochodzą z jednego miejsca Code CLI `e-kancelaria/lexarena` w `danaco-config` (`danaco-code-cli polecenie`), wspólnego dla trzech kroków.
Bieg kroku ładuje wyłącznie swój zestaw; piaskownica `bwrap` montuje tylko katalog tego zestawu i katalog miejsca (tylko do odczytu),
zasłania zarządzaną konfigurację serwera (`/etc/claude-code`), a konfiguracja CLI biegu jest ulotna.

## Kto korzysta
- `silnik/serwer.py` (`ZESTAWY_AGENTOW`, `argumenty_agenta`, `polecenie_w_piaskownicy`).
- Właściciel: redakcja promptów (pliki `prompt-systemowy.md`).
- `silnik/proba_kontekstu.py` i `silnik/test_izolacja_agentow.py`: kontrola, że kontekst kroku nie zawiera treści spoza zestawu.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `runda/` | krok `runda`: kolejna runda pytań sędziego i zarzutów pełnomocnika przeciwnika (`POST /runda`) | właściciel | tak |
| `ocena/` | krok `ocena`: ocena sesji w postaci obiektu JSON (`POST /ocena`) | właściciel | tak |
| `skrypt/` | krok `skrypt`: skrypt przygotowawczy z kierunkami orzeczniczymi w postaci obiektu JSON (`POST /skrypt`) | właściciel | tak |

Pliki każdego zestawu: `prompt-systemowy.md` (tożsamość i zasady kroku) i `README.md` (opis zestawu).
Wejście modelu (rodzaj sprawy, opis, źródła z LEX, przebieg sesji, stan sesji, lista zadanych pytań) składa `silnik/sesja.py`; prompty
odwołują się do jego sekcji po nazwach: `ŹRÓDŁA Z LEX`, `PYTANIA, KTÓRE JUŻ PADŁY`, `STAN SESJI`.

## Sprzątanie
Nic do sprzątania. Prompty mają identyczną kopię w `danaco-config` (`danaco-system-prompt-config/e-kancelaria/lexarena/`).
