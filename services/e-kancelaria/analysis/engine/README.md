<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# services/e-kancelaria/analysis/engine — engine analiz e-kancelaria.app (składnik Danaco Core LexAI Pro)

## Cel
Engine analiz prawnych e-kancelaria.app: usługa `ekancelaria-analysis-service` (127.0.0.1:8792) uruchamia
Claude Code CLI (Code CLI z magazynu serwera, polecenie `danaco-code-cli command`) na kontach abonamentowych z plugin **Danaco Core CRS** jako engine analitycznym.
API Anthropic jest nieaktywne — wszystko idzie przez CLI.

## Kto korzysta
Proxy `ekancelaria-analysis-proxy` (3100, `/engine/analiza`, `/engine/zlec`, `/poczta`), aplikacja Next
(`/asystent` przez `ASYSTENT_CLI_*`), Worker `lexai-worker` (oddzwonienie `/wynik-cli`).

## Wykaz
| Plik/katalog | Rola |
|---|---|
| `engine/server.py` | serwer HTTP: `/analiza`, `/asystent` (tryby `czat` i `wyszukiwanie`), `/poczta`, `/stan`; rotacja kont, cooldowns (także z dzienników zużycia LexAreny), usuwanie markdown z odpowiedzi czatu bez skracania |
| `agents/<agent>/` | zestawy agentów (od 08.10.2026 zamiast `engine/prompt-*.md`): prompt systemowy i dopiski; opis: `agents/README.md` |
| `engine/code_cli_config.py` | wiersz polecenia agenta z config Code CLI `e-kancelaria/<agent>` (`danaco-code-cli command`): program, argumenty, zmienne, limit czasu |
| `engine/mock_code_cli.py` i `engine/testy/polecenia-config/` | mock polecenia `danaco-code-cli` dla testów i migawki wierszy poleceń składanych na danaco-kvm-gra2 |
| `engine/context_check.py` | context check każdego agenta na mock API: co faktycznie trafia do modelu, wykrywanie obcych treści |
| `engine/test_izolacja_agentow.py` | testy izolacji agentów (zestawy, sandbox, polecenia CLI; context check przy `PROBA_KONTEKSTU=1`) |
| `plugin/danaco-core-crs-066/` | plugin Danaco Core CRS 0.6.6 (aktywna); wariant 2.0.0 usunięty z repozytorium 08.10.2026, zachowany w katalogu cofnięcia `build/rollback-points-analysis/` (do P11.7 `releases/danaco-core-lexai-pro/rollback/`) |
| `plugin/.../.claude-plugin/plugin.json` | manifest plugin (musi być w repozytorium; wyjątek w `.gitignore`) |

## Izolacja agentów (od 08.10.2026)
Każdy agent engine (`pan-paragraf`: czat i wyszukiwanie z osobnymi promptami wybieranymi po trybie, `lexaipro`: analiza) ładuje wyłącznie własny zestaw z `agents/<agent>/`:
- polecenie CLI: program, `--settings`, `--setting-sources ""`, `--strict-mcp-config`, model, narzędzia i tryb uprawnień z config Code CLI agenta, `--system-prompt-file` zestawu (`argumenty_agenta`);
- środowisko procesu: zmienne config (bez `CLAUDE.md`, pamięci automatycznej, skilli wbudowanych i politycznych, agentów wbudowanych, autoaktualizacji);
- sandbox `bwrap`: zasłonięte `/etc/claude-code` (zarządzany `CLAUDE.md`, ustawienia i hooki serwera), zamontowany tylko katalog
  zestawu agenta (bez `engine/` i zestawów innych agentów), katalog jego config Code CLI i łańcuch dowiązań programu (tylko do odczytu),
  plugin, interpreter i MCP tylko w biegu analizy, bez profilu konta —
  `CLAUDE_CONFIG_DIR` to ulotny `/tmp/konfiguracja-cli` sandbox, token konta idzie zmienną;
- kontrola: `python3 engine/context_check.py` (na serwerze z CLI i bwrap; kod 0 = brak obcych treści) — uruchamia każdego agenta
  tą samą funkcją co produkcja, z CLI skierowanym na mock API, i sprawdza zapisane żądania.

## Jak analiza używa plugin
1. `--plugin-dir` z `ENGINE_PLUGIN`; brak katalogu = analiza odrzucona kodem `brak_plugin` (pole `plugin` w `/stan`).
2. MCP z `ENGINE_MCP` (`/etc/danaco/secrets/e-kancelaria-app/mcp-lex-ekancelaria.json`): `lex-baza-prawa` (8013, PostgreSQL LEX).
   Serwer `danaco-core` (`engine/bootstrap.py`) należał do wariantu plugin 2.0.0, usuniętego z repozytorium 08.10.2026.
3. `ENGINE_TRYB_PLUGIN=pelny`: polecenie każe wywołać skill plugin, założyć sprawę (`sprawa_init`,
   katalog `ENGINE_SPRAWY_CRS`) i delegować agentów etapowych z walidacją warunków etapu (`etap_waliduj`).
   Bieg trwa >10 min, stąd `ENGINE_LIMIT_CZASU=1800` (sam bieg) i `PROXY_LIMIT_CZASU=7200` (kolejka + bieg).
   Nadzór biegu (od 07.10.2026): CLI w `--output-format stream-json`; bieg pełny dostaje `ENGINE_LIMIT_PELNY`
   (domyślnie limit − 600 s), cisza w strumieniu dłuższa niż `ENGINE_CISZA` (420 s) kończy go jako `zawieszenie`; gdy model pisze odpowiedź końcową (tekst albo `StructuredOutput`), próg wynosi `ENGINE_CISZA_ODPOWIEDZI` (900 s), a odrzucenie odpowiedzi przez kontrolę schematu trafia do dziennika przebiegu (`odrzucenie_odpowiedzi`, 200 znaków).
   Pełny bieg zawieszony, przekroczony albo bez JSON-u kończy bieg zastępczy metodyką w reszcie budżetu
   (`_meta.bieg_zastepczy`). Przebieg zdarzeń (typy i nazwy narzędzi, bez treści) w `/var/lib/ekancelaria-analysis-service/przebiegi`.
   Ponowne zlecenie tej samej sprawy dołącza do trwającego biegu (`dolaczone`); `/stan` pokazuje `w_kolejce`.

## Skrócenie pełnego biegu (od 08.10.2026, wersja 1.1.0)
Pomiar przebiegów 07.10.2026 (staging, pakiet basic, 810 s; produkcja, pakiet pro, 846 s): najdłużej trwały
odpowiedź końcowa modelu (204 s i 326 s — przepisywanie gotowych treści, w tym pisma), pliki modułów odrzucane przez
walidatory i poprawiane (DanacoCompas: identyfikator `D001` zamiast wymaganego `D-01`; DanacoRatio: brakujące pola)
oraz w pakiecie bez pisma projekt pisma tworzony tylko dlatego, że `audit.py` wymaga `draft_pisma` (ok. 140 s).
- Polecenie biegu zawiera wymogi pól każdego pliku (`wymogi_plikow_plugin`), dokumenty numerowane `D-01` (zgłoszenie), `D-02`… (akta).
- Pakiet bez pisma: bez DanacoDraft; audyt `ekancelaria_etapy.py audyt-bez-pisma` (Gate 2 i Gate 3 na danych z vault).
- Pakiet z pismem: model nie przepisuje pisma do wyniku (`pismo` = null); engine składa pole `pismo` z `draft.json`
  po DanacoDraft i DanacoAudit (`pakiety.pismo_z_draftu`, postać czytana przez generator PDF), `_meta.pismo` = `draft.json`.
- Pola `mapa_sprawy` i `karta_kontrolna` poza zakresem pakietu mają wartość null.
- Dziennik przebiegu oznacza odrzucony krok znacznikiem `blad_narzedzia` (bez treści) — liczba ponowień walidacji.

## Poprawki po przeglądzie kodu (08.10.2026, wersja 1.1.1)
- Sygnatura od klienta bez „/” (np. „I C 123.24”) przechodzi do polecenia i nagłówka — ten sam wzór co walidacja Workera.
- Scalanie przebiegów: podstawa bez numeru artykułu ani skrótu aktu nie potwierdza ustalenia drugiego przebiegu.
- Czat `/asystent` zajmuje slot konta w puli (liczy się do obciążenia konta jak analiza i LexArena).
- `/poczta`: temat wiadomości kodowany RFC 2047, nagłówek `MIME-Version`.

## Poprawki po zewnętrznym audycie (08.10.2026, wersja 1.1.2)
- Staging: dziennik zużycia kont zawsze we własnym `ENGINE_KATALOG_DANYCH`; ścieżka `ENGINE_ZUZYCIE` odziedziczona
  z pliku bazowego produkcji jest odrzucana (wiersz `zuzycie_poza_katalogiem_staging`), a własny plik nie trafia do `ENGINE_ZUZYCIE_INNE`.
- `/stan` → `w_przekazaniu`: zlecenia produkcji przekazane do podłączonego staging i jeszcze bez odpowiedzi;
  `release-danaco-core-lexai-pro.sh` nie restartuje instancji, dopóki ta liczba nie spadnie do zera.
- Przekazanie do staging: błędne UTF-8, niepełna treść błędu HTTP oraz `NaN`/`Infinity`/wartość logiczna w pliku
  podłączenia wracają kontraktem (`zla_odpowiedz_staging`) albo wyłączają podłączenie.
- Bieg CLI: wątki czytające zamykają potoki `stdout` i `stderr` po zakończeniu procesu (bez wycieku deskryptorów).

## Wydanie 1.2.0 (12.10.2026)
- LexArena wydzielona do osobnego składnika `danaco-core-lexarena` (engine 8798): z tego engine usunięte tryby `lexarena-*`, zestawy agentów `lexarena-runda|ocena|skrypt`, stałe `LEXARENA_ENGINE_*` i funkcje LexAreny. Zlecenie `/asystent` z trybem zaczynającym się od `lexarena-` kończy się HTTP 400 `{"ok":false,"kod":"tryb_przeniesiony"}` (to nie jest tryb czatu, nie startuje żaden bieg).
- Nowe nazwy agentów i config Code CLI: `lexaipro` (dawniej `analiza`; config `e-kancelaria/lexaipro`) i `pan-paragraf` (dawniej `czat` i `wyszukiwanie`; config `e-kancelaria/pan-paragraf`, jedna konfiguracja i jeden model, Sonnet 5.5, dla obu trybów). Prompt `pan-paragraf` wybierany po trybie: `agents/pan-paragraf/prompt-czat.md`, `prompt-wyszukiwanie.md`. Tryby na przewodzie (`czat`, `wyszukiwanie`) bez zmian. `/stan` → `agenci` i `miejsca` mają klucze `lexaipro` i `pan-paragraf`; migawki `testy/polecenia-config/{lexaipro,pan-paragraf}.json`.
- Bez cichych limitów (rejestr § 14 pkt 1): odpowiedź czatu i wyszukiwarki nie jest skracana (usunięte `przytnij`, `ENGINE_ASYSTENT_SLOWA`, `ENGINE_ASYSTENT_ZNAKI`; zostaje usuwanie markdown, długość wynika z promptu; z odpowiedzi znika pole `przyciety`). Akta: bez limitu 10 plików (`pliki[:10]`), bez cięcia tekstu dokumentu do 200 000 znaków (`ENGINE_AKTA_ZNAKI` nie jest czytane), OCR skanu PDF bez limitu 30 stron (`ENGINE_AKTA_OCR_STRONY` nie jest czytane): strony czytane partiami po `ENGINE_AKTA_OCR_PARTIA` (20). Jedyna granica techniczna to czas OCR jednego dokumentu `ENGINE_AKTA_OCR_CZAS` (3600 s) oraz pamięć na wyjście narzędzia `ENGINE_AKTA_MAKS_WYJSCIA` (256 MiB); po jej przekroczeniu dokument dostaje jawną flagę `niepelny` (`strony_przetworzone`, `strony_razem`), polecenie dla modelu każe zaznaczyć w wyniku, że dokument nie został przeanalizowany w całości, a flaga wraca w `_meta.akta`.
- Cooldowns kont ze wspólnych dzienników zużycia: wątek odświeża je co 60 s (`ENGINE_ODSWIEZANIE_COOLDOWN`), także z dzienników LexAreny (domyślnie `environments/{production,staging}/data/lexarena/zuzycie-kont.jsonl` obok dziennika drugiego etapu LexAI Pro w `ENGINE_ZUZYCIE_INNE`; ustawiona zmienna środowiskowa zastępuje całą listę domyślną, więc plik env produkcji trzeba uzupełnić o dzienniki LexAreny).
- Prompty (zmiany tylko w wskazanych fragmentach, do wiadomości właściciela): ceny pakietów w czacie jako netto (VAT 23% doliczany w kasie), „do 15 minut” zamiast „do 5 minut”, bez zdania o „systemie sztucznej inteligencji” i zakazu słów „prawnik/specjalista/zespół”, bez odsyłania do pełnomocnika (czat) i do adwokata lub radcy w „Ryzykach” (dopiski `lexaipro`), bez „nie udzielasz porady prawnej” (wyszukiwanie).

## Wydanie 1.1.6 (11.10.2026)
- Polecenie Claude Code każdego z sześciu agentów (analiza, czat, wyszukiwanie, LexArena: runda, ocena, skrypt) pochodzi z config `e-kancelaria/<agent>` w magazynie Code CLI (`danaco-code-cli command`): program, model, wysiłek, narzędzia, tryb uprawnień, ustawienia i zmienne środowiska. Niedostępne miejsce kończy zlecenie kodem `brak_konfiguracji_cli` (HTTP 502), a `/stan` pokazuje dostępność miejsc.
- Usunięte `agents/*/ustawienia.json`; prompty i dopiski bez zmian.

## Wydanie 1.1.5 (10.10.2026)
- Plugin: opłaty sądowe według art. 13 UKSC (tabela opłat stałych do 20 000 zł, zaokrąglenie w górę), zażalenie jako piąta część opłaty, opłata komornicza bez nieistniejących progów; terminy miesięczne według art. 112 KC (skarga kasacyjna, odwołanie od decyzji ZUS, wznowienie, skarga konstytucyjna), zarzuty od nakazu zapłaty miesiąc; Wigilia dniem wolnym od 2025 r.; odwołanie od decyzji administracyjnej bez opłaty.
- Licencja i opisy plugin bez modułu Danaco Docx.

## Wydanie 1.1.4 (09.10.2026)
- Modele: analiza Opus 5.5 (`claude-opus-5-5`), wyszukiwanie Sonnet 5.5, pływający asystent strony (tryb `czat`) Haiku 5.5; model zapasowy Sonnet 5.5. Od przepięcia na Code CLI modele, wysiłek i limity biegów krótkich wybierają config `e-kancelaria/<agent>` w `danaco-config` (zmienne `ENGINE_MODEL_CZATU`, `ENGINE_MODEL_ASYSTENTA`, `ENGINE_WYSILEK` i `ENGINE_ASYSTENT_CZAS` przestają działać; zostają `ENGINE_WYSILEK_MAKS` i `ENGINE_LIMIT_CZASU`).

## Wydanie 1.1.3 (09.10.2026)
- Sygnatury spoza bazy LEX tylko jako ostrzeżenie; pismo przez generator PDF bez szablonów DOCX.
- Pełne debugowanie: zlecenie spoza kontraktu nie zostawia sprawy „w toku”; pismo z `draft.json` bez sygnatury
  i bez nazw stron spoza materiału klienta (luka do uzupełnienia danymi klienta).
- Izolacja agentów: każdy agent ładuje wyłącznie własny zestaw z `../agents/<agent>/` (prompt, ustawienia),
  bez zarządzanej konfiguracji serwera; kontrola `context_check.py`.

## Pakiety i dodatki (od 07.10.2026, etap 3b)
`engine/pakiety.py` — zakres wyniku każdego pakietu i dodatku z oferty (cennik, kreator, „Jak to działa”):
elementy obowiązkowe (warstwy, pismo, mapa sprawy 21 sekcji, karta kontrolna), moduły plugin
(DanacoContra od pakietu „standard”, DanacoStrategia poza „basic”, DanacoDraft przy piśmie),
drugi przebieg (Gotowe pismo, Pakiet Sprawy, Lex Boost, Lex Boost+), najwyższa głębokość (Lex Boost+:
`ENGINE_WYSILEK_MAKS`, domyślnie high), rozbudowa analizy i dodatki dokupione po wyniku (pole `rodzic`).
`uruchom_pakiet` w `server.py`:
1. drugi, niezależny przebieg liczy się równolegle na innym koncie (`ENGINE_LIMIT_DRUGIEGO`, 900 s)
   i jest scalany z wynikiem (warstwa „Drugi przebieg — weryfikacja i uzupełnienie”);
2. brakujące elementy zakresu dokłada bieg uzupełniający (`ENGINE_LIMIT_UZUPELNIENIA`, 600 s);
   `_meta.pakiet.braki` pokazuje, czego mimo to brakuje;
3. Pakiet Sprawy i Konsultacja („Priorytet — wynik do 5 minut”): kolejka z pierwszeństwem i miejscem
   ponad limit (`engine/kolejka.py`, `ENGINE_REZERWA_PRIORYTETU`, 1) oraz `ENGINE_TRYB_PRIORYTETU=rownolegly`:
   części wyniku (`pakiety.CZESCI_PRIORYTETU`) i drugi przebieg liczone naraz na wolnych slotach kont (limit i rezerwa
   dla zwykłych analiz: sekcja „Zużycie kont i sloty”), każda część najwyżej `ENGINE_LIMIT_PRIORYTET` (420 s); czasy części w `_meta.priorytet`.

## Nagłówek sprawy i dane stron (od 07.10.2026)
Wynik KAŻDEGO pakietu (basic, standard, pro, enterprise, Pakiet Sprawy, konsultacja, dokupienia, tryb priorytetowy) ma pole
`sprawa` — dziewięć kluczy zawsze obecnych: `sad`, `wydzial`, `adres_sadu`, `sygnatura`, `termin`, `wartosc_sporu`,
`strona_klienta` i `strona_przeciwna` ({`rola`, `nazwa`, `adres`}), `rodzaj_postepowania`; wartość nieznana to `null`.
`engine/sprawa.py` (bez zależności od serwera): `normalizuj` zostawia wartość tylko wtedy, gdy przechodzi kontrolę —
sygnatura i kwota muszą występować w materiale klienta (opis, dane stron, tekst akt), opis zamiast nazwy strony
(„firma windykacyjna”) i treść zastępcza („brak”, „[…]”) wypadają, adres sądu wymaga kodu pocztowego z miastem zgodnym
z nazwą sądu albo obecności w materiale; odrzucone pola wymienia `_meta.sprawa_odrzucone`. Element `naglowek` jest w
zakresie pakietu (`pakiety.E`), więc brak nagłówka w wyniku uruchamia bieg uzupełniający.
Zlecenie może nieść `dane_stron` (imię i nazwisko, adres, strona przeciwna, sygnatura) — dane klienta mają pierwszeństwo
przed wynikiem modelu. PESEL i obce klucze są usuwane przy przyjęciu zlecenia: PESEL trafia tylko do generatora PDF.

Testy: `cd engine && python3 -m unittest discover -s testy`.

## Izolacja biegu CLI (od 07.10.2026, BEZ-1)
- Każdy bieg (analiza i asystent) idzie w sandbox `bwrap` (`ENGINE_SANDBOX=bwrap`, `ENGINE_BWRAP`; brak programu = kod `brak_sandbox`).
  System plików tylko do odczytu; ukryte: `/var/lib` (dane engine, inne profile, wyniki, przebiegi), `/etc/danaco`, katalogi `/danaco-*`,
  `/srv`, `/home`, `/root`, `/run`. Widoczne: kod engine, plugin, venv plugin, konfiguracja MCP, Claude Code.
  Zapis: katalog sprawy CRS (`crs/sprawy/ekancelaria-<id>`, katalog roboczy biegu), własny profil (plik `oauth-token` zasłonięty), ulotny `/tmp`.
  Własna przestrzeń PID: z biegu nie da się odczytać `/proc` procesu engine.
- Środowisko procesu CLI z białej listy (`PATH`, `LANG`, `LC_*`, `TZ`, `PYTHONUNBUFFERED`, `DANACO_LEX_*`) plus token jednego profilu; `ENGINE_SECRET` i `ENGINE_SMTP_*` nie trafiają do modelu.
- Reguły Claude Code (`--tools`, `--allowed-tools`, `--disallowed-tools`, `--permission-mode dontAsk`, `--setting-sources ""`):
  Bash wyłącznie `<venv>/bin/python <plugin>/danaco-lexai-pro/<skrypt>`, bez `..`; Write/Edit tylko w katalogu sprawy; bez Task, NotebookEdit, WebFetch, WebSearch;
  odczyt `/proc`, `/etc/danaco`, profili, wyników i przebiegów zakazany. Asystent: `--tools ""`.
- Prawa: proces ustawia `umask 077` (oraz `UMask=0077` w jednostce); wyniki, przebiegi i sprawy CRS tylko dla konta usługi.

## Konta
Profile `/var/lib/ekancelaria-analysis-service/profil-*/oauth-token` (długoterminowe tokeny `claude setup-token`),
lista w `ENGINE_PROFILE`, rezerwa w `ENGINE_PROFILE_REZERWA`. Monitor `ekancelaria-monitor` co 6 h
sprawdza każde konto wywołaniem modelu.

### Zużycie kont i sloty (od 07.10.2026, `engine/konta.py`)
- Pomiar na konto: każdy bieg CLI (analiza, części priorytetu, drugi przebieg, asystent) zostawia zdarzenie z wynikiem
  (`ok`, `limit`, `konto`, `przerwany`, `blad`) i czasem; odstawienie konta na cooldown to osobne zdarzenie.
  `GET /stan` → `profile[].zuzycie.okna` (`1h`, `24h`, `7d`: biegi, ok, czas_s, limity, odmowy_konta, bledy, przerwane, cooldowns),
  `ostatni_bieg`, `ostatni_limit`. Dziennik usługi: wiersz `ekancelaria-analysis-service zuzycie konto=… bieg=… wynik=… czas_s=…`
  (bez treści sprawy, sprawa skrócona do 8 znaków) oraz `… ALARM limity_kont wyczerpane=N/M`, gdy większość kont głównych jest na cooldown.
  Zdarzenia z 7 dni trwają w `ENGINE_ZUZYCIE` (JSONL, domyślnie `/var/lib/ekancelaria-analysis-service/zuzycie-kont.jsonl`; pusta wartość wyłącza zapis)
  i wracają po restarcie; starsze wiersze wypadają przy starcie.
- Bez limitów równoległości (decyzja właściciela 12.10.2026): nie ma limitu równoległych analiz, biegów na koncie modelu
  ani przygotowania akt — `ENGINE_ROWNOLEGLE`, `ENGINE_SLOTY_KONTA`, `ENGINE_REZERWA_ZWYKLYCH`, `ENGINE_AKTA_ROWNOLEGLE`
  i `ENGINE_CZEKANIE_SLOTU_ASYSTENTA` nie są czytane. Każdy bieg (analiza, wszystkie części priorytetu naraz, czat)
  startuje od razu na najmniej obciążonym koncie bez cooldown. Ograniczają wyłącznie: wyczerpanie kont modelu (wszystkie
  na cooldown → `limit_konta`) i pamięć serwera — nowy proces CLI startuje, gdy wolnej pamięci (`MemAvailable`) jest co najmniej
  `ENGINE_PAMIEC_REZERWA_MB` (4096); inaczej czeka na pamięć: analiza do `ENGINE_CZEKANIE_SLOTU` (900 s), czat
  do `ENGINE_CZEKANIE_PAMIECI_ASYSTENTA` (20 s), duże zlecenie z aktami do `ENGINE_CZEKANIE_PRZYGOTOWANIA` (600 s).
  `/stan` → `sloty` (`bez_limitu`, `konta_dostepne`, `priorytet_w_toku`, `zwykle_w_toku`, `czeka_priorytet`, `czeka_zwykly`).
- Wybór konta (od 08.10.2026): przy równej liczbie zajętych slotów wygrywa konto o najmniejszym czasie biegów w ostatnich
  `ENGINE_OKNO_OBCIAZENIA` sekundach (18000 = okno limitu sesji), karuzela rozstrzyga remis. Cooldowns z dziennika zużycia
  (własnego i innych instancji na tych samych kontach: `ENGINE_ZUZYCIE_INNE`, domyślnie dziennik drugiego etapu LexAI Pro
  i dzienniki LexAreny obu etapów) wracają przy starcie usługi, a wątek tła odświeża je co 60 s (`ENGINE_ODSWIEZANIE_COOLDOWN`;
  dziennik bez zmian od ostatniego odczytu jest pomijany). Wcześniej kolejność ginęła przy każdym restarcie i biegi szły na pierwsze konto z listy aż do jego limitu.
- Alarm pocztą: monitor `ekancelaria-monitor` czyta `/stan` co 15 min i zgłasza większość kont na cooldown (limit lub odmowa konta).

## Sprzątanie
Katalogi `praca/`, `wyniki/` i sprawy CRS są poza repozytorium (`/var/lib/ekancelaria-analysis-service`).

## Konfiguracja Code CLI agentów (od przepięcia na config)
Każdy bieg pobiera `danaco-code-cli command e-kancelaria/<agent>` (`ENGINE_CODE_CLI`, domyślnie `/usr/local/sbin/danaco-code-cli`):
`lexaipro` (analiza) i `pan-paragraf` (czat i wyszukiwanie; prompt po trybie); LexArena ma własny engine (`danaco-core-lexarena`); monitor `ekancelaria-monitor` pobiera wiersz kontroli kont poleceniem `danaco-code-cli accounts-check` (plik
`kontrola-kont/<serwer>.json`, kontrola kont nie jest config agenta). Brak konfiguracji złożonej config kończy bieg kodem `brak_konfiguracji_cli` (HTTP 502), bez zajmowania konta
i bez zapasowej konfiguracji w engine; `/stan` pokazuje w polu `configs` dostępność config i model każdego agenta.
Aplikacja dokłada do polecenia config wyłącznie: treść polecenia, `--system-prompt-file` zestawu, `--fallback-model`, `--append-system-prompt`,
`--json-schema`, `--plugin-dir`, `--mcp-config` z `ENGINE_MCP`, reguły `--allowed-tools` i `--disallowed-tools` zależne od sprawy, `--add-dir` akt
oraz wysiłek `ENGINE_WYSILEK_MAKS` przy analizie na najwyższej głębokości.
