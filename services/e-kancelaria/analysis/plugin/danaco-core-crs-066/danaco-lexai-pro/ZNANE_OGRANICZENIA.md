<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# Znane ograniczenia Danaco LexAI Pro

Niniejsza lista wskazuje świadome ograniczenia obecnej wersji silnika oraz zachowania, których operator powinien być świadom przed użyciem w sprawie procesowej.

Wersja silnika: 8.3.15 · ekosystem v0.6.5.

## Pokrycie bazy LEX

Spośród około 16 635 artykułów ze wszystkich kodeksów dostępnych w bazie `przepisy/`, **orzecznictwo w bazie `orzecznictwo/` mają 665 przepisów**. Dla pozostałych przepisów `LexNavigator.wzmocnij()` zwraca pustą listę — operator musi wówczas sięgnąć do zewnętrznego źródła informacji prawnej (LEX, Legalis, Portal Orzeczeń SN) lub zaakceptować zgłoszenie `⚠️ LEX OMEGA WYMAGANE` zamiast cytatu w piśmie.

## Mapa forum sądowego

DanacoProc używa map JSON w `danaco_proc/`:

- **Pełne pokrycie:** 11 sądów apelacyjnych, 46 sądów okręgowych, 16 wojewódzkich sądów administracyjnych, NSA, SN.
- **Sądy rejonowe:** pełne mapowanie tylko dla obszaru SO Bielsko-Biała (siedziba operatora — SR Bielsko-Biała, SR Cieszyn, SR Żywiec). Dla pozostałych obszarów SO mapa zwraca SO jako sąd najbliższy — operator weryfikuje SR samodzielnie według właściwości miejscowej.
- **Stan prawny:** rozporządzenie MS z 28 grudnia 2018 r. (Dz.U. 2018 poz. 2548 ze zm.). Zmiany podziału administracyjnego sądownictwa po tej dacie — do weryfikacji ręcznej.

## Walidacja terminów

DanacoAudit Gate 1 wykonuje **automatyczną kalkulację terminu** zaskarżenia dla 55 konfiguracji `profil + reżim`, uwzględniając przesuwanie z weekendu i świąt państwowych (art. 165 § 1 KPC). Dla nietypowych konfiguracji nieujętych w tabeli `TERMINY_USTAWOWE` walidacja wraca do trybu deklaratywnego — operator potwierdza dotrzymanie terminu samodzielnie.

Kalkulacja zakłada poprawne wprowadzenie pól `data_doreczenia_uzasadnienia` lub `data_zaskarzonego_orzeczenia` w `naglowek_sprawy`. Brak tych pól skutkuje pominięciem walidacji.

## Stawki taksowe (DanacoStrategia)

Kalkulator kosztów w DanacoStrategia opiera się na:

- Rozporządzeniu MS z 22 października 2015 r. w sprawie opłat za czynności adwokackie (Dz.U. 2015 poz. 1800 ze zm.)
- Ustawie z 28 lipca 2005 r. o kosztach sądowych w sprawach cywilnych (UKSC)

Stawki **mogą być zwaloryzowane** przed pojawieniem się aktualnej wersji silnika. Operator weryfikuje aktualne stawki taksowe przed prezentacją kosztorysu klientowi. Kalkulator komorniczy w DanacoEgzekucja oparty na ustawie z 28 lutego 2018 r. o kosztach komorniczych — analogiczna uwaga co do waloryzacji.

## EMERGENCY fast-path — kompromisy

Tryb EMERGENCY (termin <48h) skraca pipeline kosztem głębokości analizy:

- **Pomijane:** DanacoStrategia (plan długoterminowy), DanacoMowa (przesłuchania, mowa końcowa)
- **Okrojone:** DanacoCompas — mapowanie akt bez pełnych korelacji krossdok (entity tracking, timeline, cross-statement); DanacoAudit ograniczony do Gate 0–2
- **Konsekwencja:** w EMERGENCY pismo idzie z mniejszą redundancją kontroli. Po zamknięciu sprawy w trybie EMERGENCY zalecana sesja uzupełniająca w trybie BOOTSTRAP (DanacoStrategia + pełen Audit) dla pełnego pokrycia kontrolnego.

`< 24h CRITICAL`: DEEP read tylko kluczowych fragmentów dokumentu centralnego, 2–3 argumenty zamiast pełnego rejestru, orzecznictwo wyłącznie z LEX (nigdy z pamięci modelu) lub znacznik `[HIPOTEZA_ORZECZNICZA — do walidacji]`.

## LEX_TRACE — sygnalizacja, nie blokada

Walidator `waliduj_lex_trace` w DanacoAudit Gate 3 wykrywa cytowania w piśmie, które nie zostały poprzedzone wywołaniem nawigatora:

- **Tryb sygnalizacyjny (domyślny):** zwraca ostrzeżenia `BRAK_TRACE_LEX`, `BRAK_TRACE_PRZEPIS`. Pismo nie jest blokowane, ale operator widzi listę cytowań prawdopodobnie pochodzących z pamięci modelu (a więc potencjalnie halucynowanych).
- **Co walidator NIE robi:** nie weryfikuje, czy cytowana teza wynika logicznie z tezy orzeczenia (sprawdza tylko, czy fragment cytatu występuje w pliku). Subsumpcja, interpretacja przepisu i ostateczna ocena trafności cytatu — w gestii operatora.

## Generowanie pism

DanacoDraft kompiluje strukturę pisma (`draft_pisma`) bez pliku DOCX i bez szablonów DOCX;
plik pisma (PDF) tworzy wyłącznie generator PDF e-kancelaria.app (`services/e-kancelaria/pdf-generator`), wywoływany przez witrynę i Workera (decyzja właściciela z 08.10.2026).

Nazewnictwo stron dobierane automatycznie do reżimu sprawy (`danaco_wspolne/role_stron.py`):
- karne: OSKARŻYCIEL/OSKARŻONY
- administracyjne: SKARŻĄCY/ORGAN
- podatkowe: STRONA/ORGAN PODATKOWY
- pracownicze: PRACOWNIK/PRACODAWCA
- itd.

Operator nadal odpowiada za korektę finalną.

## Wersjonowanie pism

Każda iteracja pisma zapisywana w `vault/<sygnatura>/pisma/v{N}/draft.json` jako osobna wersja. Zalety: pełna historia zmian, możliwość porównania v1 ↔ v2. **Ograniczenie:** silnik nie diff'uje wersji automatycznie — operator porównuje treści ręcznie lub używa zewnętrznego narzędzia (np. `diff`, `git diff --no-index`).

## OCR i analiza PDF

DanacoOCR i DanacoPDF dostępne są jako narzędzia samodzielne — **nie są** automatycznie wywoływane przez DanacoCompas przy wczytywaniu dokumentów PDF. Operator decyduje samodzielnie, kiedy uruchomić OCR (`ocr_pdf_skanowany`) lub ekstrakcję natywną (`analizuj_pdf`, `ekstraktuj_tekst`) i przekazuje wynik do DanacoCompas jako `kluczowe_fakty` dokumentu.

DanacoOCR wymaga zainstalowanego pakietu systemowego `tesseract-ocr-pol` oraz bibliotek `pytesseract` i `Pillow`. Bez nich moduł zwraca błąd przy pierwszym wywołaniu.

## Materiały chronione w bazie LEX

Bazy `komentarze/` (34 pozycje) i `linie_orzecznicze/` (21 linii + 6 fragmentów komentarzy tematycznych) zawierają opracowania chronione prawnoautorsko, pierwotnie pochodzące z serwisów informacji prawnej (LEX, Legalis i innych). Korzystanie z tych materiałów wymaga aktualnej, własnej subskrypcji operatora w odpowiednim systemie informacji prawnej. Szczegóły: § 2.3 oraz § 7.4 LICENCJA.md.

## Anti-halucynacja w kontrolach audytu

Gate 3 (prawo i autorytet) i Gate 4 (formalia i narracyjność) automatycznie wywołują walidatory `danaco_audit/walidatory_lex.py`:

- **Gate 3** sprawdza ISTNIENIE każdej cytowanej sygnatury orzeczenia w bazie `bazy/orzecznictwo/index_sygnatury.json` (2099 unikalnych sygnatur SN/SA), istnienie każdego cytowanego artykułu w bazie `bazy/przepisy/` (16 635 art. w 53 ustawach), spójność cytowanej tezy z plikiem orzeczenia (`TEZA_NIESPOJNA`) oraz **LEX_TRACE** — czy cytowanie zostało poprzedzone wywołaniem nawigatora.
- **Gate 4** uruchamia deep-lint pisma — wykrywa markery hipotez (`HIPOTEZA_ORZECZNICZA`, `[do weryfikacji]`), identyfikatory wewnętrzne (D001, AR-1, ISS-1), markery diagnostyczne silnika (`Gate 0-4`, `LEX_SN_ORZECZNICTWO`, `Lex_Trace`), 39 zwrotów zakazanych z DanacoStyl.

Gdy baza LEX jest nieobecna lub niekompletna, walidatory degradują się do trybu ostrzegawczego (nie blokują, ale informują operatora). Operator powinien wówczas sam zweryfikować cytaty.

## Należyta staranność operatora

System wspomaga, ale nie zastępuje pracy pełnomocnika. Każda subsumpcja, wzmocnienie z LEX, propozycja strategii w PVP, plan przesłuchań, mowa końcowa, projekt pisma oraz wniosek egzekucyjny wymagają indywidualnej weryfikacji merytorycznej i akceptacji operatora przed wniesieniem do sądu, organu lub komornika. Szczegóły: § 4 LICENCJA.md.
