# Licencja Oprogramowania Danaco Core CRS

**Wersja:** 2.0
**Obowiązuje od:** 1 maja 2026 r.
**Wydawca:** Danaco Holding Group sp. z o.o. (członek grupy kapitałowej Danaco Group)
**Forma prawna:** Licencja własnościowa (proprietary), niewyłączna, niezbywalna

---

## Preambuła

Niniejsza licencja reguluje zasady korzystania z **Danaco Core CRS** (Case Reasoning System) — kompleksowego ekosystemu do prowadzenia polskich spraw procesowych przez profesjonalnych pełnomocników. System integruje cztery warstwy materiału o **zróżnicowanym statusie prawnym**:

| Warstwa | Charakter | Właściciel praw |
|---|---|---|
| (a) Kod programistyczny i architektura | utwór autorski | Wydawca |
| (b) Akty prawne (przepisy, orzecznictwo) | _domena publiczna_ ze szczególnym statusem § 4 PrAut | brak (ale kompilacja: Wydawca) |
| (c) Komentarze doktrynalne i linie orzecznicze | utwory chronione osób trzecich | autorzy / wydawcy literatury prawniczej |
| (d) Dane sprawy operatora (vault) | informacje objęte tajemnicą zawodową | wyłącznie operator (Licencjobiorca) |

Każda z warstw podlega odmiennym zasadom korzystania określonym poniżej.

---

## § 1. Definicje

Na potrzeby niniejszej Licencji następujące pojęcia mają znaczenie określone poniżej:

1. **Wydawca** — Danaco Holding Group sp. z o.o. z siedzibą w Polsce, członek grupy kapitałowej Danaco Group, posiadająca pełnię praw autorskich majątkowych do Systemu.
2. **Licencjobiorca** — osoba fizyczna, prawna lub jednostka organizacyjna, której Wydawca udzielił prawa do korzystania z Systemu na warunkach niniejszej Licencji; w domyślnej konfiguracji jest to **adwokat, radca prawny, doradca podatkowy lub inny profesjonalny pełnomocnik procesowy** uprawniony do reprezentowania stron przed sądami powszechnymi, administracyjnymi i organami administracji publicznej Rzeczypospolitej Polskiej.
3. **System** — całość ekosystemu Danaco Core CRS w wersji 0.4.2 (lub nowszej), obejmująca w szczególności:
   - silnik analizy prawnej **Danaco LexAI Pro** wraz z jego sześcioma modułami operacyjnymi (DanacoBrief, DanacoCompas, DanacoRatio, DanacoDraft, DanacoAudit, DanacoIndex) oraz nawigatorem **DanacoLexNavigator**,
   - moduł generowania pism procesowych **Danaco Docx** wraz z szablonami i serwerem MCP,
   - bazy prawne **Danaco LEX** (przepisy, orzecznictwo, linie orzecznicze, komentarze, wzory pism),
   - dokumentację, instrukcje, schematy JSON, testy regresyjne, skrypty pomocnicze.
4. **Kod Autorski** — wszystkie pliki źródłowe (Python, JSON, Markdown techniczny, YAML), algorytmy, struktury danych, indeksy, schematy walidacji, układy folderów oraz architektura całości — będące oryginalną twórczością Wydawcy w rozumieniu art. 1 ust. 1 i 2 ustawy z dnia 4 lutego 1994 r. o prawie autorskim i prawach pokrewnych (Dz.U. z 2025 r. poz. 24 — t.j., dalej: **PrAut**).
5. **Materiał Urzędowy** — treści aktów normatywnych (kodeksy, ustawy, rozporządzenia) oraz orzeczenia sądów polskich (Sądu Najwyższego, sądów apelacyjnych, sądów okręgowych, Naczelnego Sądu Administracyjnego, wojewódzkich sądów administracyjnych, Trybunału Konstytucyjnego), nieobjęte ochroną prawnoautorską na podstawie art. 4 PrAut.
6. **Materiał Chroniony Osób Trzecich** — komentarze doktrynalne, linie orzecznicze, opracowania tematyczne i monografie zawarte w katalogach `komentarze/` i `linie_orzecznicze/`, do których prawa autorskie przysługują autorom oraz wydawcom literatury prawniczej (w szczególności Wolters Kluwer Polska sp. z o.o. wydającemu serwis LEX, C.H.Beck sp. z o.o., LexisNexis Polska sp. z o.o. i innym).
7. **Vault** — katalog `/mnt/user-data/dane/Danaco_LexAI_Pro_<sygnatura>/` zawierający dane konkretnej sprawy procesowej Licencjobiorcy, w tym treści akt, projekty pism, analizy prawne, wzmocnienia, mapę akt, kartę kontrolną teczki — objęte **tajemnicą zawodową** w rozumieniu art. 6 ust. 1 ustawy z dnia 26 maja 1982 r. — Prawo o adwokaturze (Dz.U. z 2024 r. poz. 1564 t.j.) lub odpowiednich przepisów regulujących wykonywanie zawodu radcy prawnego, doradcy podatkowego, rzecznika patentowego.
8. **Operator** — fizyczna osoba korzystająca z Systemu w imieniu Licencjobiorcy, prowadząca konkretną sprawę procesową; w typowym przypadku tożsama z pełnomocnikiem procesowym lub aplikantem działającym pod jego kierunkiem.
9. **Wzmocnienie LEX** — automatycznie wyszukiwany przez moduł DanacoRatio fragment orzeczenia (sygnatura, sąd, data, teza, numer LEX) lub linii orzeczniczej, dołączony do subsumpcji prawnej.
10. **Pismo Procesowe** — dokument wygenerowany przez moduł DanacoDraft (samodzielnie lub przez DocxBridge) na podstawie analizy zgromadzonej w Vault, gotowy do dalszej redakcji i wniesienia do sądu lub organu.

---

## § 2. Status prawny czterech warstw materiału

### 2.1. Warstwa (a) — Kod Autorski

Kod Autorski stanowi utwór w rozumieniu art. 1 PrAut. **Pełnia majątkowych praw autorskich**, w tym prawo do zwielokrotniania, rozpowszechniania, modyfikowania, tworzenia opracowań i utworów zależnych, przysługuje wyłącznie Wydawcy. Korzystanie z Kodu Autorskiego dopuszczalne jest wyłącznie w zakresie wskazanym w § 3 niniejszej Licencji.

### 2.2. Warstwa (b) — Materiał Urzędowy

Materiał Urzędowy nie podlega ochronie prawnoautorskiej (art. 4 pkt 1 i 2 PrAut). Wydawcy nie przysługują żadne prawa do treści aktów normatywnych ani treści orzeczeń sądowych. **Niemniej jednak ochronie prawnoautorskiej podlega:**

- format markdownowy w którym Materiał Urzędowy został zapisany (struktura YAML front-matter, system tagowania, znaczniki paragrafów),
- indeksy strukturalne JSON (`index_meta.json`, `index_przepisy.json`, `index_sygnatury.json`, `index_lex_nr.json`, `index_linie.json` i inne) jako bazy danych w rozumieniu ustawy z dnia 27 lipca 2001 r. o ochronie baz danych (Dz.U. z 2024 r. poz. 906 t.j.),
- układ katalogowy i system nazewnictwa plików (np. `<sygnatura>_<lex_nr>_<temat-transliterowany>.md`),
- algorytmy parsowania, normalizacji, klasyfikacji i sortowania.

Korzystanie z **treści** Materiału Urzędowego pozostaje swobodne; korzystanie z opisanej powyżej **infrastruktury** wymaga niniejszej Licencji.

### 2.3. Warstwa (c) — Materiał Chroniony Osób Trzecich

**Klauzula krytyczna.** Komentarze doktrynalne i linie orzecznicze zawarte w katalogach `komentarze/` i `linie_orzecznicze/` stanowią utwory autorskie chronione przepisami PrAut. Prawa autorskie majątkowe i osobiste przysługują **autorom oraz wydawcom literatury prawniczej** — Wydawca nie jest właścicielem tych praw.

Pierwotnym źródłem niniejszego Materiału Chronionego są zasoby udostępniane przez Wolters Kluwer Polska sp. z o.o. w serwisie LEX oraz inne wydawnictwa prawnicze, do których Licencjobiorca posiada **odrębną, własną i aktualną subskrypcję** zawartą bezpośrednio z odpowiednim wydawcą.

Licencjobiorca przyjmuje do wiadomości i akceptuje, że:

1. korzystanie z Materiału Chronionego Osób Trzecich w ramach Systemu odbywa się **wyłącznie w zakresie dozwolonego użytku własnego** w rozumieniu art. 23–35 PrAut, w szczególności w ramach prowadzonej praktyki zawodowej pełnomocnika procesowego;
2. **Licencjobiorca jest zobowiązany utrzymywać aktualną, własną subskrypcję** w odpowiednim systemie informacji prawnej (LEX, Legalis, lub innym), z którego pierwotnie pochodzi Materiał Chroniony — niniejsza Licencja **nie zastępuje** takiej subskrypcji ani nie udziela praw autorskich do tych materiałów;
3. **zabronione jest** udostępnianie, dystrybuowanie, publikowanie ani jakiekolwiek inne rozpowszechnianie Materiału Chronionego osobom trzecim — w szczególności poza krąg Licencjobiorcy, jego wspólników, pracowników i współpracowników objętych tym samym tytułem dostępowym;
4. Wydawca **nie ponosi odpowiedzialności** za naruszenia praw autorskich osób trzecich przez Licencjobiorcę dokonane przez korzystanie z Materiału Chronionego w sposób wykraczający poza dozwolony użytek własny.

W razie jakiegokolwiek roszczenia osób trzecich kierowanego do Wydawcy w związku z korzystaniem przez Licencjobiorcę z Materiału Chronionego w sposób wykraczający poza ramy dozwolonego użytku, Licencjobiorca **zwolni Wydawcę z takiej odpowiedzialności** w pełnym zakresie (klauzula indemnifikacyjna).

### 2.4. Warstwa (d) — Vault i dane klientów

Wszelkie dane wytwarzane lub przechowywane w Vault — treści akt sprawy, analizy prawne, projekty pism, mapy akt, karty kontrolne, sesje robocze — **stanowią wyłączną własność Licencjobiorcy** i nie są w żadnej formie przekazywane Wydawcy.

Wydawca **nie zbiera, nie przetwarza, nie loguje ani nie analizuje** żadnych danych z Vault. System działa w pełni **lokalnie** na infrastrukturze Licencjobiorcy. Wydawca nie pełni funkcji administratora ani podmiotu przetwarzającego dane osobowe w rozumieniu rozporządzenia Parlamentu Europejskiego i Rady (UE) 2016/679 (RODO).

Licencjobiorca jest wyłącznie odpowiedzialny za:

- zachowanie **tajemnicy zawodowej** w rozumieniu odpowiednich przepisów ustawowych regulujących wykonywanie jego zawodu;
- przestrzeganie **przepisów RODO** wobec stron procesowych, których dane są zawarte w aktach przetwarzanych przez System;
- **bezpieczeństwo techniczne** infrastruktury, na której System pracuje (kontrola dostępu, szyfrowanie nośników, zarządzanie kopiami zapasowymi).

---

## § 3. Zakres udzielonej licencji

Wydawca udziela Licencjobiorcy **niewyłącznej, niezbywalnej, terytorialnie nieograniczonej** licencji na korzystanie z Systemu w następującym zakresie:

### 3.1. Co wolno

1. **Korzystanie operacyjne.** Używanie Systemu w ramach prowadzonej działalności zawodowej Licencjobiorcy — w tym uruchamianie wszystkich modułów, generowanie analiz prawnych, kompilowanie projektów pism procesowych, korzystanie z baz LEX (z zastrzeżeniami z § 2.3).
2. **Modyfikacje wewnętrzne.** Dostosowywanie konfiguracji (`operator_config.py`, parametry uruchomieniowe, profile pism, schematy walidacji) do specyfiki własnej praktyki — pod warunkiem że modyfikacje nie są dystrybuowane poza krąg Licencjobiorcy.
3. **Tworzenie pism.** Wnoszenie do sądów i organów Pism Procesowych wygenerowanych przez DanacoDraft. Pisma te, po ich finalizacji przez Operatora, **stanowią jego własność intelektualną** w zakresie przejawiającej się w nich oryginalnej twórczości i mogą być swobodnie publikowane (np. w bazach orzeczniczych po zakończeniu sprawy).
4. **Kopia zapasowa.** Wykonywanie kopii zapasowych Systemu na własnych nośnikach Licencjobiorcy, w celach archiwalnych i zabezpieczających.
5. **Korzystanie kolektywne w kancelarii.** W przypadku gdy Licencjobiorcą jest kancelaria adwokacka, radcowska lub spółka prawnicza — udostępnianie Systemu wszystkim adwokatom, radcom prawnym, aplikantom oraz pracownikom administracyjnym tej kancelarii (objętym wewnętrzną tajemnicą zawodową), na potrzeby wewnętrzne kancelarii.

### 3.2. Czego nie wolno

1. **Redystrybucja.** Sprzedaży, najmu, dzierżawy, wypożyczania, dystrybuowania ani jakiegokolwiek innego udostępniania Systemu osobom trzecim (poza kręgiem określonym w § 3.1 pkt 5).
2. **Sublicencjonowanie.** Udzielania dalszych licencji na System — w całości lub w częściach.
3. **Komercjalizacja produktu.** Tworzenia konkurencyjnych rozwiązań na podstawie Kodu Autorskiego, w szczególności poprzez inżynierię wsteczną, dekompilację lub analizę architektury w celu reprodukcji.
4. **Naruszanie integralności znaków.** Korzystania ze znaków towarowych „Danaco", „Danaco Core CRS", „Danaco LexAI Pro", „Danaco LEX", „Danaco Docx" w sposób mogący sugerować autoryzację, partnerstwo lub powiązanie z Wydawcą bez wyraźnej, pisemnej zgody.
5. **Usuwanie informacji prawnoautorskich.** Usuwania nagłówków, stopek, plików `LICENCJA.md`, `PACKAGE.json` ani jakichkolwiek innych oznaczeń autorstwa i pochodzenia.
6. **Obejście zabezpieczeń.** Modyfikowania kodu w sposób mający na celu obejście walidacji bramek jakości DanacoAudit (Gate 0–4), systemu blokad ani twardych wymuszeń architekturalnych.

---

## § 4. Wyłączenie gwarancji i należyta staranność prawnika

### 4.1. System jako narzędzie wspomagające

System Danaco Core CRS jest **narzędziem wspomagającym** pracę pełnomocnika procesowego. Wyniki generowane przez System — w szczególności:

- subsumpcje prawne wytwarzane przez DanacoRatio,
- propozycje strategii procesowej (warianty A/B/C w PVP),
- automatycznie wyszukiwane wzmocnienia z baz LEX,
- projekty pism procesowych kompilowane przez DanacoDraft,
- bramki jakości DanacoAudit,
- mapy akt i karty kontrolne teczki

— **stanowią wyłącznie projekty robocze**, wymagające indywidualnej weryfikacji merytorycznej i akceptacji przez uprawnionego pełnomocnika procesowego przed jakimkolwiek wykorzystaniem w postępowaniu sądowym lub administracyjnym.

### 4.2. Należyta staranność po stronie Operatora

Operator korzystający z Systemu zobowiązany jest do zachowania **należytej staranności wynikającej z zawodowego charakteru jego działalności** (art. 355 § 2 Kodeksu cywilnego oraz odpowiednie przepisy korporacyjne). W szczególności Operator zobowiązany jest do:

1. weryfikacji każdej subsumpcji wygenerowanej przez DanacoRatio pod kątem jej zgodności z aktualnym stanem prawnym oraz okolicznościami konkretnej sprawy;
2. samodzielnej kontroli aktualności orzecznictwa wykorzystywanego jako Wzmocnienie LEX — bazy mogą zawierać orzeczenia oznaczone jako „nieaktualne" lub „uchylone" ze względu na zmiany legislacyjne lub dalsze orzecznictwo;
3. weryfikacji terminów procesowych — DanacoAudit Gate 1 wykonuje automatyczną kalkulację dla 21 najczęstszych konfiguracji `profil + reżim`, ale dla nieujętych konfiguracji walidacja jest deklaratywna; pełna odpowiedzialność za dotrzymanie terminów spoczywa na Operatorze;
4. samodzielnej redakcji finalnej pisma procesowego, kontroli komparycji, prawidłowości oznaczenia stron, wartości przedmiotu sporu, opłat sądowych i innych elementów obligatoryjnych właściwych dla danego rodzaju pisma.

### 4.3. Wyłączenie gwarancji

System dostarczany jest **„tak jak jest"** (_as is_) — Wydawca nie udziela żadnej gwarancji wyraźnej ani dorozumianej co do:

- przydatności Systemu do konkretnego celu,
- aktualności baz prawnych w stosunku do bieżącego stanu legislacji,
- bezbłędności wyników generowanych przez algorytmy analityczne,
- zgodności wyników z linią orzeczniczą sądu właściwego dla konkretnej sprawy.

### 4.4. Wyłączenie odpowiedzialności Wydawcy

W maksymalnym zakresie dopuszczalnym przez prawo, **Wydawca nie ponosi odpowiedzialności** za:

1. decyzje merytoryczne podjęte przez Operatora na podstawie wyników generowanych przez System;
2. konsekwencje procesowe takich decyzji, w tym przegranie sprawy, wymiar zasądzonej kary, oddalenie powództwa, odrzucenie skargi, niedotrzymanie terminu;
3. straty finansowe Licencjobiorcy lub jego klientów wynikające z korzystania z Systemu;
4. szkody osób trzecich, w szczególności klientów Licencjobiorcy, dochodzących roszczeń z tytułu odpowiedzialności zawodowej Operatora;
5. utratę danych w Vault z powodu awarii technicznej infrastruktury Licencjobiorcy lub błędów Operatora;
6. niedostępność lub nieaktualność zewnętrznych źródeł danych (LEX, ISAP, Portal Orzeczeń SN itd.).

---

## § 5. Ograniczenie odpowiedzialności

### 5.1. Górny limit odpowiedzialności

W zakresie, w jakim Wydawca może ponosić odpowiedzialność wobec Licencjobiorcy z jakiegokolwiek tytułu — kontraktowego, deliktowego lub innego — **maksymalna łączna kwota** takiej odpowiedzialności, niezależnie od liczby zdarzeń, z których odpowiedzialność może wynikać, ograniczona jest do **kwoty rzeczywiście uiszczonej przez Licencjobiorcę tytułem opłaty licencyjnej** w okresie 12 (dwunastu) miesięcy poprzedzających zdarzenie generujące roszczenie.

W przypadku Systemu udostępnionego nieodpłatnie — łączna odpowiedzialność Wydawcy ograniczona jest do **kwoty 1 000 PLN** (jednego tysiąca złotych).

### 5.2. Wyłączenie szkód pośrednich

Niezależnie od § 5.1, Wydawca w żadnym wypadku nie odpowiada za **szkody pośrednie**, **utracone korzyści**, **utratę reputacji**, **utratę klientów**, ani inne szkody następcze — także wtedy gdy o możliwości ich powstania został powiadomiony.

### 5.3. Wyłączenia statutowe

Niniejsze ograniczenia nie wyłączają odpowiedzialności Wydawcy w zakresie, w jakim takie wyłączenie nie jest dopuszczalne na podstawie bezwzględnie obowiązujących przepisów prawa, w szczególności:

- za szkodę wyrządzoną z winy umyślnej (art. 473 § 2 KC),
- za szkodę na osobie (art. 449 KC),
- z tytułu rękojmi konsumenckiej, gdy Licencjobiorcą jest konsument w rozumieniu art. 22¹ KC.

---

## § 6. Tajemnica zawodowa i ochrona danych osobowych

### 6.1. Architektura prywatności

System został zaprojektowany na zasadzie **privacy-by-design**:

- **wszystkie dane Vault są przechowywane wyłącznie lokalnie** na infrastrukturze Licencjobiorcy;
- **żaden moduł Systemu nie wysyła danych** do Wydawcy ani do podmiotów trzecich (poza interakcjami inicjowanymi przez Operatora — np. wywołania API LEX/Legalis przez Operatora w jego osobnej subskrypcji);
- **brak jest mechanizmu telemetrii**, logowania zdalnego, statystyk użycia, automatycznych aktualizacji modyfikujących Vault.

### 6.2. Status Wydawcy w rozumieniu RODO

W odniesieniu do danych osobowych zawartych w Vault (dane stron procesowych, świadków, biegłych) Wydawca **nie pełni funkcji administratora ani podmiotu przetwarzającego** w rozumieniu art. 4 RODO. Wydawca jest wyłącznie dostawcą oprogramowania, które Licencjobiorca instaluje i obsługuje samodzielnie.

Licencjobiorca pełni samodzielnie funkcję **administratora danych osobowych** wobec danych zawartych w Vault i odpowiada za:

- ustalenie podstawy prawnej przetwarzania (najczęściej art. 6 ust. 1 lit. b lub f RODO oraz art. 9 ust. 2 lit. f RODO w zakresie danych szczególnych kategorii);
- realizację praw osób, których dane dotyczą (art. 12–22 RODO);
- prowadzenie rejestru czynności przetwarzania (art. 30 RODO), o ile podlega temu obowiązkowi;
- bezpieczeństwo techniczne i organizacyjne przetwarzania (art. 32 RODO).

### 6.3. Tajemnica zawodowa

Korzystanie z Systemu nie wpływa na zakres tajemnicy zawodowej, której Operator jest zobowiązany przestrzegać. W szczególności:

- generowane przez System mapy akt, karty kontrolne i analizy prawne **stanowią materiał objęty tajemnicą zawodową** i podlegają tym samym rygorom ochrony co tradycyjne notatki i opracowania pełnomocnika;
- udostępnienie wyników wygenerowanych przez System osobom trzecim (np. mediator, biegły, drugi adwokat) wymaga zachowania właściwych zasad ujawniania tajemnicy.

---

## § 7. Bazy LEX — szczególne postanowienia operacyjne

### 7.1. Aktualność i kompletność

Wydawca dokłada należytych starań, aby bazy Danaco LEX odzwierciedlały aktualny stan prawa i orzecznictwa, **lecz nie gwarantuje absolutnej aktualności ani kompletności**. Każdy przepis i orzeczenie zawiera w swoich metadanych pole `data_konwersji` lub `data_aktu` — Operator zobowiązany jest do samodzielnej weryfikacji aktualności na dzień korzystania.

### 7.2. Status aktów normatywnych

Bazy `przepisy/` zawierają teksty jednolite ustaw publikowanych w Dzienniku Ustaw RP. Treść tych aktów jest **w pełni publicznie dostępna** poprzez ISAP (Internetowy System Aktów Prawnych) i Wydawca nie udziela żadnych dodatkowych praw do samych treści — przedmiotem ochrony jest wyłącznie infrastruktura opisana w § 2.2.

### 7.3. Status orzecznictwa

Bazy `orzecznictwo/` zawierają tezy i fragmenty uzasadnień orzeczeń sądowych. Treść tych orzeczeń jest **publicznie dostępna** przez Portal Orzeczeń SN, Portal Orzeczeń Sądów Powszechnych, Centralną Bazę Orzeczeń Sądów Administracyjnych. Wydawca nie udziela praw do samych treści tez — przedmiotem ochrony jest format zapisu (`<sygnatura>_<lex_nr>_<temat>.md`), strukturalne indeksy JSON oraz algorytmy parsowania i sortowania.

### 7.4. Status komentarzy doktrynalnych i linii orzeczniczych — **zastrzeżenie krytyczne**

Bazy `komentarze/` (33 pozycje) i `linie_orzecznicze/` (17 pozycji) zawierają **opracowania autorskie chronione prawnoautorsko** (zob. § 2.3). Pierwotne źródła tych materiałów to w szczególności:

- serwis informacji prawnej **LEX** wydawany przez Wolters Kluwer Polska sp. z o.o.,
- wydawnictwa C.H.Beck, LexisNexis Polska, Wolters Kluwer Polska,
- archiwa elektroniczne uniwersyteckich publikacji prawniczych.

Korzystanie z tych Materiałów Chronionych w ramach Systemu odbywa się **wyłącznie w granicach dozwolonego użytku własnego** Operatora prowadzącego konkretną sprawę procesową, na podstawie **odrębnej, aktualnej subskrypcji** Licencjobiorcy w odpowiednim systemie informacji prawnej.

**Niniejsza Licencja nie zastępuje takiej subskrypcji.** Brak posiadania ważnej subskrypcji w pierwotnym źródle (LEX, Legalis, lub innym), z którego pochodzą Materiały Chronione, może skutkować **odpowiedzialnością prawnoautorską Licencjobiorcy** wobec wydawcy pierwotnego — Wydawca nie ponosi w tym zakresie żadnej odpowiedzialności.

#### 7.4.1. Architektura dystrybucji od v0.5.0 (R0)

Od wersji 0.5.0 ekosystem rozdziela dystrybucję na **trzy warianty**, aby uniknąć ryzyka nieumyślnego korzystania z Materiałów Chronionych bez subskrypcji:

1. **`engine.skill`** — wyłącznie kod silnika analitycznego (Brief→Compas→Ratio→Contra→Draft→Zarzuty→Audit) wraz z indeksami publicznymi przepisów i orzecznictwa. **Bez** komentarzy i linii orzeczniczych. Plik artefaktu liczy ~250 KB.
2. **`full.skill`** — silnik plus pełen pakiet baz, w tym Materiały Chronione. Dystrybucja **wyłącznie dla operatorów posiadających ważną subskrypcję** w pierwotnym źródle.
3. **`bazy-chronione.tar.gz`** — wyłącznie warstwa chroniona (komentarze + linie orzecznicze) jako osobne archiwum (~3 MB). Może być dograne do `engine.skill` przez operatora posiadającego subskrypcję.

Silnik automatycznie wykrywa stan baz przez `LexNavigator.status_baz()`. Tryb `'tylko_publiczne'` (gdy `bazy_chronione.tar.gz` nie zostało rozpakowane) jest **legalną konfiguracją bez subskrypcji** — funkcja `wzmocnij()` zwraca wówczas wyłącznie orzeczenia z baz publicznych.

### 7.5. Wzory pism

Bazy `wzory/` (34 pozycje) zawierają wzory pism procesowych. Status prawny tych wzorów jest **zróżnicowany** — niektóre stanowią opracowania własne Wydawcy (objęte ochroną w warstwie (a)), inne pochodzą z opracowań wydawnictw prawniczych lub powszechnie dostępnych źródeł. Operator korzystający z konkretnego wzoru zobowiązany jest do samodzielnej weryfikacji jego aktualności i adekwatności do konkretnej sprawy.

---

## § 8. Aktualizacje i wersjonowanie

### 8.1. Wydawanie aktualizacji

Wydawca zastrzega sobie prawo do wydawania aktualizacji Systemu — w formie nowych wersji (paczek `.skill`), poprawek, rozszerzeń baz LEX, nowych modułów. Aktualizacje są udostępniane Licencjobiorcy bezpłatnie lub odpłatnie, na zasadach każdorazowo określanych przez Wydawcę.

### 8.2. Brak obowiązku aktualizacji

Wydawca nie jest zobowiązany do wydawania aktualizacji w żadnej ustalonej częstotliwości. Niewydanie aktualizacji nie stanowi naruszenia niniejszej Licencji.

### 8.3. Zachowanie wsteczne

Aktualizacje Systemu zachowują maksymalną kompatybilność wsteczną z istniejącymi Vault — dane spraw zapisane przez wcześniejsze wersje powinny pozostawać czytelne dla wersji nowszych. Wydawca nie gwarantuje jednak takiej kompatybilności w razie istotnych zmian architektury (`major version change`).

---

## § 9. Czas trwania i rozwiązanie licencji

### 9.1. Czas trwania

Licencja udzielana jest na **czas nieoznaczony**, z zastrzeżeniem postanowień § 9.2.

### 9.2. Wypowiedzenie

Niniejsza Licencja **wygasa automatycznie** z chwilą:

1. naruszenia przez Licencjobiorcę któregokolwiek z istotnych postanowień § 2.3, § 3.2, § 6 lub § 7.4 — bez konieczności składania osobnego oświadczenia woli przez Wydawcę;
2. ogłoszenia upadłości Licencjobiorcy lub Wydawcy;
3. zrzeczenia się Licencji przez Licencjobiorcę.

W przypadku wygaśnięcia Licencji Licencjobiorca zobowiązany jest **niezwłocznie zaprzestać korzystania z Systemu** i **trwale usunąć** wszystkie kopie Kodu Autorskiego ze swojej infrastruktury. Vault z danymi spraw pozostaje własnością Licencjobiorcy i nie podlega obowiązkowi usunięcia.

---

## § 10. Postanowienia końcowe

### 10.1. Prawo właściwe

Niniejsza Licencja podlega prawu **Rzeczypospolitej Polskiej**. W sprawach nieuregulowanych zastosowanie mają w szczególności: PrAut, ustawa o ochronie baz danych, Kodeks cywilny, RODO oraz odpowiednie ustawy korporacyjne regulujące wykonywanie zawodów prawniczych.

### 10.2. Jurysdykcja

Wszelkie spory wynikające z niniejszej Licencji lub z nią związane będą rozstrzygane przez **sąd powszechny właściwy dla siedziby Wydawcy**.

### 10.3. Klauzula salwatoryjna

Jeżeli którekolwiek z postanowień niniejszej Licencji okaże się nieważne lub niewykonalne, **pozostałe postanowienia zachowują pełną moc**. Strony zobowiązują się zastąpić postanowienie nieważne postanowieniem wykonalnym, najbardziej zbliżonym pod względem celu gospodarczego.

### 10.4. Forma zmian

Zmiany niniejszej Licencji wymagają **formy pisemnej pod rygorem nieważności**, z zastrzeżeniem że Wydawca może wydać **kolejną wersję Licencji** dołączaną do nowych wersji Systemu — w takim przypadku korzystanie przez Licencjobiorcę z nowej wersji Systemu oznacza akceptację nowych warunków licencyjnych.

### 10.5. Pierwszeństwo wersji językowej

Niniejsza Licencja sporządzona została w języku polskim. W razie ewentualnego tłumaczenia na inny język, **wersja polska ma pierwszeństwo** przy wykładni postanowień.

### 10.6. Całość porozumienia

Niniejsza Licencja stanowi **całość porozumienia** między Wydawcą a Licencjobiorcą w przedmiocie korzystania z Systemu i zastępuje wszelkie wcześniejsze ustalenia, oświadczenia i umowy w tym zakresie — z wyjątkiem ewentualnej **odrębnej umowy licencyjnej** zawartej na piśmie między Stronami, której postanowienia mają pierwszeństwo.

---

## § 11. Kontakt i obsługa licencyjna

**Wydawca:**

> **Danaco Holding Group sp. z o.o.**
> Członek grupy kapitałowej **Danaco Group**
> Reprezentowana przez:
> adw. Dariusz Naharnowicz
> Kancelaria adwokacka
> ul. gen. J. Hallera 81, 43-400 Cieszyn
>
> e-mail: dnaharnowicz@naharnowicz.com.pl
> ePUAP: DariuszNaharnowicz
> e-Doręczenia: AE:PL-70381-43221-RDVWF-16
> tel.: +48 511 768 001

**Sprawy licencyjne:**

W sprawach związanych z:
- nabyciem licencji rozszerzonej (`enterprise`),
- udzieleniem zezwolenia na działania wykraczające poza zakres niniejszej Licencji (§ 3.1),
- zgłoszeniem naruszeń praw autorskich,
- wnioskami o aktualizacje, wsparcie techniczne, modyfikacje,
- zgłoszeniem błędów krytycznych w Systemie,

prosimy o kontakt pod wskazanym wyżej adresem korespondencyjnym lub elektronicznym.

**Termin odpowiedzi** w sprawach licencyjnych: **14 dni** od otrzymania zgłoszenia.

---

**Wersjonowanie niniejszej Licencji:**

| Wersja | Data | Główne zmiany |
|---|---|---|
| 1.0 | 30 kwietnia 2026 r. | Pierwsza wersja licencji proprietary |
| **2.0** | **1 maja 2026 r.** | **Pełna restrukturyzacja: 11 paragrafów, rozdzielenie 4 warstw materiału, klauzule RODO, tajemnicy zawodowej, ograniczenia odpowiedzialności, klauzula krytyczna o Materiale Chronionym Osób Trzecich (§ 2.3 i § 7.4), klauzula indemnifikacyjna, definicje** |

---

© 2026 **Danaco Holding Group sp. z o.o.** — członek grupy kapitałowej **Danaco Group**.
**Wszelkie prawa zastrzeżone.** _All rights reserved._

Niniejszy dokument stanowi integralną część paczki `danaco-core-crs.skill` w wersji 0.4.2 i kolejnych.
