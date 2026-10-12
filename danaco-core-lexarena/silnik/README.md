# silnik — silnik LexArena e-kancelaria.app (składnik Danaco Core LexArena)

## Cel
Usługa `ekancelaria-lexarena` (domyślnie `127.0.0.1:8798`; przedsionek `ekancelaria-lexarena-przedsionek` na 8799) prowadzi symulator
rozprawy: wyszukuje źródła w Danaco LEX (`/zrodla`), prowadzi rundy pytań sędziego i zarzutów przeciwnika (`/runda`) oraz tworzy raport
(`/ocena`, `/skrypt`). Biegi modelu uruchamia Claude Code CLI z miejsca `e-kancelaria/lexarena` na wspólnych kontach abonamentowych.
Silnik jest bezstanowy: nic o sesji nie zostaje w pamięci między wywołaniami.

## Kto korzysta
Most `ekancelaria-most` (Worker → most → silnik; sekret w nagłówku `X-Lexarena-Sekret`), skrypt wydań, strażnik `ekancelaria-alarm` (`GET /stan`).

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `serwer.py` | serwer HTTP (`/stan`, `/zrodla`, `/runda`, `/ocena`, `/skrypt`), bieg modelu, konta i karencje, piaskownica, wątek odświeżania karencji | admin | tak |
| `sesja.py` | wejście modelu z pełnej pamięci sesji: kolejność sekcji, etap, lista zadanych pytań, kompakcja przebiegu | admin | tak |
| `zrodla.py` | deterministyczne wyszukanie przepisów i orzeczeń w LEX przez most przepisów (`/zrodla`, bez modelu) | admin | tak |
| `walidacja_zrodel.py` | kontrola i wycinanie sygnatur spoza źródeł sesji | admin | tak |
| `konta.py` | kopia: pomiar zużycia kont, karencje z dzienników, pula kont (bez slotów) | admin | tak |
| `miejsce_code_cli.py` | kopia: wiersz polecenia z miejsca Code CLI (`danaco-code-cli polecenie`) | admin | tak |
| `przedsionek.py` | kopia zmieniona: etap instancji, własny plik podłączenia przedsionka, przekazanie zleceń | admin | tak |
| `atrapa_code_cli.py` | kopia zmieniona: atrapa polecenia `danaco-code-cli` dla testów | admin | tak |
| `proba_kontekstu.py` | próba kontekstu każdego kroku na atrapie API (adaptacja kopii z LexAI Pro) | admin | tak |
| `test_serwer.py` | testy serwera: odmowy, karencje, kroki, źródła w odpowiedziach, HTTP, brak logowania treści | admin | tak |
| `test_sesja.py`, `test_zrodla.py`, `test_walidacja_zrodel.py` | testy modułów `sesja`, `zrodla`, `walidacja_zrodel` (w tym sesja 30-rundowa) | admin | tak |
| `test_konta.py`, `test_miejsce_code_cli.py`, `test_przedsionek.py` | testy kopii modułów wspólnych | admin | tak |
| `test_piaskownica.py`, `test_izolacja_agentow.py` | testy środowiska procesu CLI, piaskownicy bwrap i izolacji kroków (próba kontekstu przy `PROBA_KONTEKSTU=1`) | admin | tak |
| `testy/` | migawka wiersza polecenia miejsca; opis: `testy/README.md` | admin | tak |

## Pochodzenie kodu wspólnego
Kopie pochodzą z `danaco-core-lexai-pro/silnik/` w commicie `43f310d` (HEAD w chwili wydzielenia; nie ma importu między składnikami).
Po zmianie kodu wspólnego w LexAI Pro trzeba sprawdzić drugą kopię (ryzyko dryfu).

| Plik w LexArenie | Źródło (43f310d) | Co zmieniono |
|---|---|---|
| `konta.py` | `silnik/konta.py` | bez zmian (dosłowna kopia); pula pracuje bez slotów (`sloty_na_konto = 0`) |
| `miejsce_code_cli.py` | `silnik/miejsce_code_cli.py` | bez zmian (dosłowna kopia) |
| `przedsionek.py` | `silnik/przedsionek.py` | zmienne `LEXARENA_ETAP`, `LEXARENA_PRZEDSIONEK_URL` (8799), `LEXARENA_PODLACZENIE`, `LEXARENA_KATALOG_DANYCH`; własny plik `podlaczenie-przedsionka.json`; nagłówek `X-Lexarena-Sekret`; przekazywane ścieżki `/zrodla`, `/runda`, `/ocena`, `/skrypt`; limit przekazania 120 s |
| `atrapa_code_cli.py` | `silnik/atrapa_code_cli.py` | `AGENCI = ("lexarena",)` |
| `proba_kontekstu.py` | `silnik/proba_kontekstu.py` | kroki `runda`, `ocena`, `skrypt` przez `wykonaj_krok`; zmienne `LEXARENA_*`; bez agenta analizy, MCP i skilla wtyczki |
| `serwer.py` (część) | `silnik/serwer.py`: profile i karencje (`oznacz_limit`, `oznacz_konto`, `czas_resetu`, `stan_profili`, `wyczerpane_konta`), pamięć (`pamiec_wystarczy`), zużycie i `przywroc_karencje`, `srodowisko_cli`, `katalogi_cli`, `polecenie_w_piaskownicy`, `_odmowa`, `_bez_markdown`, `_zamyka_zdanie`, `przytnij_runde`, `KATEGORIE`, `dlugosc_tresci`, `blad_miejsca` | prefiks `LEXARENA_`; piaskownica uproszczona (bez katalogu sprawy, wtyczki i MCP); `srodowisko_cli` czyta z profilu tylko token, a `CLAUDE_CONFIG_DIR` i `HOME` kieruje do katalogu roboczego LexAreny; brak `nastepny_profil` i `profil_zastepczy` (konto wybiera pula, odmowa dostawcy odstawia je na karencję); dziennik nie zawiera treści odmowy konta; `KATEGORIE` z polskimi znakami; domyślny `ADRES` 127.0.0.1 |
| `test_konta.py` | `silnik/test_konta.py` | bez zmian |
| `test_miejsce_code_cli.py`, `test_przedsionek.py` | te same pliki | miejsce `e-kancelaria/lexarena`, nagłówek i ścieżki LexAreny, test własnego pliku podłączenia, test migawki miejsca |
| `test_serwer.py`, `test_piaskownica.py`, `test_izolacja_agentow.py` | fragmenty plików o tych samych nazwach | klasy odmów, czasu resetu, rotacji, zużycia, kroków LexAreny (przepisane na `wykonaj_krok` i HTTP), środowiska CLI, bwrap i izolacji |
| `testy/polecenia-miejsc/lexarena.json` | `testy/polecenia-miejsc/lexarena.json` | bez zmian (migawka miejsca złożonego na danaco-server; odświeżana po zmianie miejsca w `danaco-config`) |

Nie skopiowano: CRS, MCP, akt klienta, pakietów, kolejki priorytetowej, poczty, LibreOffice, `sprawa.py`, `pakiety.py`, `kolejka.py`.

## Kontrakt HTTP (zamrożony)
| Trasa | Metoda | Auth | Wejście | Wyjście |
|---|---|---|---|---|
| `/stan` | GET | – | – | `{ok, usluga: "ekancelaria-lexarena", wydanie, etap, licznik, profile[], sloty, miejsce: {ok, model}, agenci: {runda, ocena, skrypt}, lex: {most_przepisow}, podlaczenie_przedsionka, w_przekazaniu}` |
| `/zrodla` | POST | `X-Lexarena-Sekret` | `{sesja_id, kategoria, brief}` | `{ok, zrodla: {wersja: 1, zapytania[], przepisy[{id, oznaczenie, akt, numer, tresc}], orzeczenia[{id, sygnatura, sad, data, teza}], brak[]}}` |
| `/runda` | POST | j.w. | `{sesja_id, kategoria, brief, zrodla, transkrypt[{rola, tresc}], odpowiedz, runda, rund_limit}` | `{ok, odpowiedz, czas_ms, model, konto}` |
| `/ocena` | POST | j.w. | `{sesja_id, kategoria, brief, zrodla, transkrypt[], rund_limit}` | `{ok, odpowiedz, czas_ms, model, konto}`; `odpowiedz` to łańcuch JSON |
| `/skrypt` | POST | j.w. | j.w. | `{ok, odpowiedz, czas_ms, model, konto, zrodla_naruszenia}`; `odpowiedz` to łańcuch JSON |

- Kody błędów: `brak_opisu`, `zla_kategoria`, `zly_json` (HTTP 400), `zly_rozmiar` (413), `brak_upowaznienia` (401), `nieznana_sciezka` (404);
  błędy biegu (HTTP 503): `limit_konta`, `brak_slotu` (czekanie na pamięć serwera przekroczone), `brak_autoryzacji`, `przekroczony_czas`,
  `blad_cli`, `pusta_odpowiedz`, `brak_konfiguracji_cli`, `brak_piaskownicy`, `blad_silnika`.
- Limit ciała: 300 000 B (`LEXARENA_MAKS_ZADANIE`). Rola wpisu transkryptu: `uzytkownik`, `sedzia`, `przeciwnik`; `runda` to numer bieżącej rundy od 1.
- Pierwsza runda: pusty `transkrypt` i pusta `odpowiedz`. Źródła `{"brak": [...]}`, brak pola lub błędny typ oznaczają sesję bez źródeł.
- `/zrodla` nie używa modelu ani konta; niedostępność LEX nie jest błędem (`ok: true`, powody w `zrodla.brak`).
- `/ocena` i `/skrypt` zwracają też `czas_ms`, `model` i `konto` (nadzbiór kontraktu, jak w dotychczasowym trybie `lexarena-*`).

## Pamięć sesji (`sesja.py`)
Kolejność wejścia modelu (początek do `ŹRÓDEŁ` jest niezmienny między rundami, więc pamięć podręczna promptu obejmuje wspólny prefiks):
prompt → `RODZAJ SPRAWY` → `OPIS SPRAWY` (cały, do 6000 znaków) → `ŹRÓDŁA Z LEX` (P1.., O1..) → `PRZEBIEG SESJI` (pełny)
→ `STAN SESJI: runda n z N, etap: <nazwa>, pozostało k` → `PYTANIA, KTÓRE JUŻ PADŁY` (sędzia i przeciwnik, po 160 znaków)
→ `OSTATNIA ODPOWIEDŹ UCZESTNIKA`. Krok `ocena` i `skrypt` kończy się na przebiegu sesji i poleceniu zwrotu JSON.

- Etap: `floor(n/N*6)` na liście: stan faktyczny, dowody, podstawa prawna, wysokość roszczenia, terminy i skutki procesowe, wnioski końcowe
  (ograniczony do ostatniego etapu; pierwsza runda zawsze zaczyna od stanu faktycznego).
- Kompakcja po `LEXARENA_MAKS_PRZEBIEG_ZNAKI` (60 000 znaków przebiegu): ostatnie 6 rund dosłownie, starsze odpowiedzi uczestnika 400 znaków,
  sędzia i przeciwnik po 200, lista zadanych pytań zawsze pełna; gdy to nie wystarcza, odpadają najstarsze wpisy z adnotacją.
- Wypowiedzi trafiają do wejścia w jednej linii (nie podszywają się pod sekcje); opis i wypowiedzi są oznaczone jako dane, nie polecenia.

## Źródła z LEX (`zrodla.py`)
`POST {LEXARENA_LEX_URL}/szukaj` (most przepisów 127.0.0.1:3200: biała lista, semafor 4, kolejka 8, 25 s na wywołanie) z zakresami `przepisy`
i `orzecznictwo`. Zapytania deterministyczne, najwyżej 8: artykuły wymienione w opisie (`art. 505 kpc`), tabela kategoria → przepisy i fraza
orzecznicza, dwie frazy z opisu. Najwyżej 4 równolegle, jeden termin całościowy 45 s (`LEXARENA_ZRODLA_TERMIN`), deduplikacja, najwyżej 6 przepisów
(P1..P6) i 8 orzeczeń (O1..O8; teza do 500 znaków). Pierwsze 503 (`baza_obciazona`) albo brak mostu kończy wysyłanie dalszych zapytań, a wynik to sesja bez źródeł
(puste `przepisy` i `orzeczenia`, powód w `brak`; zebrane dotąd trafienia są odrzucane). Treść zapytań nie jest logowana.

## Walidacja sygnatur (`walidacja_zrodel.py`)
Sygnatura w odpowiedzi (wzorzec: wydział + repertorium + numer/rok, np. `I CSK 123/20`, oraz `SK 5/14`, `KIO 1234/22`, `C-123/20`) jest dozwolona,
gdy występuje w `zrodla.orzeczenia`, w opisie sprawy albo w wypowiedzi uczestnika (jego własna sprawa). Inna sygnatura uruchamia jedną powtórkę
biegu z dopiskiem `UWAGA` (jeśli zostaje co najmniej `LEXARENA_MIN_POWTORKI` = 20 s budżetu kroku), a gdy naruszenie zostaje — jej wycięcie
(w JSON po wartościach tekstowych; `kierunki_orzecznicze[].sygnatura` spoza źródeł staje się pustym tekstem). `/skrypt` zwraca liczbę wyciętych
sygnatur w `zrodla_naruszenia`; `/stan` pokazuje sumy `licznik.zrodla_powtorki` i `licznik.zrodla_naruszenia`.

## Czas i konta
- Budżet kroku liczy się od wejścia do kroku i wynosi `limity.czas_s` miejsca (RuntimeMaxSec minus 30 s; dziś 54 s). Czekanie na pamięć
  (`LEXARENA_CZEKANIE_PAMIECI` = 20 s), próby na kolejnych kontach i powtórka biegu mieszczą się w tym samym budżecie. Most przerywa po 60 s, Worker po 58 s.
- Bez stałych limitów równoległości: ograniczają tylko karencje kont (odmowa dostawcy) i pamięć serwera (`LEXARENA_PAMIEC_REZERWA_MB` = 4096).
- Wspólne konta z LexAI Pro: `LEXARENA_PROFILE` wskazuje te same katalogi profili (tylko odczyt tokenu `oauth-token`; silnik niczego w nich nie zapisuje),
  dziennik zużycia jest własny, a karencje innych instancji (`LEXARENA_ZUZYCIE_INNE`: drugi etap LexAreny i dzienniki LexAI Pro) wątek tła
  odświeża co 60 s (`LEXARENA_ODSWIEZANIE_KARENCJI`); dziennik niezmieniony od ostatniego odczytu jest pomijany.
- Pomiar obowiązkowy na przedsionku przed produkcją: sesja 30 rund (p95 rundy ≤ 40 s, ocena i skrypt ≤ 50 s). Jeśli nie zaliczy: niższy próg kompakcji
  (`LEXARENA_MAKS_PRZEBIEG_ZNAKI`) albo limit kroków raportu do 85 s (miejsce, Worker, most; granica Cloudflare ok. 100 s).

## Zmienne środowiska
| Zmienna | Domyślnie | Znaczenie |
|---|---|---|
| `LEXARENA_SEKRET` | – (wymagana) | sekret nagłówka `X-Lexarena-Sekret` |
| `LEXARENA_PROFILE`, `LEXARENA_PROFILE_REZERWA` | puste (usługa nie startuje bez `LEXARENA_PROFILE`) | katalogi profili kont modelu (token w `oauth-token`) |
| `LEXARENA_ADRES`, `LEXARENA_PORT` | `127.0.0.1`, `8798` (przedsionek: 8799) | nasłuch |
| `LEXARENA_ETAP` | `produkcja` | `przedsionek` wyłącza przekazywanie zleceń dalej |
| `LEXARENA_KATALOG_DANYCH`, `LEXARENA_KATALOG_PRACY` | `environments/production/data/lexarena`, `<dane>/praca` | dane i katalog roboczy CLI (poza profilami) |
| `LEXARENA_ZUZYCIE`, `LEXARENA_ZUZYCIE_INNE` | `<dane>/zuzycie-kont.jsonl`, drugi etap LexAreny i dzienniki LexAI Pro | dziennik zużycia i dzienniki innych instancji |
| `LEXARENA_PODLACZENIE`, `LEXARENA_PRZEDSIONEK_URL` | `<dane>/podlaczenie-przedsionka.json`, `http://127.0.0.1:8799` | podłączenie przedsionka |
| `LEXARENA_LEX_URL`, `LEXARENA_ZRODLA_TERMIN` | `http://127.0.0.1:3200`, `45` | most przepisów i termin `/zrodla` |
| `LEXARENA_MAKS_PRZEBIEG_ZNAKI`, `LEXARENA_ZNAKI_RUNDY`, `LEXARENA_MAKS_ZADANIE` | `60000`, `1400`, `300000` | próg kompakcji, długość odpowiedzi rundy, limit ciała |
| `LEXARENA_PAMIEC_REZERWA_MB`, `LEXARENA_CZEKANIE_PAMIECI`, `LEXARENA_MIN_BIEGU`, `LEXARENA_MIN_POWTORKI` | `4096`, `20`, `10`, `20` | pamięć serwera i najkrótsze sensowne biegi |
| `LEXARENA_KARENCJA_*`, `LEXARENA_OKNO_OBCIAZENIA`, `LEXARENA_ODSWIEZANIE_KARENCJI` | jak w LexAI Pro (`SILNIK_KARENCJA_*`), `60` | karencje kont i okno obciążenia |
| `LEXARENA_CODE_CLI`, `LEXARENA_AGENCI`, `LEXARENA_PIASKOWNICA`, `LEXARENA_BWRAP` | `/usr/local/sbin/danaco-code-cli`, `../agenci`, `bwrap`, `/usr/bin/bwrap` | polecenie, zestawy, piaskownica |

## Testy
Z katalogu `silnik/`: `python3 -B -m unittest test_<moduł>` (pojedynczy plik) albo `python3 -B -m unittest discover -s . -p 'test_*.py'` (bramki wydania).
Flaga `-B` nie zakłada `__pycache__`. Testy nie dotykają mostu przepisów ani Code CLI (bieg i `/szukaj` są podmieniane albo skierowane na lokalny port próbny).

## Sprzątanie
Dane robocze (`<dane>/praca`, dziennik zużycia) należą do środowiska, nie do repozytorium. W repozytorium nic do sprzątania poza `__pycache__` po uruchomieniu bez `-B`.
