---
name: struktury-pism
description: >-
  Wykład metodyczny o architekturze pisma procesowego: pełny szkielet A–G (nagłówek,
  strony, rodzaj pisma, petitum, uzasadnienie z mostem dwuczłonowym, dowody, podpis)
  i skrócony A–D; mapy sekcji E dla pozwu, apelacji, skargi do WSA; format zarzutu
  zaskarżeniowego (norma, sposób naruszenia, cytat, wpływ) z macierzą reżim×podstawa
  KPC/KPK/PPSA i hierarchią R7; worked example kaskady trzech zarzutów prozą; wzorce
  wniosku dowodowego i zabezpieczenia; checklisty i pułapki architektoniczne.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# References ② — Struktury pism: architektury, zarzuty, wnioski

> Warstwa wiedzy o **architekturze dokumentu procesowego**. Uczy agenta `danaco-redakcja`
> (M5 — generowanie pisma) oraz `danaco-zarzuty` myśleć szkieletem: każda sekcja ma
> funkcję procesową, każdy zarzut ma format zaskarżeniowy per reżim, każdy wniosek
> ma podstawę. Konsument bramek: 4 (formalia), 5 (zarzuty — POMINIĘTA jeśli nie środek
> zaskarżenia), 6 (warstwa językowa), 8 (wierność cytatu).

---

## 0. Zasada naczelna — sekcja bez funkcji nie istnieje

Pismo procesowe to nie esej. Każda sekcja **wykazuje lub wyklucza** coś konkretnego.
Przed napisaniem sekcji zadaj pytanie: *co ta sekcja procesowo robi?* Jeśli odpowiedź
brzmi „opisuje" — sekcja jest zbędna i rozmywa koncentrację pisma. Sąd czyta pismo
funkcjonalnie: szuka petitum (granice rozpoznania, art. 321 §1 KPC), szuka subsumpcji
(podstawa wyroku), szuka dowodów (pinpoint). Architektura ma te elementy **podać na tacy**.

```
   FUNKCJA SEKCJI = co sąd z niej WYJMUJE
   ─────────────────────────────────────
   komparycja  → kto, do kogo, jaka sprawa (skuteczność doręczenia)
   petitum     → granice orzekania (art. 321 §1 KPC)
   uzasadnienie→ gotowa subsumpcja (sąd może wyrokować bez dobudowy)
   dowody      → pinpoint per teza (art. 6 KC — ciężar dowodu)
```

---

## 1. Architektura PISMO PEŁNE A–G (wzorzec SPEC v1.0)

Stosowana dla: pozwów, odpowiedzi na pozew, apelacji, zażaleń obszernych, skarg
kasacyjnych, skarg do WSA, rozbudowanych wniosków. Sekwencja A–G zgodna z `danaco-redakcja`
M5 (SPEC) — z **mostem argumentacyjnym dwuczłonowym w sekcji E** (P5).

```
A. NAGŁÓWEK / KOMPARYCJA   data, miejsce; sąd/organ (nazwa + wydział); sygnatura
B. STRONY                  role + dane (imię/nazwa, adres, PESEL/NIP/KRS); pełnomocnik
C. RODZAJ PISMA + SYGN.    tytuł pisma (POZEW/APELACJA/...) + oznaczenie zaskarżenia
D. WNIOSKI / ŻĄDANIA (petitum)   ponumerowane; główne → ewentualne; wnioski dow.; koszty
E. UZASADNIENIE            most argumentacyjny: WSKAZUJE NORMĘ + POPIERA AUTORYTETEM (P5)
                           R-PINPOINT-ADWERSARYJNY: każdy cytat sądu/strony = verbatim+pinpoint
F. DOWODY I WNIOSKI DOWODOWE   lista + teza dowodowa per dowód
G. PODPIS I ZAŁĄCZNIKI     podpis (pełnomocnik/strona); załączniki ponumerowane
```

### A. Nagłówek / komparycja
**Zawiera:** datę i miejsce; pełną nazwę sądu/organu z **wydziałem**; sygnaturę akt
(o ile nadana). **Funkcja:** identyfikacja sprawy i właściwego biura. **Błąd:** pominięty/błędny wydział → opóźnienie obiegu.

### B. Strony
**Zawiera:** role procesowe (powód/pozwany; skarżący; wnioskodawca) + komplet danych
identyfikacyjnych + pełnomocnik (kancelaria, adres, nr wpisu). **Funkcja:** warunkuje
skuteczność doręczeń. **Błąd:** brak PESEL/NIP/KRS strony → wezwanie do uzupełnienia.

### C. Rodzaj pisma i oznaczenie
**Zawiera:** rodzaj pisma wersalikami (np. *APELACJA*) + zakres (*o zapłatę*; *co do pkt II
wyroku*; *na postanowienie z dnia ...*). **Funkcja:** kwalifikacja pisma bez czytania treści.

### D. Wnioski / żądania (petitum)
**Zawiera:** żądania ponumerowane (1, 2, 3…); każde osobno; **główne przed ewentualnymi**;
wnioski dowodowe; wniosek o koszty. **Funkcja KRYTYCZNA:** wyznacza granice rozpoznania
(art. 321 §1 KPC — sąd nie orzeka ponad żądanie). **Błąd w petitum = błąd całego pisma.**

```
Wzór petitum apelacji:
  1. o zmianę zaskarżonego wyroku w pkt I przez zasądzenie [...];
     ewentualnie
  2. o uchylenie wyroku i przekazanie sprawy do ponownego rozpoznania;
  3. o zasądzenie kosztów postępowania apelacyjnego wg norm przepisanych (art. 98 KPC).
```

### E. Uzasadnienie — most argumentacyjny dwuczłonowy (P5)
SPEC v1.0 **rozbija** dawny monolit „norma→fakt→subsumpcja→wniosek" na dwa jawne człony
sprzężone z bramką 8:

```
WSKAZUJE NORMĘ:      przepis (art./§/pkt) + jego brzmienie i zakres zastosowania
POPIERA AUTORYTETEM: orzeczenie/komentarz potwierdzający przyjętą interpretację
                     (hierarchicznie per reżim: SN→SA / NSA→WSA / TK / ETPC)
```

Wewnątrz uzasadnienia operujesz **kotwicą 5-elementową** (norma/próg/fakt/dowód/skutek —
zob. `subsumpcja-i-argumentacja.md`): każda teza prawna = ≥3 kotwice (próg ilościowy M4 ratio).
Śródtytuły są **argumentacyjne, nie opisowe** (*„Pozwany ponosi odpowiedzialność z art. 471 KC"*,
nie *„Stan faktyczny"*). Zasada gęstości: każde zdanie pełni funkcję, zero ozdobników.

### F. Dowody i wnioski dowodowe
**Zawiera:** każdy dowód z **tezą dowodową** (*na okoliczność ...*) i pinpointem. **Funkcja:**
realizacja ciężaru dowodu (art. 6 KC; art. 232 KPC). Brak tezy dowodowej → wniosek wadliwy.

### G. Podpis i załączniki
**Zawiera:** podpis; listę załączników (odpisy dla sądu i stron — art. 128 KPC; pełnomocnictwo;
dowód opłaty). **Funkcja:** kompletność formalna (bramka 4).

---

## 2. Architektura PISMO KRÓTKIE A–D (wzorzec skrócony SPEC v1.0)

Stosowana dla: prostych wniosków, pism technicznych, sprzeciwów w sprawach nieskomplikowanych,
ponagleń. Brief DELTA często prowadzi do A–D.

```
A. NAGŁÓWEK         komparycja skrócona (sąd, sygnatura, strony)
B. PETITUM SKRÓCONY żądanie/wniosek — zwięźle, ponumerowane
C. UZASADNIENIE     skrócone: most argumentacyjny w wersji zwartej (1–2 kotwice)
D. PODPIS           + załączniki
```

> **Reguła wyboru A–G vs A–D** (`danaco-redakcja` M5): A–D gdy przedmiot prosty,
> jedna oś, brak zarzutów zaskarżeniowych i zabezpieczenia. A–G gdy środek zaskarżenia,
> wielość zarzutów, zabezpieczenie, lub WPS wysoki. W razie wątpliwości → A–G (pełniejsze).

---

## 3. Mapy sekcji E (uzasadnienie) per typ pisma

### 3.1 Pozew
```
E.1  Stan faktyczny — chronologicznie
     E.1.1 Powstanie stosunku prawnego (strony, przedmiot, data)
     E.1.2 Wykonanie/niewykonanie zobowiązania
     E.1.3 Zdarzenie szkodzące / naruszenie
     E.1.4 Szkoda i jej wymiar
E.2  Subsumpcja — kotwice 5-elementowe (≥3 per teza wiodąca)
     E.2.1 Roszczenie główne — kotwica norma/próg/fakt/dowód/skutek
     E.2.2 Roszczenie odsetkowe — art. 481 KC + data wymagalności
E.3  Antycypacja kontrargumentu strony przeciwnej
```

### 3.2 Apelacja
```
E.1  Zakres zaskarżenia (w całości / co do pkt ...)
E.2  Zarzuty — każdy odrębnie numerowany (format zaskarżeniowy, sekcja 4)
E.3  Uzasadnienie zarzutów — kotwica + most (WSKAZUJE NORMĘ + POPIERA AUTORYTETEM) per zarzut
E.4  Antycypacja stanowiska przeciwnika + riposty
```

### 3.3 Skarga do WSA
```
E.1  Oznaczenie zaskarżonego aktu/czynności/bezczynności — precyzyjnie
E.2  Zarzuty naruszenia prawa (materialne + procedura adm.)
E.3  Wniosek — uchylenie / stwierdzenie nieważności / zobowiązanie organu
E.4  Uzasadnienie — hierarchia NSA > WSA per ten sam przepis
E.5  Termin i dopuszczalność (art. 53 PPSA — 30 dni)
```

---

## 4. Wzorce zarzutów zaskarżeniowych per reżim (P6, bramka 5)

Zarzut zaskarżeniowy ma **format 3-elementowy + cytat z zaskarżonego orzeczenia**
(SPEC `danaco-redakcja` M3 / `danaco-zarzuty`):

```
NORMA NARUSZONA:    precyzyjny przepis (art./§/pkt — bez skrótów)
SPOSÓB NARUSZENIA:  co sąd zrobił / czego nie zrobił
CYTAT Z ORZECZENIA: verbatim fragment zaskarżonego wyroku/uzasadnienia
                    R-PINPOINT-ADWERSARYJNY: [Sąd] orzekł: "[verbatim]" — uzasad. str. X, akapit Y
WPŁYW NA WYNIK:     jak naruszenie wpłynęło na treść orzeczenia (test kauzalności)
```

> **Bez pinpointu cytatu zaskarżonego orzeczenia zarzut jest procesowo bezbronny** —
> sąd odwoławczy nie ma czego skonfrontować. To bramka 5 (KRYTYCZNA/Wysoka).

### 4.1 Macierz REŻIM × PODSTAWA + hierarchia zarzutów

```
KPC (cywilny) — apelacja (art. 368 §1 KPC):
    HIERARCHIA: nieważność (art. 379 KPC — z urzędu, ZAWSZE pierwsza)
              → naruszenie prawa materialnego (błędna wykładnia / błędne zastosowanie)
              → naruszenie prawa procesowego (TEST WPŁYWU na wynik — art. 233 §1, 235² KPC)
              → błąd w ustaleniach faktycznych (sprzeczność z materiałem)
    kasacyjna (art. 398³ KPC): tylko mat. + proc. z ISTOTNYM wpływem na wynik

KPK (karny) — apelacja (art. 438 KPK):
    HIERARCHIA: art. 439 KPK (bezwzględne przyczyny odwoławcze — ZAWSZE pierwsze)
              → 438 pkt 1 (naruszenie prawa materialnego — gdy fakty trafne)
              → 438 pkt 2 (naruszenie procedury — test wpływu)
              → 438 pkt 3 (błąd w ustaleniach faktycznych)
              → 438 pkt 4 (rażąca niewspółmierność kary)

PPSA (sądowoadministracyjny) — skarga kasacyjna do NSA (art. 174 PPSA):
    HIERARCHIA: art. 174 pkt 1 (naruszenie prawa materialnego — wykładnia / zastosowanie)
              → art. 174 pkt 2 (naruszenie procedury — JEŚLI mogło wpłynąć na wynik)
    skarga na decyzję (art. 145 §1 PPSA): wadliwość materialna / procesowa / nieważność
```

> **Reguła kolejności (R7 — ranking kontekstowy):** zarzut o najsilniejszym skutku
> procesowym idzie pierwszy. Nieważność (KPC 379) i bezwzględne przyczyny (KPK 439)
> obalają orzeczenie niezależnie od reszty — dlatego otwierają listę. Zarzut faktyczny
> jest najsłabszy (sąd odwoławczy niechętnie zmienia ustalenia) — idzie ostatni.

---

## 4a. WORKED EXAMPLE — zarzut telegraficzny → pełna proza zarzutu (PRZED / PO)

Sekcja 4 podaje **format** zarzutu (4 elementy + cytat). Ale format to szkielet — pismo wymaga, by
zarzut był **wyłożony prozą**, z wykazaniem wpływu uchybienia na wynik. Ten przykład pokazuje przebudowę
trzech zarzutów apelacyjnych z formy telegraficznej (vault) w **kaskadę zarzutów prozą** — gdzie każdy
następny żywi się poprzednim (procesowy → faktyczny → materialny), zgodnie z hierarchią R7.

**① PRZED — zarzuty w vault (forma robocza, dane z ratio/sad):**

```
ZARZUT Z-1 (procesowy):
  norma:  art. 233 §1 KPC
  sposób: ocena dowodów dowolna — ustalenie oparte tylko na zeznaniach świadka X,
          pominięty dokument przeciwny k.[...]
  cytat_zaskarż.: [Sąd I inst.] «[ustalenie o wykonaniu zobowiązania]» — uzas. str.[...]
  wpływ:  pominięty dokument przesądzał o [okoliczność rozstrzygająca]
ZARZUT Z-2 (faktyczny):  błąd ustaleń — przyjęto [wadliwe], gdy z [dowód] wynika [prawidłowe]
ZARZUT Z-3 (materialny): art. [X] — niewłaściwe zastosowanie; przesłanka [Y] niespełniona
hierarchia (R7): Z-1 (proc.) → Z-2 (fakt.) → Z-3 (mat.) — kaskada, nie powtórzenie
```

**② PO — uzasadnienie zarzutów prozą, poziom ELITARNY (fragment sekcji E/F apelacji):**

> **1. Ocena dowodów dokonana przez Sąd I instancji przekracza granice swobodnej oceny dowodów
> (art. 233 § 1 k.p.c.)**
>
> Sąd pierwszej instancji ustalił, że pozwany nie wykonał zobowiązania, opierając to ustalenie wyłącznie
> na zeznaniach świadka X. Tymczasem w aktach sprawy znajduje się dokument (k. […]), z którego wynika
> okoliczność przeciwna, a którego Sąd w uzasadnieniu w ogóle nie rozważył. Swobodna ocena dowodów
> wymaga rozważenia całości zgromadzonego materiału; oparcie ustalenia na jednym tylko środku dowodowym,
> przy pominięciu dowodu przeciwnego i bez wyjaśnienia, dlaczego odmówiono mu znaczenia, jest oceną
> dowolną, a nie swobodną, i jako takie wykracza poza granice zakreślone w art. 233 § 1 k.p.c.
> Uchybienie to miało istotny wpływ na wynik sprawy, to bowiem pominięty dokument przesądzał o samej
> podstawie zasądzenia.
>
> **2. Wadliwa ocena dowodów doprowadziła do błędnego ustalenia stanu faktycznego**
>
> Konsekwencją powyższego uchybienia jest błąd w ustaleniach faktycznych. Sąd przyjął, że pozwany nie
> wykonał zobowiązania, podczas gdy prawidłowa, uwzględniająca całość materiału ocena prowadzi do
> ustalenia przeciwnego. Zarzut ten nie powiela zarzutu z punktu 1 — wskazuje jego wynik: to konkretne
> ustalenie, które po skorygowaniu oceny dowodów ostać się nie może.
>
> **3. Na wadliwie ustalonym stanie faktycznym Sąd niewłaściwie zastosował prawo materialne**
>
> Przyjmując odpowiedzialność pozwanego, Sąd zastosował przepis prawa materialnego do stanu faktycznego,
> w którym nie została spełniona jego przesłanka. Prawidłowo ustalony stan faktyczny nie odpowiada
> hipotezie tej normy, a zatem nie uruchamia jej dyspozycji; zastosowanie przepisu mimo niespełnienia
> jego przesłanki stanowi naruszenie prawa materialnego przez niewłaściwe zastosowanie i samodzielnie
> uzasadnia zmianę wyroku.

**③ Anatomia kaskady — dlaczego trzy zarzuty, nie jeden powtórzony:**

| Zarzut (vault) | Co wnosi nowego | Spójnik kaskady w prozie |
|---|---|---|
| Z-1 procesowy (art. 233 §1) | **źródło** wady: dowolna ocena dowodu | otwiera; domyka „wpływ na wynik" (test kauzalności) |
| Z-2 faktyczny | **wynik** wady: konkretne błędne ustalenie | „Konsekwencją powyższego uchybienia jest…" |
| Z-3 materialny | **skutek** na poziomie normy: zła subsumpcja | „Na wadliwie ustalonym stanie faktycznym…" |

**④ Reguła.** Zarzut bez wykazania **wpływu uchybienia na treść rozstrzygnięcia** jest zarzutem
niedokończonym (przy naruszeniu przepisów postępowania — element konieczny). W przebudowie z vault w
prozę nie wolno zgubić: (a) **cytatu/odwołania do zaskarżonego ustalenia** (R3 — pinpoint do uzasadnienia
sądu), (b) **testu kauzalności** („miało istotny wpływ, ponieważ…"), (c) **hierarchii** — zarzut o
najsilniejszym skutku (nieważność, bezwzględne przyczyny) otwiera, zarzut faktyczny zamyka. Każdy zarzut
domyka własny most (norma → sposób naruszenia → cytat → wpływ). Wzór całej apelacji A–G:
[`wzor-pisma-pelnego.md`](wzor-pisma-pelnego.md).

---

## 5. Wzorce wniosków dowodowych i zabezpieczających

### 5.1 Wniosek dowodowy (art. 235¹–236 KPC)
```
ELEMENTY:
    środek dowodowy:   z dokumentu / zeznań świadka / opinii biegłego / oględzin
    teza dowodowa:     "na okoliczność [fakt do wykazania]"  ← OBOWIĄZKOWA
    pinpoint:          dokument D-X / k. akt; dane świadka
WZÓR:
    "Wnoszę o dopuszczenie i przeprowadzenie dowodu z [środek] na okoliczność [teza]."
    "Wnoszę o zobowiązanie strony przeciwnej do przedłożenia [dok.] — art. 248 §1 KPC."
PUŁAPKA: brak tezy dowodowej → wniosek wadliwy (sąd nie wie, co dowód ma wykazać);
         prekluzja dowodowa — spóźniony wniosek może być pominięty (art. 235² KPC).
```

### 5.2 Wniosek o zabezpieczenie roszczenia (art. 730–757 KPC)
```
E.1  Uprawdopodobnienie roszczenia (standard NIŻSZY niż udowodnienie — art. 730¹ §1)
E.2  Interes prawny w zabezpieczeniu (art. 730¹ §2):
        brak zabezpieczenia uniemożliwi/utrudni wykonanie wyroku LUB
        uniemożliwi/utrudni osiągnięcie celu postępowania
E.3  Sposób zabezpieczenia (art. 747 KPC): zajęcie rachunku / wierzytelności /
        ruchomości / nieruchomości; zakaz zbywania; ustanowienie zarządu
E.4  Granica: zabezpieczenie ≠ zaspokojenie (zakaz z art. 731 KPC — zasada)
E.5  Opłata: 1/4 opłaty stosunkowej (przed pozwem), min. 30 zł (art. 69 UKSC)
```

### 5.3 Skarga na przewlekłość / ponaglenie (stagnacja — często DELTA)
```
SĄDOWA (ustawa z 17.06.2004): skarga na przewlekłość postępowania
ADMINISTRACYJNA (art. 37 KPA): ponaglenie do organu wyższego stopnia
ELEMENTY: wskazanie czynności, których organ/sąd zaniechał + ich wpływ na bieg sprawy
```

---

## 6. Listy kontrolne i pułapki architektoniczne

**Checklista pisma pełnego A–G (bramki 4/6/8):**
- [ ] A: wydział sądu wskazany poprawnie.
- [ ] B: komplet danych identyfikacyjnych stron (doręczalność).
- [ ] C: rodzaj pisma + zakres zaskarżenia jednoznaczny.
- [ ] D: petitum ponumerowane, główne przed ewentualnymi, wniosek o koszty.
- [ ] E: każda teza = most (WSKAZUJE NORMĘ + POPIERA AUTORYTETEM); cytaty z pinpointem (R3).
- [ ] E: zarzuty (jeśli zaskarżenie) w hierarchii per reżim, z cytatem zaskarżonego orzeczenia.
- [ ] F: każdy dowód z tezą dowodową.
- [ ] G: załączniki (odpisy, pełnomocnictwo, dowód opłaty) kompletne.

**Pułapki:**
- Wstęp przekształcony w powtórzenie stanu faktycznego (duplikat treści).
- Petitum bez żądania ewentualnego tam, gdzie ryzyko nieuwzględnienia głównego.
- Śródtytuły opisowe zamiast argumentacyjnych (osłabiają strukturę perswazji).
- Zarzut bez cytatu zaskarżonego orzeczenia (bezbronny — bramka 5 FAIL).
- Zła hierarchia zarzutów (faktyczny przed nieważnością — odwrócenie wagi).
- Wniosek dowodowy bez tezy dowodowej; dowód spóźniony (prekluzja).
- Wniosek o zabezpieczenie mylący uprawdopodobnienie z udowodnieniem.

---

## Powiązania

- Metodyka subsumpcji i mostu: [`subsumpcja-i-argumentacja.md`](subsumpcja-i-argumentacja.md)
- Liczby (opłaty, terminy, forum): [`rejestry-i-formuly.md`](rejestry-i-formuly.md)
- Prowenancja cytatów w piśmie: [`praca-ze-zrodlami.md`](praca-ze-zrodlami.md)
- Konsumenci: `../stages/redakcja/` (M3 zarzuty, M5 pismo), `../stages/case/` (M2 reżim)
- Komponenty: `../components/redakcja-group/`, `../components/case-group/danaco-forum/`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
