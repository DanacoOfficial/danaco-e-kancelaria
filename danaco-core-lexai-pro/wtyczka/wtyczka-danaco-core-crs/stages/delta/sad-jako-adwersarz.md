---
name: sad-jako-adwersarz
description: >-
  Opis przypadku szczególnego delty, w którym sąd lub organ staje się nieformalnym adwersarzem: klasa
  C (niekorzystne rozstrzygnięcie do zaskarżenia) i klasa E (stagnacja). Wyjaśnia zasadę dwóch celów
  adwersaryjnych klasy C (strona przeciwna utrzymana, sąd jako wątek dodatkowy) oraz implikacje dla
  etapów: akta (dekompozycja uzasadnienia, warunek G3), ratio (uchybienia, kotwice), strategia
  (nowa linia zaskarżenia), sad (replika II instancji) i redakcja (format zarzutu). Zamyka
  kontrprzykładami.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Sąd jako Adwersarz — Przypadek Szczególny (Klasa C / Klasa E)

> Powiązania: [`SKILL.md`](SKILL.md) · [`zapalnik.md`](zapalnik.md) · [`zasada-delta.md`](zasada-delta.md) · [`pipeline-delta.md`](pipeline-delta.md) · [`stagnacja-procesowa.md`](stagnacja-procesowa.md) · [`learning/sad-jako-adwersarz.md`](learning/sad-jako-adwersarz.md)

---

## 1. Kiedy sąd staje się adwersarzem

```
KLASA C: zapalnik = NIEKORZYSTNE ROZSTRZYGNIĘCIE sądu
         (wyrok / postanowienie / zarządzenie) → cel = SĄD (nieformalny adwersarz)
KLASA E: zapalnik = STAGNACJA / bezczynność sądu lub organu
         → cel = SĄD / ORGAN → skarga na przewlekłość (patrz stagnacja-procesowa.md)
```

W biegu bazowym i większości zapalników (klasy A, B) **jeden cel** adwersaryjny = strona przeciwna.
W klasie C/E cel przesuwa się na **sąd / organ** — który nie jest formalną stroną, ale którego
rozstrzygnięcie (lub bezczynność) trzeba „obalić" środkiem zaskarżenia / skargą.

```
   BIEG BAZOWY i klasy A/B:  cel = STRONA PRZECIWNA   (JEDEN CEL)
   Klasa C / E aktywna:      cel = SĄD / ORGAN        (nieformalny adwersarz)
```

---

## 2. DWA CELE ADWERSARYJNE — zasada krytyczna (klasa C)

```
Tryb DODATKOWY: oryginał (linia vs. strona przeciwna) UTRZYMAJ bez zmian.
NOWA SEKCJA wątku PIONOWEGO: zaskarżenie vs. sąd — ADDITIVE, nie zastępujące.

Metodyki ratio / strategia / sad / redakcja obsługują OBYDWA:
    CEL 1: strona przeciwna   (oryginalna — UTRZYMAJ, NIE dotykana)
    CEL 2: sąd / rozstrzygnięcie (NOWY wątek pionowy — DODATKOWY)

Agent NIE zastępuje analizy vs. przeciwnika — UZUPEŁNIA ją wątkiem vs. sądowi.
```

> **Dlaczego dwa cele, nie jeden.** Apelacja nie kasuje sporu z przeciwnikiem — toczy się **ponad** nim,
> w wyższej instancji. Linia merytoryczna vs. przeciwnik nadal obowiązuje (sąd II instancji ją rozpozna);
> dochodzi **nowa** warstwa: zarzuty pod adresem rozstrzygnięcia sądu I instancji. Skasowanie oryginału
> = utrata dorobku analizy i ryzyko, że w II instancji zabraknie linii merytorycznej.

---

## 3. Implikacje per etap delta (klasa C)

### danaco-agent-akta — delegatura delta

```
→ uzasadnienie wyroku / postanowienia analizowane jako NARRACJA ADWERSARYJNA
→ 6-WYMIAROWA dekompozycja rozumowania sądu:
    FAKTYCZNY:      jakie fakty sąd uznał za udowodnione / pominął
    PRAWNY:         jak sąd zastosował prawo — trafnie / błędna kwalifikacja?
    DOWODOWY:       jakie dowody uwzględnił / pominął / odrzucił i dlaczego (art. 233 §1 KPC)
    CHRONOLOGICZNY: czy oś czasu odtworzona przez sąd spójna z aktami?
    PODMIOTOWY:     jak sąd ocenił wiarygodność stron — uzasadnione / nie?
    CELOWOŚCIOWY:   jaka logika prowadzi do wyniku — co uzasadnia rozstrzygnięcie?
→ identyfikacja BŁĘDÓW, sprzeczności, przemilczeń i uchybień sądu
→ TWARDY WARUNEK: G3 obligatoryjnie (pełna analiza akt — patrz twardy-warunek-akt.md §4)
```

### danaco-agent-ratio — delegatura delta

```
→ identyfikacja UCHYBIEŃ PRAWNYCH sądu:
    naruszenie prawa MATERIALNEGO (błędna wykładnia / pominięcie normy)
    naruszenie prawa PROCESOWEGO (art. 379 KPC — nieważność; inne uchybienia mające wpływ na wynik)
    BŁĄD w ustaleniach faktycznych (sprzeczność z materiałem dowodowym — art. 233 §1 KPC)
→ kotwica 5-elementowa (norma/próg/fakt/dowód/skutek) PER KAŻDY potencjalny zarzut zaskarżenia
→ ranking uchybień wg wagi i szansy skuteczności zarzutu (R7)
```

### danaco-agent-strategia — delegatura delta

```
→ NOWA linia per zaskarżenie (tryb DODATKOWY):
    kontrargumentacja = obrona wyroku przez sąd II instancji (przewidywana replika)
    armata = najsilniejszy zarzut zaskarżenia (R10 — salwa najmocniejszych zarzutów)
    prognoza: UTRZYMANIE / ZMIANA / UCHYLENIE per środek zaskarżenia
→ most argumentacyjny: WSKAZUJE NORMĘ + POPIERA AUTORYTETEM (orzecznictwo z LEX, bramka 3)
```

### danaco-agent-sad — delegatura delta

```
→ teza obalająca = REPLIKA SĄDU II INSTANCJI na zarzuty zaskarżenia
→ werdykt:
    BRONI SIĘ    → zarzuty zaskarżenia mają szanse (linia gotowa)
    UPADA        → potrzeba WZMOCNIENIA zarzutów (pętla strategia⇄sad)
    DO PRZEBUDOWY→ wada architektoniczna — ZMIEŃ środek zaskarżenia lub linię zarzutów
→ PETL×3; vault: iteracja_delta_N (NIENADPISYWALNA)
```

### danaco-agent-redakcja — delegatura delta

```
→ typ pisma: apelacja (art. 367 KPC) / zażalenie (art. 394 KPC) /
             skarga kasacyjna (art. 398¹ KPC) / skarga do WSA (art. 3 §2 PPSA)
→ zarzuty: format 3-ELEMENTOWY per uchybienie sądu:
    (1) przepis naruszony  (2) na czym naruszenie polega  (3) wpływ na wynik sprawy
→ pismo DODATKOWE (oryginał I instancji / analiza vs. przeciwnik zachowane bez zmian)
```

---

## 4. Schemat — dwa cele, jeden vault

```
                    ZAPALNIK = niekorzystny wyrok (klasa C)
                                 │
              ┌──────────────────┴──────────────────┐
              ▼                                      ▼
     CEL 1: STRONA PRZECIWNA              CEL 2: SĄD (rozstrzygnięcie)
     (oryginał — UTRZYMAJ)               (nowy wątek pionowy — DODATKOWY)
              │                                      │
     vault.[etap] (bez zmian)            vault.[etap]_dodatkowy (zaskarżenie)
              │                                      │
              └──────────────┬───────────────────────┘
                             ▼
                 redakcja-delta → APELACJA / ZAŻALENIE
                 (oryginał merytoryczny + zarzuty vs. sąd)
```

---

## 5. LEARNING — jak myśleć, gdy przeciwnikiem jest sąd

> **Wzorzec.** Niekorzystne rozstrzygnięcie czytaj **dwukrotnie**: raz jako wynik (co przegraliśmy),
> raz jako **tekst do obalenia** (gdzie sąd pobłądził). Apelacja nie powtarza pozwu — atakuje
> **rozumowanie** sądu: błędną wykładnię, pominięty dowód, sprzeczność ustaleń.

> **Kontrprzykład 1.** „Przegraliśmy, więc piszę nową, lepszą wersję pozwu". BŁĄD — w II instancji nie
> składa się nowego pozwu, lecz **zarzuty** wobec wyroku. Format 3-elementowy: przepis → naruszenie →
> wpływ na wynik.

> **Kontrprzykład 2.** „Skoro zaskarżamy, kasuję analizę vs. przeciwnik". BŁĄD — to DWA cele. Oryginał
> (merytoryka vs. przeciwnik) UTRZYMANY; zaskarżenie to ADDITIVE wątek pionowy.

> **Kontrprzykład 3.** „Wymienię wszystkie możliwe uchybienia sądu". BŁĄD — R7 (ranking siły) i R10
> (armata): zaskarżenie oparte na 1–3 **najsilniejszych** zarzutach jest skuteczniejsze niż lista
> słabych. Sąd II instancji szybciej oddala „strzelaninę na oślep".

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
