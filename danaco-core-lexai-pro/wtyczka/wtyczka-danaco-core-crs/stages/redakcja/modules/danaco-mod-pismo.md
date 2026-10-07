---
name: danaco-mod-pismo
description: >-
  Moduł M5 etapu redakcja (danaco-mod-pismo), jedyne miejsce wywołania narzędzi studio: produkuje pismo w dwóch krokach o odrębnym brandingu — Draft pisma (TYPE 5) na wspólnym brandingu Danaco Core CRS z watermarkiem do akceptacji operatora, a po niej Pismo procesowe (TYPE 6) rozwinięte z zatwierdzonego draftu na DOCX operatora. Opisuje architekturę A-G i A-D, zasadę płynnego wywodu sekcji uzasadnienia bez surowych wypunktowań oraz worked example złożenia petitum i uzasadnienia. Bramki 4, 6, 8.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Generowanie i skład pisma (danaco-mod-pismo)

> Kontrakt: [`contracts/danaco-contract-redakcja.md`](../../../contracts/danaco-contract-redakcja.md) M5 · Learning: [`../learning/architektura-pisma-AG.md`](../learning/architektura-pisma-AG.md), [`../learning/architektura-pisma-AD.md`](../learning/architektura-pisma-AD.md)

## Przynależność

Etap: `danaco-redakcja` | Sekwencja: **M5 z 6** | Bramki: **4, 6, 8**

## Cel

Produkcja pisma w **dwóch jawnie rozdzielonych krokach**, każdy z własnym brandingiem/szablonem:

1. **KROK DRAFT PISMA (TYPE 5) — branding Danaco Core CRS, watermark.** „Draft pisma" to working
   draft pisma w strukturze **A–G** (spec treści: nazwany plik `draft_pisma.md (A–G)`, w szeregu spec
   artefaktów Danaco), wyrenderowany na **wspólnym brandingu wizualnym artefaktów Danaco Core CRS** z
   watermarkiem „DRAFT — do zatwierdzenia", do akceptacji operatora. Draft pisma jest artefaktem Danaco
   (STRUMIEŃ A warstwy artefaktów) — produktem intelektualnym systemu-kancelarii, **nie** pełnym pismem
   operatora i **nie** szablonem (wizualnym DOCX) operatora.
2. **KROK PISMO PROCESOWE (TYPE 6) — wizualny DOCX operatora.** Po akcepcie Draftu pisma i po werdykcie
   DanacoGate 0–9 = **DOPUSZCZONE**, pełne pismo procesowe (TYPE 6) jest **napisane/rozwinięte z
   zatwierdzonego Draftu pisma (NIE 1:1)** na **papier i tożsamość OPERATORA** (STRUMIEŃ B, wizualny
   DOCX operatora) — pismo składane w sądzie pod firmą operatora. Pełna proza wywodu powstaje DOPIERO
   tu.

**`danaco-tool-studio-analiza` wywoływane WYŁĄCZNIE w tym module** — w żadnym innym etapie ani module
systemu.

> **Dwa strumienie — nie pomylić brandingu.** Draft pisma (TYPE 5) i Pismo procesowe (TYPE 6) mają
> wspólną strukturę A–G/A–D, lecz **różny branding/szablon**: Draft pisma = wspólny branding wizualny
> artefaktów **Danaco Core CRS** (watermark, podgląd wewnętrzny); Pismo procesowe = wizualny DOCX
> **OPERATORA** (do sądu). Pomylenie ich = błąd architektury (marka Danaco na piśmie sądowym albo draft
> bez marki).
>
> **Dwa znaczenia „szablonu".** Dla artefaktów Danaco (TYPE 1–5, w tym Draft pisma) „szablon" =
> **specyfikacja TREŚCI** (.md — co ma być na artefakcie: `draft_pisma.md (A–G)`); warstwa wizualna to
> jeden wspólny branding Danaco. Dla Pisma procesowego (TYPE 6) „szablon" = **wizualny plik DOCX**
> operatora (`szablon_pism_obszerne.docx` / `szablon_pism_krotkie.docx`).

## Warunek aktywacji

**ZAWSZE** (moduł finalnej produkcji). Po M5 następuje pełny re-audyt DanacoGate 0–9.

## ZASADA WYŁĄCZNOŚCI STUDIO (cecha konstytutywna etapu)

```
danaco-tool-studio-analiza → WYŁĄCZNIE w M5 redakcji (żaden inny etap/moduł)
cel: finalna analiza prawna scalająca WSZYSTKIE sekcje vault w jedną narrację pisma
NIE DO: produkcji treści analitycznej na wcześniejszych etapach
NARUSZENIE (wywołanie poza M5) = naruszenie architektury bezwzględne
```

> **Dlaczego studio jest tylko tu.** Wcześniejsze etapy produkują **materiał** (fakty, normy,
> subsumpcję, linię). Studio nie tworzy nowego materiału — **scala** istniejący w jedną spójną
> narrację pisma. Gdyby studio działało wcześniej, system produkowałby „pismo" z niedokończonego
> materiału (przed sadem, przed strategią) — czyli pismo na fundamencie, który jeszcze się nie
> obronił. Wyłączność M5 gwarantuje: pismo powstaje **raz**, z **kompletnego, przetestowanego**
> materiału.

---

## ZASADA SKŁADU — sekcje A–G to PŁYNNY WYWÓD, nie lista

M5 składa rozpisane przez M2 akapity w **architekturę pisma**, ale architektura jest **ramą**, nie
formą treści. Sekcja E (uzasadnienie) **nie jest listą tez ani zbiorem kotwic** — jest **ciągłą
narracją**, w której kolejne akapaty prowadzą sąd od faktów do wniosku. Każda teza linii wiodącej z
vault → **osobny akapit wywodu z domkniętym mostem**; akapity łączą się **konstrukcjami
przejściowymi** (nie myślnikami listy):

```
fakt → dowód:        „co znajduje potwierdzenie w…", „co wynika z…"
dowód → norma:       „okoliczność tę należy ocenić w świetle…"
norma → wykładnia:   „przesłanka [X] oznacza…", „wykładnia funkcjonalna prowadzi do wniosku, że…"
wykładnia → subsump.:„przenosząc powyższe na grunt niniejszej sprawy…"
subsumpcja → skutek: „w konsekwencji…", „prowadzi to do wniosku, że…"
akapit → akapit:     „niezależnie od powyższego…", „dodatkowo za stanowiskiem przemawia…"
```

> **Twardy zakaz (bramka 6 + bramka 4).** W sekcji E (i C uzasadnienia A–D) **nie wolno** umieścić:
> surowej kotwicy, wypunktowanej listy tez, fragmentu telegramu z vault, „gołego" cytatu bez
> wplecenia w argument. Petitum (D) i lista dowodów (F) **mogą** być numerowane — bo to z natury
> wyliczenia procesowe (art. 187 KPC); **uzasadnienie — nigdy**. Wykrycie surowego wypunktowania w
> uzasadnieniu = **DO POPRAWY** w finale.

**Mapowanie: teza vault → akapit pisma.**

| Element vault | Miejsce w piśmie | Postać |
|---|---|---|
| `strategia.linia_wiodaca[i]` | sekcja E — akapit `i` (śródtytuł argumentacyjny) | pełny most: norma→fakt→dowód→kwalifikacja→skutek |
| `strategia.armata` | sekcja E — akapit otwierający / D — żądanie główne | najsilniejsza linia, rozpisana najpełniej |
| `strategia.ewentualne` | sekcja E — akapit „Z ostrożności procesowej…" | argument ewentualny po wyczerpaniu głównego |
| `ratio.orzecznictwo[par]` | wpleciony w odpowiedni akapit E (człon POPIERA) | „jak wskazał SN… «[ratio verbatim]»" |
| `akta.mapa_dowodowa[t]` | pinpoint w akapicie E + pozycja w F | „(dowód: …, k. …)" |
| `sad.proby_obalenia` | sekcja E — akapit antycypacyjny | „Nie zmienia tej oceny…" |

## ARCHITEKTURA PISMA PEŁNEGO (A–G)

```
A: OZNACZENIE SĄDU / ORGANU / ADRESATA (pełna nazwa + adres)
B: STRONY i ich oznaczenia (powód / pozwany / pełnomocnicy — dane z vault/case)
C: RODZAJ PISMA i sygnatura sprawy
D: WNIOSKI / ŻĄDANIA — PETITUM (precyzyjne, mierzalne, bez wieloznaczności)
   struktura: żądanie główne → żądanie ewentualne (jeśli aktywne) →
              wnioski dowodowe → wniosek o koszty (art. 98 KPC)
E: UZASADNIENIE — MOST ARGUMENTACYJNY (P5 — dwa człony per twierdzenie):
   CZŁON 1 — WSKAZUJE NORMĘ:      przepis + brzmienie + zakres + wersja temporalna
   CZŁON 2 — POPIERA AUTORYTETEM: orzeczenie / komentarz + ratio decidendi + pinpoint
   FORMAT: NIE monolit "NORMA→FAKT→SUBSUMPCJA→WNIOSEK"
           lecz: NORMA z AUTORYTETEM → FAKT z DOWODEM → KWALIFIKACJA → SKUTEK
   R3 PINPOINT-ADWERSARYJNY: każdy cytat autorytetu + każde twierdzenie sądu:
       FORMAT: "[podmiot] orzekł/wskazał: «[verbatim]» — sygn./str./akapit"
F: DOWODY i wnioski dowodowe (lista ze wskazaniem strony/dokumentu)
G: PODPIS i lista załączników
```

## ARCHITEKTURA PISMA KRÓTKIEGO (A–D) — pisma incydentalne / wnioski / odpowiedzi

```
A: nagłówek (sąd + strony + sygnatura)
B: petitum skrócony (żądanie w 1–2 akapitach)
C: uzasadnienie skrócone (most argumentacyjny — uproszczony, lecz kompletny)
D: podpis i załączniki
```

> **Kiedy A–G, kiedy A–D.** A–G dla pism nośnych argumentacyjnie (pozew, apelacja, skarga
> kasacyjna, odpowiedź na pozew) — pełne uzasadnienie z mostem wielowarstwowym. A–D dla pism
> incydentalnych (zażalenie krótkie, wniosek dowodowy, wniosek o przywrócenie terminu) — gdzie
> petitum i zwięzłe uzasadnienie wystarczą. Wybór ustalony w M1 (brief: `architektura`).

---

## WORKED EXAMPLE — złożenie sekcji D (petitum) + E (uzasadnienie) jako płynny wywód

Dane przykładowe (kontynuacja kazusu z [`danaco-mod-jezyk.md`](danaco-mod-jezyk.md): pozew o zapłatę,
kotwica K1 = art. 471 KC). Pokazuje, jak studio scala **wiele** schematycznych elementów vault w
ciągłą narrację — nie listę.

### PRZED — materiał scalany przez studio (telegram z trzech sekcji vault)

```jsonc
strategia.linia_wiodaca = [
  { id: "K1", S: 0.82, uzas: "niewykonanie zobowiązania, art. 471 KC, dowód twardy" },
  { id: "K2", S: 0.55, uzas: "wymagalność i odsetki od 01.07, art. 481 KC" } ]
strategia.armata    = { cios_glowny: "K1 + domniemanie winy dłużnika" }
ratio.orzecznictwo  = { K1: { POPIERA: "SN III CSK 211/14 — ciężar ekskulpacji na dłużniku" } }
akta.mapa_dowodowa  = [ {teza:"dług", dow:"faktura 14/2025", k:14}, {teza:"wezwanie", dow:"wezwanie", k:18} ]
sad.proby_obalenia  = [ "pozwany może podnieść zarzut zapłaty (bez dowodu wpłaty)" ]
```

### PO — sekcja D + E gotowego pisma (petitum numerowane; uzasadnienie ciągłe)

> **D. Petitum**
>
> Wnoszę o:
> 1. zasądzenie od pozwanego Jana Kowalskiego na rzecz powoda DANACO Sp. z o.o. kwoty 80 000 zł
>    (osiemdziesiąt tysięcy złotych) wraz z odsetkami ustawowymi za opóźnienie od dnia 1 lipca 2025 r.
>    do dnia zapłaty;
> 2. zasądzenie od pozwanego na rzecz powoda kosztów procesu, w tym kosztów zastępstwa procesowego,
>    według norm przepisanych.
>
> **E. Uzasadnienie**
>
> **1. Pozwany nie wykonał wymagalnego zobowiązania pieniężnego**
>
> Pozwany pozostaje w zwłoce ze spełnieniem wymagalnego świadczenia pieniężnego, którego termin
> upłynął bezskutecznie w dniu 30 czerwca 2025 r. Zgodnie z art. 471 k.c. dłużnik obowiązany jest do
> naprawienia szkody wynikłej z niewykonania zobowiązania, chyba że niewykonanie jest następstwem
> okoliczności, za które odpowiedzialności nie ponosi. Przepis ten ustanawia domniemanie, że
> uchybienie zobowiązaniu obciąża dłużnika; jak wskazał Sąd Najwyższy w wyroku z dnia [data], sygn.
> III CSK 211/14, „[ratio decidendi — verbatim z bazy LEX]", a zatem to na pozwanym spoczywa ciężar
> wykazania okoliczności zwalniających. Przenosząc powyższe na grunt niniejszej sprawy, pozwany nie
> spełnił świadczenia mimo jego wymagalności i mimo uprzedniego wezwania do zapłaty (faktura VAT nr
> 14/2025, k. 14; wezwanie wraz z dowodem doręczenia, k. 18), nie wykazując przy tym żadnej
> okoliczności ekskulpującej. Przesłanki odpowiedzialności z art. 471 k.c. zostały tym samym wykazane.
>
> **2. Roszczenie odsetkowe jest zasadne od dnia następującego po terminie wymagalności**
>
> Skoro termin spełnienia świadczenia upłynął w dniu 30 czerwca 2025 r., od dnia 1 lipca 2025 r.
> pozwany pozostaje w opóźnieniu w rozumieniu art. 481 § 1 k.c., co uzasadnia żądanie odsetek
> ustawowych za opóźnienie od tej daty. Roszczenie odsetkowe dzieli zatem los roszczenia głównego i
> jest zasadne w zakresie objętym petitum.
>
> **3. Ewentualny zarzut zapłaty nie może odnieść skutku**
>
> Nie zmienia powyższej oceny ewentualne twierdzenie pozwanego o dokonaniu zapłaty. Pozwany nie
> naprowadził bowiem żadnego dowodu spełnienia świadczenia — ani potwierdzenia przelewu, ani
> pokwitowania — a ciężar wykazania zapłaty spoczywa, zgodnie z art. 6 k.c., na tym, kto z faktu tego
> wywodzi skutki prawne, a więc na pozwanym. W tym stanie rzeczy powództwo zasługuje na uwzględnienie
> w całości.

**Co zrobiło studio (a czego nie zrobiło):**

- Z **dwóch** kotwic (K1, K2) i jednej próby obalenia z sadu zbudowało **trzy akapaty E** ze
  śródtytułami argumentacyjnymi — każdy z domkniętym mostem, połączone przejściami („Skoro…", „Nie
  zmienia powyższej oceny…").
- Petitum (D) jest **numerowane** (dozwolone — wyliczenie procesowe); uzasadnienie (E) jest **ciągłe**
  (zakaz listy).
- Para `WSKAZUJE+POPIERA` z ratio została **wpleciona** w akapit 1 jako zdanie przerzucające ciężar
  dowodu — nie dopisana osobno jako „cytat".
- Próba obalenia z `sad` stała się akapitem **antycypacyjnym** (zasada 7), zamknięta odesłaniem do
  art. 6 k.c. Materiał sadu nie został zacytowany — został **przekuty w polemikę**.
- **Żadne pole vault nie pojawia się w formie surowej.** Telegram zniknął; została proza.

## Skille (bieg bazowy)

```
1. danaco-tool-studio-analiza [WYŁĄCZNIE TU] → scal wszystkie sekcje vault w narrację pisma:
     case (strony/reżim) + akta (dowody) + ratio (subsumpcja+orzecznictwo) +
     strategia (linia+armata) + sad (werdykt) → jedna spójna analiza prawna pisma
2. ZBUDUJ strukturę A–G lub A–D (per brief.architektura):
     petitum (D) precyzyjny + uzasadnienie (E) z mostem P5 + dowody (F)
3. KROK DRAFT PISMA (TYPE 5): danaco-tool-studio-artefakt(WRITE) → Draft pisma (spec `draft_pisma.md
     (A–G)`) na wspólnym brandingu artefaktów **Danaco Core CRS** (watermark „DRAFT — do
     zatwierdzenia") → podgląd do akceptacji operatora
4. KROK PISMO PROCESOWE (TYPE 6, po akcepcie Draftu pisma):
     danaco-tool-studio-artefakt(WRITE) → pełne pismo NAPISANE/ROZWINIĘTE z zatwierdzonego Draftu
                                          pisma (NIE 1:1) na **wizualnym DOCX operatora**
     danaco-tool-docx-pdf(WRITE)        → konwersja DOCX → PDF na papierze operatora
                                          (emisja po DOPUSZCZONE finału 0–9)
5. danaco-tool-gate-audyt(bramki 4, 6, 8):
     4 — formalia pisma (zgodność z briefem, elementy art. 126 KPC)
     6 — warstwa językowa finalna (most kompletny, poziom ≥ EKSPERT)
     8 — wierność cytatu (WSKAZUJE + POPIERA = norma i ratio 1:1 z bazy)
6. → przekazanie do FINAŁU DanacoGate 0–9 (audit-final.md)
```

## Skille (delta) — weryfikacja per moduł

```
delta-M5: generowanie pisma per tryb delta (studio TU jak w biegu bazowym):
  UTRZYMAJ   — moduł nie produkuje artefaktu (brak PDF; wpis w log).
  KORYGUJ    — regeneracja skorygowanego fragmentu/pisma (nowa wersja; poprzednia archiwizowana).
  UZUPEŁNIJ  — dogenerowanie dopisanego materiału do istniejącego pisma (append).
  DODATKOWY  — pełne nowe pismo A–G/A–D per zapalnik (apelacja/zażalenie/skarga/pismo wątku).
  WYCOFANIE (R5) — pismo o cofnięcie pozwu / środka zaskarżenia (art. 203 §1/§2/§3 KPC);
                 generowane WYŁĄCZNIE po zwrotnej decyzji klienta (eskalacja orchestratora),
                 NIGDY automatycznie. Por. [`../../delta/zasada-delta.md`](../../delta/zasada-delta.md).
```

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-studio-analiza` | **WYŁĄCZNIE M5** | scalenie sekcji vault w narrację pisma |
| `danaco-tool-studio-artefakt` | WRITE (DRAFT PISMA) | Draft pisma (TYPE 5, spec `draft_pisma.md (A–G)`) na wspólnym brandingu **Danaco Core CRS** (watermark) |
| `danaco-tool-studio-artefakt` | WRITE (PISMO PROCESOWE) | pełne pismo (TYPE 6) napisane z Draftu pisma (nie 1:1) na **wizualnym DOCX operatora** |
| `danaco-tool-docx-pdf` | WRITE | konwersja DOCX → PDF na papierze operatora (TYPE 6, po DOPUSZCZONE) |
| `danaco-tool-gate-audyt` | bramki 4, 6, 8 | formalia + język + wierność cytatu |

## Dane wejściowe modułu

**Wszystkie sekcje vault** (case/akta/ratio/strategia/sad) + `vault.redakcja.brief` (zatwierdzony) +
`vault.redakcja.jezyk` (most) + `vault.redakcja.zarzuty*` + `vault.redakcja.zabezpieczenie*`.

## Dane wyjściowe modułu

```
vault.redakcja.pismo = {
  typ: "A-G | A-D",
  draft: {sciezka, hash, szablon: "draft_pisma.md (A-G)", branding: "danaco_core_crs",
          watermark: "DRAFT — do zatwierdzenia"},                         ← TYPE 5 — Draft pisma (Danaco)
  pismo: {sciezka, hash, branding: "operator", szablon: "szablon_pism_obszerne.docx|szablon_pism_krotkie.docx",
          zrodlo: "rozwiniecie zatwierdzonego draftu (nie 1:1)"},         ← TYPE 6 — Pismo procesowe (operator)
  artefakt_pdf:  {sciezka, hash, papier_operatora: true},   ← TYPE 6, po DOPUSZCZONE finału
  most_argumentacyjny: true,
  studio_wywolane: "M5"
}
```

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| **4** | Formalia pisma + zgodność z briefem (11 elem.) | n/d (ZAWSZE aktywna) |
| **6** | Warstwa językowa finalna — most kompletny, poziom ≥ EKSPERT | n/d |
| **8** | Wierność cytatu: norma i ratio decidendi 1:1 z bazy LEX | n/d |

## Uwagi implementacyjne

- **Studio poza M5 = naruszenie bezwzględne** (cecha konstytutywna; wyłapywane przez orchestratora).
- **Sekcja E (uzasadnienie) = ciągła proza, nigdy lista.** Surowa kotwica, wypunktowanie tez lub
  fragment telegramu z vault w E (lub C w A–D) = **DO POPRAWY** w finale (bramki 4 i 6). Numerować
  wolno wyłącznie petitum (D) i listę dowodów (F).
- Każda teza `strategia.linia_wiodaca` → **osobny akapit z domkniętym mostem**; akapaty łączone
  konstrukcjami przejściowymi, nie myślnikami.
- **Branding per krok:** DRAFT PISMA (TYPE 5, spec `draft_pisma.md (A–G)`) na wspólnym brandingu
  **Danaco Core CRS** z watermarkiem (podgląd wewnętrzny do akceptacji operatora); PISMO PROCESOWE
  (TYPE 6) na **wizualnym DOCX operatora**, napisane z Draftu pisma (nie 1:1). Nie pomylić strumieni —
  Draft pisma Danaco / Pismo procesowe operator.
- PDF Pisma procesowego (TYPE 6) powstaje **dopiero po akcepcie Draftu pisma i po DOPUSZCZONE** finału 0–9
  (zasada czystości) — M5 produkuje DOCX i przygotowanie; finalny PDF na papierze operatora emituje
  orchestrator po pełnym audycie.
- Petitum (D) musi być mierzalne — art. 321 § 1 KPC wiąże sąd granicami żądania.
- Most w E sprzężony z bramką 8: co E *wskazuje*, bramka 8 *weryfikuje* 1:1.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
