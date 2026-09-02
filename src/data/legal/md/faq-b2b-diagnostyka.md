# FAQ — Diagnostyka i AI

### Czym jest diagnostyka 7 warstw?

To automatyczna analiza sprawy w siedmiu warstwach — od kwestii formalnych (doręczenia, skład sądu, właściwość, terminy) po meritum (podstawy zaskarżenia, argumenty, orzecznictwo). System nie zakłada co jest ważne — sprawdza wszystko. Zaczyna od rzeczy, które większość prawników pomija z rutyny. Tam bywają ukryte argumenty, które zmieniają wynik.

### Na jakim modelu AI opiera się platforma?

Danaco Core korzysta z własnego modelu Qwen 2.5 72B z dedykowanym fine-tuningiem na prawie polskim. To nie jest „nakładka na GPT" — to model trenowany specjalnie pod rozumowanie prawnicze, hostowany na własnych serwerach GPU w Europie. Jeden model obsługuje wszystkie funkcje platformy.

### Czy mogę zaufać wynikom AI?

Model generuje wyniki z powołaniem na konkretne przepisy i sygnatury orzeczeń — możesz je zweryfikować. System podaje siłę argumentu (wysoka/średnia/niska) i wskazuje na czym się opiera. Hard Controller (7 bramek jakości) nie pozwala na wygenerowanie pisma bez przejścia pełnej diagnostyki. Ostateczna decyzja zawsze należy do prawnika — AI dostarcza materiał do oceny.

### Czy AI może się pomylić?

Tak — jak każde narzędzie i jak każdy prawnik. Dlatego system jest zaprojektowany tak, żeby pomyłka była wykrywalna: podaje źródła, pokazuje rozumowanie, linkuje do orzecznictwa. Hard Controller wymaga zatwierdzenia strategii procesowej przez prawnika zanim powstanie pismo. AI nie działa autonomicznie — współpracuje z prawnikiem.

### Co to jest Hard Controller?

Siedem bramek jakości (CP-0 do CP-6) wbudowanych w platformę. Blokują przejście do kolejnego etapu pracy nad sprawą gdy poprzedni jest niekompletny. CP-0: sprawa zarejestrowana z dokumentem. CP-3: diagnostyka zakończona. CP-5: rygory formalne pisma spełnione. CP-6: pismo gotowe do złożenia. Bramki są niepomijalne — żaden element interfejsu ich nie obchodzi. To odpowiednik checklisty pilota przed startem.

### Czy diagnostyka działa na każdym typie sprawy?

Diagnostyka 7 warstw działa na sprawach cywilnych, karnych, administracyjnych, gospodarczych i pracowniczych. Warstwy formalne (doręczenia, terminy, skład) są uniwersalne. Warstwy merytoryczne dostosowują się do kategorii sprawy.

### Jak szybko działa diagnostyka?

Diagnostyka pełnej sprawy (7 warstw) trwa od kilku do kilkunastu minut, zależnie od objętości akt. Wyniki pojawiają się na bieżąco — warstwa po warstwie, w czasie rzeczywistym. Nie musisz czekać na koniec diagnostyki żeby zobaczyć pierwsze ustalenia.

### Czy mogę uruchomić diagnostykę ponownie?

Tak. Po dodaniu nowych dokumentów, po zmianie strategii lub po pojawieniu się nowego orzecznictwa — możesz uruchomić diagnostykę ponownie. System porówna nowe wyniki z poprzednimi i wskaże co się zmieniło.

### Skąd AI bierze orzecznictwo?

Z LEX Omega — profesjonalnej bazy wiedzy prawnej (Wolters Kluwer). Dostęp live, w czasie rzeczywistym, w ramach subskrypcji Danaco Core. Historyczne brzmienie przepisów na dowolną datę. System nie „pamięta" orzecznictwa z treningu — odpytuje aktualną bazę przy każdej analizie.

### Czy mogę kwestionować wynik diagnostyki?

Oczywiście. Pan Paragraf (agent AI platformy) wyjaśni dlaczego ocenił siłę argumentu na danym poziomie, pokaże źródła i zaproponuje głębsze przeszukanie. System jest zaprojektowany jako partner do dyskusji, nie wyrocznia. Prawnik weryfikuje, ocenia, decyduje.

### Co jeśli moja sprawa nie pasuje do żadnej kategorii?

System pytania wstępne pozwalają określić charakter sprawy. Jeśli sprawa jest hybrydowa (np. element cywilny i karny jednocześnie) — diagnostyka obsługuje to jako odrębne wątki z odrębnymi warstwami. Nie ma sprawy, która „nie pasuje" — jest tylko kwestia złożoności analizy.
