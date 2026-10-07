---
name: danaco-contract-case
description: >-
  Kontrakt agenta etapu wejściowego pipeline bazowego: ramowanie procesowe sprawy
  (reżim, terminy, koszty, powiązania) oraz inicjacja plików prawdy (danaco-vault,
  danaco-index, danaco-log). Definiuje delegaturę bazową (nowa sprawa — brama wejściowa
  pipeline) oraz delegaturę delta (weryfikacja metryki sprawy wobec zapalnika) dla
  agenta danaco-agent-case. Cztery moduły (M1–M4); zasila bramki 0 (reżim — krytyczna),
  1 (terminy i koszty — krytyczna) oraz 7 (powiązania, res iudicata).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt Agenta Etapu Case

> **Zasada:** 1 kontrakt = 1 agent = 1 etap = 1 dokument z 2 delegaturami.
> Struktura wg [`_schema.md`](_schema.md): CZĘŚĆ I (delegatura bazowa) + CZĘŚĆ II (delta).

---

## 0. Rola etapu i metodyka (learning)

`danaco-case` to **brama wejściowa sprawy** — pierwszy etap pipeline bazowego. Jego
metodyczna istota to *prawidłowe ramowanie procesowe*: zanim ktokolwiek zacznie
analizować akta, budować subsumpcję czy projektować strategię, sprawa musi być
osadzona w trzech wymiarach, które determinują WSZYSTKO, co dalej:

1. **Reżim procesowy** — czy to KPC, KPA/PPSA, KPK? Od tego zależy właściwość sądu,
   tryb, hierarchia orzecznictwa (R7 w ratio), rozkład ciężaru dowodu (akta M6) oraz
   dopuszczalne środki zaskarżenia. Błąd reżimu = błąd kaskadowy w całym pipeline.
2. **Czas** — terminy materialne (przedawnienie) i procesowe. Pismo wniesione po
   terminie przedawnienia naraża na zarzut peremptoryjny; pismo po terminie procesowym
   bywa bezskuteczne (prekluzja). Czas trzeba policzyć NA WEJŚCIU, bo determinuje, czy
   w ogóle warto budować linię.
3. **Koszty i ryzyko** — WPS, opłata, wynagrodzenie pełnomocnika, ryzyko zwrotu kosztów
   przeciwnikowi (art. 98 KPC). To wejście do modelu ekonomicznego linii (EV, P8) w
   strategii.

**Dlaczego case inicjuje pliki prawdy:** przy nowej sprawie `danaco-vault`,
`danaco-index`, `danaco-log` są puste. `danaco-case` (przez `danaco-tool-sprawa-init`)
tworzy ich strukturę z metadanymi. Od tej chwili każda kolejna operacja systemu
*odnosi się* do tego fundamentu. Case nie produkuje argumentacji — produkuje
**rzetelną metrykę sprawy**, na której budują wszyscy następni.

| Pole NAGŁÓWKA | Wartość |
|---|---|
| Etap | `danaco-case` |
| Agent | `danaco-agent-case` |
| Vault roboczy | `danaco-agent-vault` (sekcja: `case`) |
| Pipeline | SEKWENCYJNY — 4 moduły (M1–M4) |
| Bramki | 0 (reżim), 1 (terminy+koszty), 7 (powiązania) |
| Pozycja w sekwencji | **PIERWSZY** — inicjuje pipeline i pliki prawdy |
| Zależność | BRAK wstępnej (case otwiera sprawę; vault poprzedników puste) |

<!-- DANACO:KONTRAKT:START — generowane z danaco_kontrakty; nie edytuj recznie -->
### 0a. Kontrakt agregowany etapu (źródło: `danaco_kontrakty`, auto-generowane)

> Sekcja generowana z `etapy_runtime.kontrakt_etapu('case')` — suma kontraktów
> wszystkich komponentów wgranych do tego etapu. Nie edytuj ręcznie: zmiana progu w
> `danaco_wspolne/progi.py` lub reguły/zakazu w `danaco-kontrakty/*.yaml` propaguje
> się tu przez `skrypty/generuj_instrukcje.py`. Uzupełnia (nie zastępuje) mandatową
> strukturę `_schema.md` — atrybucja per komponent zachowana w tabeli progów.

**Bramki (suma z komponentów etapu):** 0, 1, 7

#### Reguły jakościowe (suma kontraktów komponentów)
- Ustal reżim procesowy i rolę procesową operatora (aktywna/pasywna wg reżimu).
- Oblicz terminy i przedawnienie względem daty bieżącej — nie deklaratywnie.
- Ustal właściwość rzeczową, miejscową i funkcjonalną oraz forum.
- Wartość przedmiotu sporu (WPS) i opłatę wstępną — gdy dotyczy.

#### Zakazy (suma kontraktów komponentów)
- Nie zakładaj reżimu domyślnego — wymuś ustalenie z operatorem.

#### Progi liczbowe (wymuszane, z atrybucją per komponent)
_Brak progów liczbowych stałych — kontrakty komponentów tego etapu są jakościowe (reguły/zakazy powyżej)._
<!-- DANACO:KONTRAKT:END -->

---

## CZĘŚĆ I — DELEGATURA BAZOWA ETAPU

### ① Warunek wejścia (bazowe)

Każda nowa sprawa. Wywołany jako PIERWSZY etap pipeline bazowego. Agent inicjuje strukturę
plików prawdy. Brak wymagań wstępnych — case nie czyta vault poprzednich etapów (są
puste). Przy wznowieniu przerwanego pipeline bazowego agent odczytuje istniejący vault.

### ② Specyfikacja wejścia

```
Z promptu orchestratora:
    dane stron:     powód / pozwany / interwenient / organ / pełnomocnicy
                    (pełna nazwa · adres · NIP · KRS · PESEL osoby fiz.)
    rodzaj sprawy:  cywilna / administracyjna / karna / gospodarcza / pracownicza
    cel procesowy:  zasądzenie / oddalenie / uchylenie / zmiana / zabezpieczenie / stwierdzenie
    akta wejściowe: pliki PDF, skany, dokumenty wejściowe (ścieżki VPS)

Z VPS:
    vault / index / log:  puste (nowa sprawa) lub odczytywane (wznowienie)

Inicjacja obligatoryjna:
    danaco-tool-sprawa-init → struktura vault/index/log z metadanymi
```

---

### ③ Moduły operacyjne

#### M1 — Inicjacja sprawy i rejestru

**Cel:** Otwarcie sprawy, ewidencja stron, inicjacja plików prawdy.

**Skille agenta:**

- Identyfikacja stron z pełnymi danymi: powód / pozwany / interwenient uboczny (art. 76
  KPC) / organ / pełnomocnicy — nazwa + adres + NIP + KRS (osoby prawne) / PESEL (osoby
  fizyczne).
- Oznaczenie rodzaju i trybu postępowania: cywilny / administracyjny / karny / sprawy
  wyspecjalizowane (gospodarcze art. 458⁵ i n. KPC, pracownicze, rodzinne).
- Przypisanie: sygnatura + sąd + data wszczęcia + instancja (I / II / kasacyjna / WSA / NSA).
- Tworzenie struktury vault/index/log z obligatoryjnymi metadanymi (timestamp, agent, hash).
- Ewidencja dokumentów wejściowych w `danaco-index`: nazwa + data + typ + treść kluczowa +
  hash SHA-256 (każdy dokument = jeden wpis indeksu, podstawa kontroli integralności).

**Narzędzia:**

| Narzędzie | Wywołanie | Cel |
|---|---|---|
| `danaco-tool-sprawa-init` | WRITE (jednorazowe) | Inicjacja repo i struktury plików prawdy |
| `danaco-tool-sprawa-zapisz` | WRITE | Zapis danych ewidencyjnych do `vault.case` |
| `danaco-tool-hash` | READ + weryfikacja | Sumy kontrolne dokumentów wejściowych |

**Bramki:** — (dane wyjściowe dopiero powstają — nic do weryfikacji)

---

#### M2 — Właściwość i dopuszczalność

**Cel:** Weryfikacja drogi sądowej, właściwości sądu, reżimu procesowego.

**Skille agenta:**

- **Właściwość rzeczowa:** SO / SR / WSA / NSA / sąd szczególny — z podstawą prawną
  (art. 16–17 KPC; PPSA art. 3 i n.). Reguła: SR jako zasada, SO przy WPS > 100 000 zł
  i sprawach wymienionych w art. 17 KPC.
- **Właściwość miejscowa:** reguła ogólna (art. 27 KPC — miejsce zamieszkania/siedziby
  pozwanego) + wyjątki: właściwość przemienna (art. 31–37 KPC), wyłączna (art. 38–42 KPC),
  umowna (art. 46 KPC).
- **Postępowanie administracyjne:** organ I instancji → WSA → NSA (PPSA art. 13, art. 3 § 2).
- **Dopuszczalność drogi sądowej** per reżim — czy sprawa należy do kognicji sądu
  powszechnego, administracyjnego czy szczególnego (art. 199 § 1 pkt 1 KPC — odrzucenie
  pozwu przy niedopuszczalności drogi sądowej).
- **Tryb postępowania:** zwykły / nakazowy (art. 485 KPC) / upominawczy / EPU /
  nieprocesowy / administracyjny.
- Klasyfikacja pisma wszczynającego: pozew / wniosek / skarga / odwołanie.
- **Zdolność procesowa i sądowa** stron (art. 64–65 KPC): osoby fizyczne, prawne,
  ułomne osoby prawne (jednostki bez osobowości — art. 33¹ KC).
- Weryfikacja skuteczności wcześniejszych doręczeń wstępnych.
- **Normy ukryte:** przepisy o właściwości szczególnej mogące zmienić sąd właściwy.

**Narzędzia:**

| Narzędzie | Wywołanie | Cel |
|---|---|---|
| `danaco-tool-lex-szukaj` | READ | Normy o właściwości i dopuszczalności |
| `danaco-tool-lex-pakiet` | READ | Pakiet norm procesowych per reżim |
| `danaco-tool-lex-wiernosc` | READ | Weryfikacja cytatu 1:1 z bazy LEX |
| `danaco-tool-gate-audyt` | weryfikacja | Bramka 0 (reżim i dopuszczalność) |

**Bramki:** **0 (reżim i dopuszczalność — KRYTYCZNA).** FAIL = STOP etapu: bez
prawidłowego reżimu i potwierdzonej drogi sądowej cały dalszy pipeline jest oparty na
błędnym fundamencie.

---

#### M3 — Terminy materialne, procesowe i koszty wejściowe

**Cel:** Obliczenie terminów materialnych i procesowych; kalkulacja kosztów wejściowych.

**Skille — TERMINY MATERIALNE:**

- **Przedawnienie** per reżim:
  - cywilne: art. 118 i n. KC (zasada: 6 lat; roszczenia okresowe i związane z
    działalnością gospodarczą: 3 lata; koniec biegu na ostatni dzień roku
    kalendarzowego — art. 118 zd. 2 KC po nowelizacji 2018);
  - administracyjne: art. 77 i 79 KPA; art. 70 Ordynacji podatkowej (5 lat);
  - prawo pracy: art. 291 KP.
- Zdarzenia **przerywające** bieg (art. 123 KC): pozew/wniosek, uznanie roszczenia,
  wszczęcie mediacji.
- Zdarzenia **zawieszające** bieg (art. 121 KC): siła wyższa, małoletniość bez
  przedstawiciela, czas trwania władzy rodzicielskiej.
- Weryfikacja zachowania terminu wniesienia pisma wszczynającego.
- Przesunięcie terminów na dni robocze (art. 115 KC, art. 165 § 1 KPC — sobota/święto).

**Skille — KOSZTY:**

- **WPS** per reżim: sprawy o pieniądze (art. 19 KPC), niepieniężne (art. 22–24 KPC),
  administracyjne (wartość przedmiotu skargi).
- **Opłata sądowa:** stała / stosunkowa 5% (art. 13 UKSC — ustawa z 28.07.2005 o kosztach
  sądowych w sprawach cywilnych); opłaty w postępowaniu sądowoadministracyjnym.
- **Wynagrodzenie pełnomocnika** per rozporządzenia Ministra Sprawiedliwości (stawki
  minimalne wg WPS).
- **Ryzyko kosztowe:** obowiązek zwrotu kosztów przeciwnikowi (art. 98 KPC — zasada
  odpowiedzialności za wynik procesu).
- Podstawy **zwolnienia od kosztów** (art. 100–124 UKSC — sytuacja majątkowa).

**Narzędzia:**

| Narzędzie | Wywołanie | Cel |
|---|---|---|
| `danaco-tool-lex-szukaj` | READ | Normy o terminach, przedawnieniu, kosztach |
| `danaco-tool-lex-pakiet` | READ | Pakiet materiałów kosztowych |
| `danaco-tool-lex-wiernosc` | READ | Weryfikacja cytatu |
| `danaco-tool-gate-audyt` | weryfikacja | Bramka 1 (terminy + koszty) |

**Bramki:** **1 (terminy + koszty — KRYTYCZNA).** FAIL = STOP eksportu.

**Uwaga (spięcie międzyetapowe):** sekcja `koszty` zapisana do vault → **READ przez
`danaco-prognoza` (strategia)**. Zapewnia spójność kalkulacji kosztowej w modelu EV —
strategia nie liczy kosztów od nowa, lecz czyta wynik case.

---

#### M4 — Kontekst i powiązania [P3 — OCENA, nie inwentaryzacja] [danaco-korelacje — ⚠ TBD portfolio-indeks]

**Cel (P3):** Mapowanie powiązań **OCENIANE strategicznie** — nie inwentaryzacja, lecz
*osąd procesowy*. Różnica jest kluczowa: agent nie ma „wyliczyć powiązań”, lecz
odpowiedzieć, **które wzmacniają, a które osłabiają linię wiodącą** i z jakim skutkiem.

**Skille — POWIĄZANIA FORMALNE (res iudicata i litispendencja — osobna kategoria):**

```
RES IUDICATA (art. 366 KPC) — powaga rzeczy osądzonej:
    pytanie: czy przedmiot sporu był już prawomocnie rozstrzygnięty?
    test trójelementowy: identyczne strony + identyczne żądanie + identyczna podstawa
    OCENA binarna: BLOKUJE roszczenie / NIE BLOKUJE / MOŻLIWA PRÓBA OBEJŚCIA
    eksport: {res_iudicata: {ocena: BLOKUJE|NIE_BLOKUJE|OBEJSCIE, uzasadnienie}}

LITISPENDENCJA (art. 192 pkt 1 KPC) — zawisłość sprawy:
    pytanie: czy toczy się już postępowanie o to samo?
    skutek: zarzut procesowy → odrzucenie pozwu (art. 199 § 1 pkt 2 KPC)
    eksport: {litispendencja: {ocena: TAK|NIE, sygn_sprawy}}

ART. 386 § 6 KPC — związanie oceną prawną sądu II instancji:
    pytanie: czy sąd jest związany wcześniejszą oceną prawną i wskazaniami?
    eksport: {art_386_6: {ocena, zakres_zwiazania}}
```

**Skille — POWIĄZANIA INSTANCYJNE:**

- Historia instancyjna (I / II / kasacja / WSA / NSA).
- Wcześniejsze orzeczenia wiążące sąd (art. 386 § 6 KPC).
- Wniosek strategiczny: **które ogniwa linii wiodącej są już rozstrzygnięte lub wstępnie
  ocenione** (przekazywane do ratio jako kontekst kotwic).

**Skille — CROSS-PORTFOLIO [⚠ TBD-02 portfolio-indeks]:**

```
Warunek: IF portfolio-indeks NIE JEST dostępny:
    → sekcja POMINIĘTA (bramka 7 — POMINIĘTA z jawną adnotacją; NIE udaje PASS)
    → nie blokuje pipeline

Gdy portfolio-indeks dostępny:
    → wzorce precedensów wewnętrznych (inne sprawy tego samego podmiotu)
    → powiązanie z hipotezą obalającą z akta M4: czy wzorzec sprzeczności w narracji
      przeciwnika POWTARZA się w innych sprawach tego podmiotu? (sygnał systemowy)
    → OCENA STRATEGICZNA (nie inwentaryzacja):
        które korelacje WZMACNIAJĄ linię wiodącą — konkretne wnioski
        które OSŁABIAJĄ — ryzyko do uwzględnienia w strategii (EV)
```

**Narzędzia:**

| Narzędzie | Wywołanie | Cel |
|---|---|---|
| `danaco-tool-lex-szukaj` | READ | Sprawdzenie sygnatury / rejestru |
| `danaco-tool-sprawa-podgraf` | READ + WRITE | Węzeł grafu sprawy (powiązania) |
| `danaco-tool-gate-audyt` | weryfikacja | Bramka 7 (POMINIĘTA jeśli brak portfolio-ind.) |

**Bramki:** 7 (spójność powiązań — Wysoka; **POMINIĘTA** jeśli brak portfolio-indeksu).

---

### ④ Specyfikacja wyjścia (delegatura bazowa)

```
danaco-agent-vault (case):
    strony:            [{rola, nazwa, adres, nip|pesel, krs, pełnomocnik}]
    reżim_procesowy:   {właściwość_rzeczowa, właściwość_miejscowa, tryb, podstawa_norm}
    terminy_wejsciowe: {przedawnienie_typ, data_upływu, zdarzenia_przerwane[], prekluzja}
    koszty:            {wps, oplata, wynagrodzenie_pełn, ryzyko_kosztowe, zwolnienie}
    sygnatura:         {sąd, sygnatura, instancja, data_wszczecia}
    powiazania:        {res_iudicata, litispendencja, art_386_6, historia_inst[]}
    meta:              {timestamp, agent: danaco-agent-case, wywołanie: bazowe, hash}

danaco-index (inicjacja / uzupełnienie):
    {id_dokumentu, nazwa, data, typ, hash, status: nowy}

Artefakt PDF (autor: orchestrator):
    Karta identyfikacyjna sprawy — strony / reżim / terminy / koszty
```

### ⑤ Bramki finalne (delegatura bazowa)

| Nr | Przedmiot | Waga | Przy FAIL |
|---|---|---|---|
| 0 | Reżim i dopuszczalność | KRYTYCZNA | STOP etapu |
| 1 | Terminy i koszty | KRYTYCZNA | STOP eksportu |
| 7 | Spójność powiązań | Wysoka (POMINIĘTA jeśli brak portfolio-ind.) | Retry agenta |

Po 3× FAIL na bramce krytycznej → **takeover chirurgiczny (R2)** → STAN 2.

---

## CZĘŚĆ II — DELEGATURA DELTA ETAPU

### ① Warunek wejścia (delta)

Orchestrator nadaje wywołanie `delta`. Agent `danaco-agent-case` posiada poprzedni wynik
w `danaco-vault` (sekcja: case).

### ② KROK 0 — OBOWIĄZKOWY (przed jakimkolwiek modułem delta)

```
1. READ danaco-vault (sekcja: case) — poprzedni wynik agenta
2. READ opis_zapalnika z promptu orchestratora
3. READ klasa_zapalnika (A–E lub otwarta) + cel_adwersaryjny (PRZECIWNIK / SĄD / ORGAN)
4. TEST twardego warunku powrotu do akt (v2 — trójstanowy, §3 _schema):
       FALSE     → start od vault + streszczenia danaco-index
       UNCERTAIN → shallow-scan akt → IF pokrycie OK: FALSE ; IF brak: TRUE
       TRUE      → obligatoryjny powrót, gradacja G1/G2/G3 (klasa C: zawsze G3)
   Szczegóły: ../stages/delta/twardy-warunek-akt.md
```

### ③ Twardy warunek powrotu do akt (R6 — if/then)

Decyzja jest twarda (kontrakt, nie uznanie agenta). Dla case zapalnik dotykający stron,
przedmiotu sporu lub historii instancyjnej, którego źródła **nie ma w vault ani w
streszczeniach index**, wymusza powrót do akt wg gradacji. Niekorzystny wyrok (klasa C)
zawsze G3.

### ④ Zadania delta (weryfikacja, nie budowa od zera)

**ZAWSZE (niezależnie od klasy zapalnika):**

- Weryfikacja danych ewidencyjnych: czy nowe okoliczności wymagają aktualizacji stron,
  reprezentacji, sygnatur lub przedmiotu sporu.
- Weryfikacja harmonogramu terminów: czy zapalnik generuje nowe terminy procesowe
  (nowe pismo = nowy termin na odpowiedź / zaskarżenie).
- Weryfikacja właściwości i reżimu: czy zapalnik nie zmienia reżimu (środek zaskarżenia
  = inna instancja, inny sąd).

**WARUNEK SZCZEGÓLNY — zapalnik klasy C (niekorzystne rozstrzygnięcie sądu):**

```
→ aktualizacja sygnatur: nowe pismo / nowa instancja / nowa sygnatura
→ weryfikacja nowych terminów zaskarżeniowych:
    apelacja:         14 dni od doręczenia uzasadnienia (art. 369 KPC)
    zażalenie:        7 dni od doręczenia/ogłoszenia (art. 394 § 2 KPC)
    skarga kasacyjna: 2 miesiące od doręczenia (art. 398⁵ § 1 KPC)
    skarga do NSA:    30 dni od doręczenia wyroku WSA (art. 177 PPSA)
→ kalkulacja nowych kosztów: opłata od środka zaskarżenia
```

**WARUNEK SZCZEGÓLNY — zapalnik klasy E (stagnacja procesowa):**

```
→ obliczenie czasu bezczynności: danaco-tool-orchestrator-log (ostatnia czynność + data)
→ identyfikacja trybu skargi:
    ustawa z 17.06.2004 o skardze na naruszenie prawa strony do rozpoznania sprawy
      bez nieuzasadnionej zwłoki (art. 2 § 1 — toczące się postępowanie; art. 4 — sąd właściwy)
    KPA art. 37 (ponaglenie) / PPSA art. 52 (wyczerpanie środków zaskarżenia —
      przesłanka skargi) i art. 149 (rozstrzygnięcie WSA w przedmiocie
      bezczynności/przewlekłości)
→ weryfikacja zachowania terminu wniesienia skargi na przewlekłość
→ aktualizacja vault.case.reżim_procesowy o ścieżkę skargi
```

### ⑤ Wynik delta

| Kwalifikacja | Warunek | Zakres zmiany |
|---|---|---|
| `UTRZYMAJ` | Dane ewidencyjne, właściwość, reżim bez zmian | Brak (wpis log) |
| `KORYGUJ` | Sekcja nieaktualna (nowa instancja, nowa sygnatura) | Sekcja + wyjaśnienie |
| `UZUPEŁNIJ` | Nowe terminy/dane per zapalnik (additive) | Append do sekcji |
| `DODATKOWY` | Nowy byt obok istniejącego (np. równoległa skarga) | `vault.case_dodatkowy` |
| `WYCOFANIE` (R5) | Linia upadła, warunki kumulatywne spełnione | Oryginał UTRZYMAJ + sekcja wycofanie; STOP + eskalacja |

### ⑥ Vault roboczy delta

`danaco-agent-vault-delta` — WRITE, nowy per sesja delta. NIE nadpisuje wyniku bazowego.
Integracja do `danaco-vault` = kompetencja orchestratora (poprzednia + delta).

### ⑦ Bramki finalne (delegatura delta — na sekcjach zmienionych)

| Nr | Przedmiot | Waga | Przy FAIL |
|---|---|---|---|
| 0 | Reżim (jeśli zmieniony przez zapalnik) | KRYTYCZNA | STOP |
| 1 | Terminy (nowe terminy z zapalnika) | KRYTYCZNA | STOP |
| 7 | Spójność grafu (jeśli nowe powiązania) | Wysoka | Retry |

---

## Powiązania

- Wzorzec: [`_schema.md`](_schema.md)
- Następny etap: [`danaco-contract-akta.md`](danaco-contract-akta.md) (czyta `vault.case`)
- Konsument kosztów: `danaco-contract-strategia.md` (czyta `vault.case.koszty`)
- Master: [`danaco-contract-orchestrator.md`](danaco-contract-orchestrator.md)
- Delta: `../stages/delta/twardy-warunek-akt.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
