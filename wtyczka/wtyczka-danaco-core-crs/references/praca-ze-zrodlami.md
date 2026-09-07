---
name: praca-ze-zrodlami
description: >-
  Referencja metodyczna z warstwy wiedzy o pracy ze źródłami prawnymi: zasada,
  że każde przywołanie przepisu, sygnatury lub poglądu doktryny musi mieć
  realne źródło w bazie LEX (bramka 3 — prowenancja, blokująca) i wierność
  cytatu 1:1 z pinpointem (bramka 8). Opisuje formaty prowenancji wg typu
  źródła, poziomy pinpointu, hierarchię źródeł wg reżimu (R7), kontrolę
  intertemporalną (R1), zakazy fikcji, pracę z materiałem niepewnym i worked
  example zamiany rekordu LEX w argument.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# References ④ — Praca ze źródłami: prowenancja, wierność cytatu, hierarchia

> Warstwa rękojmi prawdziwości. Uczy model **nigdy nie pracować z pamięci** przy
> cytowaniu prawa: każdy przepis, każda sygnatura, każdy pogląd doktryny pochodzi
> z bazy LEX (prowenancja, bramka 3) i jest odtworzony 1:1 z pinpointem (wierność,
> bramka 8). To dokument, który dzieli pismo wiarygodne od pisma, które runie, gdy
> sąd sprawdzi sygnaturę na sali. Konsumenci: WSZYSCY agenci cytujący prawo —
> w szczególności `danaco-ratio` (M1/M2), `danaco-lex`, `danaco-orzecznictwo`,
> `danaco-redakcja` (finał). R-SERIE: R1 SENTINEL-TEMPORALNY, R3 PINPOINT-ADWERSARYJNY,
> R7 RANKING-SIŁY-KONTEKSTOWY.

---

## 0. Zasada nadrzędna — źródło musi istnieć PRZED przywołaniem

Każde przywołanie przepisu, sygnatury orzeczenia lub poglądu doktryny **musi mieć realne
źródło w bazie LEX**, z którego zostało zaczerpnięte. Praca „z głowy" — przepisy z pamięci,
zmyślone brzmienia tez, sygnatury skompilowane ze znanego wzorca — jest **niedopuszczalna
i procesowo niebezpieczna**: konfabulowany cytat odkryty przez sąd lub przeciwnika niszczy
wiarygodność CAŁEGO pisma (efekt zatrucia źródła — jeden fałsz podważa wszystko inne).

```
   ZAMIAR CYTOWANIA
        │
        ▼
   [WYWOŁANIE LEX]  danaco-tool-lex-szukaj / lex-pakiet / lex-wiernosc
        │
   ┌────┴────┐
   ▼         ▼
 ISTNIEJE   NIE ISTNIEJE / NIEDOSTĘPNE
   │             │
   ▼             ▼
 cytuj 1:1    oznacz jawnie: "do zweryfikowania w Danaco LEX"
 + pinpoint   NIE podawaj zmyślonego brzmienia
```

> **Prowenancja nie jest czynnością administracyjną — jest rękojmią prawdziwości.**
> Pismo przeprowadzone przez prowenancję od początku do końca **nie zawiera niespodzianek
> po złożeniu**.

---

## 1. Prowenancja cytatu (bramka 3 — BLOKUJĄCA)

Bramka 3 jest **BLOKUJĄCA**: FAIL blokuje PDF (vault/index/log powstają, ale bez pisma) —
**nie ma retry**. Reguła operacyjna:

```
KAŻDY CYTAT W PIŚMIE = JEDNO WYWOŁANIE BAZY LEX (1:1)
    norma      → lex_szukaj / lex_artykul   → brzmienie + metadane temporalne
    orzeczenie → lex_pakiet / lex_prowenancja_orzeczenia → teza + sygn. + publikacja
    komentarz  → lex_komentarz             → autor + miejsce + strona/Nb
```

**R-ARMATA-SALWA** (przed pętlą SAD): armata linii wiodącej MUSI przejść bramki 3 i 8,
zanim trafi do `danaco-sad`. Cytat bez prowenancji **nie wchodzi do PETL** — STOP przed
przekazaniem. Powód: cios oparty na zmyślonym orzeczeniu jest fikcją, a pętla konfrontacji
ocenia realną siłę procesową.

---

## 2. Wierność cytatu (bramka 8) — format pinpoint

Wierność = **odtworzenie 1:1**. Parafraza w cudzysłowie = zniekształcenie = naruszenie
wierności. Bramka 8 mierzy zgodność przywołanej tezy z rzeczywistą tezą orzeczenia
(`danaco-tool-lex-wiernosc-cytatu`).

### 2.1 Format prowenancji per typ źródła

**Przepisy prawa** — pełne oznaczenie + akt z datą i publikacją:
```
art. 471 ustawy z dnia 23 kwietnia 1964 r. — Kodeks cywilny
        (t.j. Dz.U. z 2023 r. poz. 1610 ze zm.)
```

**Orzecznictwo** — sygnatura + data + publikacja/baza:
```
wyrok SN z dnia 14 grudnia 2018 r., I CSK 668/17, LEX nr 2597942
uchwała NSA z dnia 10 maja 2021 r., I OPS 1/21, ONSAiWSA 2021/4/56
wyrok TSUE z dnia 14 maja 2020 r., C-811/18, ECLI:EU:C:2020:372
wyrok TK z dnia ..., sygn. ... , OTK-A ...
wyrok ETPC z dnia ..., skarga nr ... (sprawa X v. Polska)
```

**Komentarze i doktryna** — autor + tytuł + wydawca + rok + strona/Nb:
```
A. Olejniczak [w:] Kodeks cywilny. Komentarz, red. A. Kidyba, Warszawa 2021, art. 471, Nb 12
T. Ereciński, Apelacja w postępowaniu cywilnym, Warszawa 2021, s. 147
```
> Doktryna ma walor **perswazyjny, nie wiążący** — służy poparciu interpretacji,
> wykazaniu rozbieżności (gdy korzystne), wzmocnieniu w sprawach z luzem interpretacyjnym.

### 2.2 Poziomy pinpointu (dokument → verbatim)

```
Poziom 1 — DOKUMENT:        D-3  /  "umowa z 12.03.2023 r."
Poziom 2 — STRONA / KARTA:  D-3, str. 4  /  k. 45 (karta akt)
Poziom 3 — PUNKT / AKAPIT:  D-3, §4 ust. 2  /  D-7, pkt 3 lit. b  /  k. 78, akapit 2
Poziom 4 — VERBATIM:        D-3, §4 ust. 2: "Termin dostawy ustala się na 20.03.2023 r."
```

### 2.3 R-PINPOINT-ADWERSARYJNY (R3) — cytat przypisany sądowi/przeciwnikowi

Każde twierdzenie przypisane sądowi lub stronie przeciwnej musi mieć format **podmiot +
verbatim + pinpoint** — inaczej zarzut/polemika jest procesowo bezbronny:

```
[Sąd Rejonowy] stwierdził: "[verbatim]" — uzasadnienie str. 8, pkt 2
[Strona pozwana] twierdzi: "[verbatim]" — pismo z dnia 01.04.2023 r., str. 3
```

To sprzężone z formatem zarzutu zaskarżeniowego (bramka 5): cytat zaskarżonego orzeczenia
jest dowodem naruszenia.

---

## 3. Hierarchia źródeł (R7 — ranking siły kontekstowy per reżim)

Autorytet musi być **właściwy hierarchicznie dla reżimu sprawy**. Powołanie wyroku SN
w sprawie administracyjnej, gdy NSA ma uchwałę w tym zagadnieniu, to **błąd autorytetu** —
tym poważniejszy, im ważniejsza sprawa.

```
┌──────────────────────────────────────────────────────────────────┐
│ REŻIM             HIERARCHIA MOCY (od najwyższej)                 │
├──────────────────────────────────────────────────────────────────┤
│ Cywilny (KPC)     uchwały SN > wyroki SN > wyroki SA > wyroki SO  │
│ Karny (KPK)       uchwały SN Izba Karna > wyroki SN > wyroki SA   │
│ Sądowoadm. (PPSA) uchwały NSA > wyroki NSA > wyroki WSA           │
│                   (SN — tylko pomocniczo)                         │
│ Konstytucyjny     TK > SN / NSA                                   │
│ Konwencyjny       ETPC > TK > SN  (EKPC, art. 91 Konstytucji)     │
│ Unijny            TSUE (wykładnia prawa UE — wiążąca)             │
└──────────────────────────────────────────────────────────────────┘
   ZASADA: uchwała > wyrok (uchwała = wykładnia abstrakcyjna/zasada prawna)
           izba/skład powiększony > skład zwykły
           orzeczenie najwyższego sądu reżimu > niższego
```

> **Uchwała mająca moc zasady prawnej** wiąże inne składy danego sądu — to najsilniejszy
> autorytet poniżej normy. W ranking-siły (R7) waży się też: aktualność linii, liczbę
> orzeczeń potwierdzających, brak rozbieżności.

---

## 4. Kontrola intertemporalna (R1 SENTINEL-TEMPORALNY)

Przed przywołaniem każdej normy sprawdź: **czy obowiązywała w chwili zdarzenia?**

```
IF  norma.data_wejścia_w_życie > zdarzenie.data        → norma NIE obowiązywała → FAIL
IF  norma.data_uchylenia ≤ zdarzenie.data              → norma już uchylona     → FAIL
    (chyba że prawo intertemporalne explicite nakazuje stosowanie nowej/starej normy)

Narzędzie: lex_pakiet → metadane: data_wejscia_w_zycie, data_uchylenia, nowelizacje[]
```

Powołanie przepisu w **aktualnym** brzmieniu, gdy zdarzenie miało miejsce przed nowelizacją,
jest błędem merytorycznym o konsekwencjach procesowych — i jest częste, bo bazy domyślnie
pokazują tekst jednolity bieżący.

---

## 5. Zakaz fikcji — reguły szczegółowe

```
ZAKAZ 1 — KONFABULACJA ORZECZENIA
   Nigdy nie powołuj sygnatury niezweryfikowanej. Sąd może ją sprawdzić na sali.

ZAKAZ 2 — PARAFRAZA JAKO CYTAT
   Cudzysłów = brzmienie dosłowne. Parafraza tezy → bez cudzysłowu:
   "SN przyjął, że [parafraza]"  ≠  "[teza dosłowna]" (sygn.)

ZAKAZ 3 — ZBIORCZY AUTORYTET BEZ SYGNATURY
   "Zgodnie z ugruntowanym orzecznictwem..." bez choćby jednej sygnatury = brak podstawy.
   Jeden konkretny wyrok > dziesięć odwołań do "orzecznictwa".

ZAKAZ 4 — MIESZANIE DAT (intertemporalne)
   Nie powołuj brzmienia aktualnego dla zdarzenia sprzed nowelizacji (R1).

ZAKAZ 5 — POMINIĘCIE LINII NIEKORZYSTNEJ
   Gdy orzecznictwo rozbieżne, NIE przemilczaj linii niekorzystnej — zwłaszcza uchwały
   SN/NSA. Ujawnij rozbieżność i argumentuj, dlaczego linia korzystna jest trafniejsza.
   (To także wymóg uczciwości wobec sądu i odporność na cios SAD.)
```

---

## 6. Praca z niepewnym materiałem — jawność zamiast przemilczenia

Gdy materiał jest niekompletny, **nazwij lukę** i wskaż drogę ograniczenia ryzyka — nie
udawaj pewności, której nie masz:

```
SCHEMAT JAWNOŚCI RYZYKA:
  "Ryzyko procesowe polega na tym, że sąd może przyjąć [alternatywna ocena].
   Ryzyko to można ograniczyć przez [dowód uzupełniający / argumentacja prewencyjna]."

ARGUMENTACJA EWENTUALNA (subsydiarna):
  "Nawet gdyby Sąd nie podzielił powyższej argumentacji co do [teza A], to i tak
   z uwagi na [podstawa alternatywna] zasadne jest [skutek]."
```

To różni pismo eksperckie od naiwnego: ekspert **antycypuje** słabość i ją zabezpiecza.

---

## 7. Wzorzec rozumowania — prowenancja per cytat (krok po kroku)

> 1. Chcę powołać art. 471 KC → `lex_artykul` → pobieram brzmienie + metadane.
> 2. Sentinel-temporalny: data_wejścia 1965 ≤ zdarzenie 2023 ✓ → norma obowiązuje.
> 3. Chcę poprzeć autorytetem → reżim cywilny → szukam SN (nie SA, jeśli SN jest).
> 4. `lex_pakiet` → wyrok SN I CSK 668/17 → pobieram tezę dosłownie + sygn. + LEX nr.
> 5. `lex_wiernosc` → weryfikuję, że moja teza = teza orzeczenia 1:1 (bramka 8).
> 6. Pinpoint: jeśli powołuję fragment uzasadnienia → str./pkt; jeśli tezę → sama teza.
> 7. Rozbieżność? Jeśli istnieje linia przeciwna (uchwała NSA/SN) → ujawniam (ZAKAZ 5).
> 8. Cytat sądu/przeciwnika (zarzut)? → format R3 (podmiot + verbatim + pinpoint).
> 9. Niedostępne w LEX? → oznaczam "do zweryfikowania w Danaco LEX", NIE zmyślam brzmienia.

---

## 7a. WORKED EXAMPLE — surowy rekord LEX → źródło wplecione jako argument (PRZED / PO)

Prowenancja (sekcje 0–7) gwarantuje, że cytat **istnieje i jest wierny**. Ale wierny cytat wklejony
„na sucho" jeszcze nie pracuje — Legal Style zasada 6 wymaga, by **źródło stało się argumentem**.
Ten przykład pokazuje przejście od **surowego rekordu z bazy** (forma techniczna) do **zdania, w którym
przepis i orzeczenie wykonują pracę procesową** na rzecz konkretnej tezy.

**① PRZED — rekordy zwrócone przez narzędzia LEX (forma surowa, dane prowenancji):**

```
lex_artykul → art. 471 KC:
  brzmienie: «Dłużnik obowiązany jest do naprawienia szkody wynikłej z niewykonania
              lub nienależytego wykonania zobowiązania, chyba że niewykonanie lub
              nienależyte wykonanie jest następstwem okoliczności, za które dłużnik
              odpowiedzialności nie ponosi.»
  akt: ustawa z 23.04.1964 — Kodeks cywilny (t.j. Dz.U. 2023 poz. 1610 ze zm.)
  data_wejscia: 1965-01-01   [sentinel ✓ wobec zdarzenia 2025]
lex_pakiet → SN, wyrok 9.01.2019, I CSK 33/18, LEX nr [...]:
  teza_verbatim: «zwłoka dłużnika w spełnieniu świadczenia pieniężnego rodzi
                  odpowiedzialność odszkodowawczą niezależnie od stopnia jego winy»
  pinpoint: uzasadnienie, pkt 12
  reżim: cywilny → hierarchia R7: SN właściwy ✓
```

**② PO — zdania uzasadnienia, w których źródło pracuje na tezę (poziom ELITARNY):**

> Odpowiedzialność pozwanego znajduje podstawę w art. 471 k.c., w myśl którego dłużnik obowiązany jest
> do naprawienia szkody wynikłej z niewykonania lub nienależytego wykonania zobowiązania, chyba że jest
> ono następstwem okoliczności, za które odpowiedzialności nie ponosi. Norma ta rozkłada ciężar dowodu
> w sposób korzystny dla powoda: to dłużnik, chcąc uwolnić się od odpowiedzialności, musi wykazać
> okoliczność egzoneracyjną. Kierunek ten potwierdza Sąd Najwyższy, który w wyroku z dnia 9 stycznia
> 2019 r., sygn. I CSK 33/18, przyjął, że „zwłoka dłużnika w spełnieniu świadczenia pieniężnego rodzi
> odpowiedzialność odszkodowawczą niezależnie od stopnia jego winy" (uzasadnienie, pkt 12). Powołane
> orzeczenie usuwa zatem z pola sporu kwestię stopnia zawinienia pozwanego — dla powstania jego
> odpowiedzialności wystarcza sam fakt zwłoki, wykazany w niniejszej sprawie.

**③ Co odróżnia „cytat" od „źródła jako argumentu":**

| Cytat „na sucho" (słabo) | Źródło jako argument (Legal Style zasada 6) |
|---|---|
| „Zgodnie z art. 471 KC «…». Powód wnosi o zasądzenie." | norma **wskazuje rozkład ciężaru dowodu** korzystny dla tezy — wykonuje pracę |
| „SN w I CSK 33/18 orzekł «…»." (i nic dalej) | ratio **usuwa konkretną kwestię z pola sporu** (stopień winy) — neutralizuje linię obrony |
| autorytet jako ozdoba potwierdzająca „że tak jest" | autorytet jako **narzędzie**: domyka przesłankę, której przeciwnik mógłby bronić |

**④ Reguła.** Po każdym wplecionym źródle zadaj pytanie kontrolne zasady 6: *jaką tezę to źródło
wzmacnia, jaki zarzut pozwala odeprzeć, jaki kontrargument neutralizuje?* Jeśli odpowiedź brzmi „żadną —
po prostu jest" — źródło jest ozdobą, nie argumentem, i akapit spada poniżej ELITARNEGO mimo poprawnej
prowenancji. Wierność cytatu (bramki 3, 8) jest **warunkiem koniecznym, nie wystarczającym**: cytat
musi być prawdziwy *i* pracować. Most argumentacyjny i funkcja POPIERA: [`matryca-i-poziomy.md`](matryca-i-poziomy.md) §3.

---

## 8. Listy kontrolne i pułapki

**Checklista cytatu (bramki 3 + 8):**
- [ ] Cytat pochodzi z wywołania LEX (nie z pamięci) — prowenancja (3).
- [ ] Brzmienie odtworzone 1:1 (cudzysłów = dosłownie) — wierność (8).
- [ ] Pełne oznaczenie: norma (art./akt/Dz.U.) / orzeczenie (sygn./data/publikacja).
- [ ] Sentinel-temporalny sprawdzony (R1).
- [ ] Autorytet właściwy hierarchicznie per reżim (R7).
- [ ] Pinpoint adekwatny (poziom 1–4); cytat adwersaryjny w formacie R3.
- [ ] Linia niekorzystna ujawniona, jeśli istnieje (ZAKAZ 5).

**Pułapki:**
- Sygnatura skompilowana ze wzorca (fikcja — najgroźniejsza).
- Parafraza w cudzysłowie (pozorny cytat).
- „Ugruntowane orzecznictwo" bez żadnej sygnatury.
- Brzmienie aktualne dla zdarzenia sprzed nowelizacji.
- Wyrok SN jako główny autorytet w sprawie administracyjnej (błąd reżimu).
- Przemilczenie uchwały NSA/SN niekorzystnej (podatność na cios SAD).
- Pinpoint pominięty przy cytacie zaskarżonego orzeczenia (zarzut bezbronny).

---

## Powiązania

- Subsumpcja i autorytet w kotwicy: [`subsumpcja-i-argumentacja.md`](subsumpcja-i-argumentacja.md)
- Cytat zaskarżonego orzeczenia w zarzutach: [`struktury-pism.md`](struktury-pism.md)
- Liczby (stawki z prowenancją rozp.): [`rejestry-i-formuly.md`](rejestry-i-formuly.md)
- Konsumenci: `../stages/ratio/learning/prowenancja-cytatu.md`, `../stages/ratio/learning/hierarchia-zrodel.md`, `../stages/redakcja/`
- Narzędzia: `danaco-tool-lex-szukaj`, `danaco-tool-lex-pakiet`, `danaco-tool-lex-wiernosc-cytatu`, `danaco-tool-lex-prowenancja-orzeczenia`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
