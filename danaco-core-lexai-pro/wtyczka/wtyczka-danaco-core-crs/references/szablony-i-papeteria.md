---
name: szablony-i-papeteria
description: >-
  Referencja metodyczna papeterii i czystości brandowej: rozróżnia branding Danaco Core CRS dla
  artefaktów analitycznych (w tym draft pisma A–G z watermarkiem) od brandingu operatora dla pisma
  procesowego (TYPE 6, szablony szablon_pism.docx i szablon_pism_krotkich.docx). Opisuje specyfikację
  papieru, wymogi formalne z art. 126–128 KPC, zakaz śladów maszynerii (statusy bramek, ID, TODO,
  watermark) na finale, test integralności przed eksportem oraz przykład PRZED/PO redakcji i pięć
  pułapek składu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Referencja — Szablony i papeteria (czystość brandowa)

> Warstwa wiedzy (references). Dokument metodyczny — specyfikacja papieru brandowego i reguła czystości.
> Operacyjny odpowiednik: [`../learning/zasada-czystosci-brandowej.md`](../learning/zasada-czystosci-brandowej.md) ·
> [`../learning/stany-wyjscia.md`](../learning/stany-wyjscia.md)
> Szablony fizyczne: [`../assets/szablon_pism.docx`](../assets/szablon_pism.docx) · [`../assets/szablon_pism_krotkich.docx`](../assets/szablon_pism_krotkich.docx)
> Wzory tekstowe: [`wzor-pisma-pelnego.md`](wzor-pisma-pelnego.md) · [`wzor-pisma-krotkiego.md`](wzor-pisma-krotkiego.md)

---

## 0. Po co ta referencja istnieje

Pismo wychodzące z systemu Danaco trafia do **operatora** (KANAŁ 1, PDF) i do **Hub** (KANAŁ 2,
vault/index/log). Operator otrzymuje artefakt, który będzie złożony w sądzie lub przed organem — pod
**własnym brandingiem** i **własną odpowiedzialnością procesową**. To rodzi dwa wymogi twarde:

```
1. PAPETERIA   — pismo musi mieć spójny, profesjonalny, poprawny formalnie wygląd.
2. CZYSTOŚĆ    — pismo NIGDY nie nosi śladów wewnętrznej maszynerii (logów, błędów, adnotacji 3×FAIL).
```

Naruszenie którejkolwiek reguły = **ekspozycja procesowa**: pismo z widocznym „DRAFT", z adnotacją
techniczną albo ze złym brandingiem podważa powagę strony i może wywołać reakcję sądu lub przeciwnika.
Dlatego czystość brandowa jest **regułą bezpieczeństwa**, nie kwestią estetyki.

---

## 1. Dwa branding — kluczowe rozróżnienie (SPEC)

System produkuje dwie klasy dokumentów o RÓŻNYM brandingu. Pomylenie ich to błąd architektury.

```
┌────────────────────────────────────┬───────────────────┬──────────────────────────────────────┐
│ DOKUMENT                           │ BRANDING          │ ROLA                                 │
├────────────────────────────────────┼───────────────────┼──────────────────────────────────────┤
│ Karta sprawy (TYPE 1)              │ Danaco Core       │ artefakt analityczny — wewn./operator│
│ Mapa sprawy (TYPE 2)               │ Danaco Core       │ artefakt analityczny                 │
│ Analiza prawna (TYPE 3, KEYSTONE)  │ Danaco Core       │ artefakt analityczny                 │
│ Memorandum / dossier (TYPE 4)      │ Danaco Core       │ artefakt analityczny — on-demand     │
│ Draft pisma (TYPE 5, warunkowy)    │ Danaco Core CRS   │ working draft pisma + watermark „DRAFT"│
├────────────────────────────────────┼───────────────────┼──────────────────────────────────────┤
│ PISMO PROCESOWE finalne (TYPE 6)   │ OPERATORA         │ dokument składany w sądzie/organie   │
│ pełne A–G / krótkie A–D            │ (szablon_pism*)   │ POZA RDZENIEM brandingu Danaco       │
└────────────────────────────────────┴───────────────────┴──────────────────────────────────────┘

ROZSTRZYGNIĘCIE [właściciel, 29.06.2026]: dawna „sprzeczność/DO ROZSTRZYGNIĘCIA" przy TYPE 5 jest
  ZAMKNIĘTA. Draft (TYPE 5) ma TWARDO branding Danaco Core CRS — podgląd WEWNĘTRZNY do zatwierdzenia
  z watermarkiem „DRAFT — do zatwierdzenia". To NIE jest pismo sądowe i NIE używa szablonu operatora.
  Branding operatora dotyczy WYŁĄCZNIE pisma procesowego (TYPE 6). Draft i pismo procesowe mają RÓŻNY
  branding/szablon mimo podobnej struktury A–G/A–D — pomylenie ich = błąd architektury.
```

> **Zasada naczelna brandingu.** Artefakty (TYPE 1–5), w tym **draft**, niosą markę **Danaco Core CRS** —
> to produkty intelektualne kancelarii-systemu (STRUMIEŃ A). Pismo procesowe (TYPE 6) niesie markę
> **operatora** — bo to on je podpisuje i składa (STRUMIEŃ B). Szablony DOCX pisma procesowego są
> szablonami **operatora**, nie Danaco (patrz §1a i §5).

---

## 1a. Dwa strumienie + dwa generatory + szablony (kanon)

Branding nie jest własnością pojedynczego dokumentu — wynika z przynależności do **strumienia**.
System ma dwa rozłączne strumienie, każdy z własnym generatorem i własną klasą szablonów. To
operacyjny widok rozstrzygnięcia z §1.

```
╔══════════════════════════════════════════════════════════════════════════════════════╗
║ STRUMIEŃ A — ARTEFAKTY DANACO (TYPE 1–5)              branding: DANACO CORE CRS         ║
╠══════════════════════════════════════════════════════════════════════════════════════╣
║  Typy:      TYPE 1 Karta · TYPE 2 Mapa · TYPE 3 Analiza ★ · TYPE 4 Memorandum ·         ║
║             TYPE 5 DRAFT PISMA (working draft pisma A–G + watermark)                     ║
║  Generator: generatory_artefaktow.py  (TYPE 1–4 — branding HARDCODED Danaco, NIE RUSZAĆ)║
║             + generator draftu (TYPE 5 na wspólnym brandingu Danaco, watermark „DRAFT")  ║
║  Szablony (spec treści .md): karta_kontrolna.md (6) · mapa_sprawy.md (14) ·              ║
║             analiza_prawna.md (7) · memorandum_dossier.md (10) · draft_pisma.md (A–G)    ║
║             (warstwa wizualna 1–5: wspólny branding Danaco + watermark dla draftu)       ║
║  Autor:     ZAWSZE orchestrator (synteza z PRZESIANYCH wyników agentów).                 ║
║  Tożsamość: produkt intelektualny kancelarii-systemu Danaco Core CRS.                    ║
╠══════════════════════════════════════════════════════════════════════════════════════╣
║ STRUMIEŃ B — PISMO PROCESOWE (TYPE 6)                 tożsamość: OPERATORA               ║
╠══════════════════════════════════════════════════════════════════════════════════════╣
║  Typy:      TYPE 6 — pismo pełne (A–G) + pismo krótkie (A–D)                             ║
║  Generator: danaco_draft/generator_pism + docxgen (operator.json / operator_config)     ║
║  Szablony:  OSOBNE, dwa pliki DOCX —                                                     ║
║               • szablon_pism_obszerne.docx  → pismo PEŁNE (A–G)                          ║
║               • szablon_pism_krotkie.docx   → pismo KRÓTKIE (A–D)                        ║
║             (w repo fizycznie jako assets/szablon_pism.docx i                            ║
║              assets/szablon_pism_krotkich.docx — patrz §5)                               ║
║  Tożsamość: pismo składane w sądzie/przed organem pod firmą i odpowiedzialnością         ║
║             OPERATORA — POZA rdzeniem brandingu Danaco.                                  ║
║  Finalizacja: po akcepcie Draftu pisma (TYPE 5 → TYPE 6) pełne pismo PISANE/ROZWINIĘTE   ║
║             z zatwierdzonego draftu (NIE 1:1), na papierze operatora.                    ║
╚══════════════════════════════════════════════════════════════════════════════════════╝
```

> **Reguła rozdziału.** Maszyneria `danaco-studio` obsługuje OBA strumienie i dobiera branding/szablon
> **per typ wyjścia**: Danaco dla TYPE 1–5 (w tym draft), operator dla TYPE 6. Orchestrator NIGDY nie
> nadaje draftowi tożsamości operatora ani pismu procesowemu brandingu Danaco. Granica strumieni jest
> twarda — to ona chroni przed dwoma błędami: brandem Danaco na piśmie sądowym i draftem bez marki.

> **Dwa znaczenia słowa „szablon" (rozróżnić tam, gdzie istotne).** Dla artefaktów Danaco (TYPE 1–5)
> „szablon" = **specyfikacja TREŚCI** (.md — CO ma się znaleźć na artefakcie): `karta_kontrolna.md`,
> `mapa_sprawy.md`, `analiza_prawna.md`, `memorandum_dossier.md`, `draft_pisma.md` (A–G). Warstwa
> wizualna TYPE 1–5 to jeden wspólny branding Danaco Core CRS. Dla pisma operatora (TYPE 6) „szablon"
> = **wizualny plik DOCX** operatora (`szablon_pism_obszerne.docx` / `szablon_pism_krotkie.docx`).

---

## 2. Specyfikacja papieru brandowego — pismo procesowe (TYPE 6, operator)

Pismo procesowe finalne to dokument formalny składany przed sądem. Jego papeteria musi spełniać
standard kancelaryjny i nie kolidować z wymogami formalnymi pisma (art. 126 KPC). Specyfikacja
referencyjna (operator dostosowuje do własnej identyfikacji):

```
┌──────────────────┬─────────────────────────────────────────────────────────────────────┐
│ ELEMENT          │ SPECYFIKACJA REFERENCYJNA                                           │
├──────────────────┼─────────────────────────────────────────────────────────────────────┤
│ Format strony    │ A4 (210 × 297 mm), orientacja pionowa                               │
│ Marginesy        │ górny 2,5 cm · dolny 2,5 cm · lewy 3,0 cm · prawy 2,0 cm             │
│                  │ (lewy szerszy — miejsce na bindowanie/akta sądowe)                  │
│ Czcionka tekstu  │ szeryfowa, czytelna (np. Times New Roman 12 pt / odpowiednik)        │
│ Interlinia       │ 1,5 wiersza (czytelność dla sądu; cytaty bloku — 1,0)               │
│ Wyrównanie       │ justowanie (do obu marginesów) w uzasadnieniu                       │
│ Nagłówek (header)│ logo/nazwa operatora + dane kancelarii (opcjonalnie)                 │
│ Stopka (footer)  │ numeracja stron „str. X z Y" + ewentualnie sygnatura wewnętrzna     │
│ Numeracja stron  │ obowiązkowa (pismo wielostronicowe — orientacja sądu i odpisów)     │
│ Akapit           │ wcięcie pierwszego wiersza lub odstęp między akapitami (spójnie)    │
│ Cytat verbatim   │ blok wcięty lub kursywa w cudzysłowie « » (wyróżnienie autorytetu)  │
└──────────────────┴─────────────────────────────────────────────────────────────────────┘
```

### 2.1 Co MUSI być na piśmie procesowym (wymogi formalne — art. 126 § 1 KPC)

```
[ ] oznaczenie sądu/organu i stron (sekcja A–B pisma) — element treści, nie papeterii
[ ] rodzaj pisma i sygnatura (sekcja C)
[ ] numeracja stron (jeśli > 1 strona)
[ ] miejsce na podpis (odręczny lub kwalifikowany elektroniczny — art. 126 § 1 pkt 4 KPC)
[ ] lista załączników i informacja o odpisach dla stron (art. 128 KPC)
```

### 2.2 Czego NIE WOLNO na piśmie procesowym (czystość brandowa — twarda reguła)

```
✗ watermark „DRAFT" / „do zatwierdzenia"          (to znak wersji roboczej — NIGDY na finale)
✗ adnotacja „3×FAIL" / „linia ryzykowna"          (zapis wewnętrzny SAD — żyje tylko w danaco-log)
✗ logi techniczne, identyfikatory sesji, hashe     (KANAŁ 2, nie PDF dla operatora)
✗ komentarze redakcyjne / TODO / [do uzupełnienia] (placeholdery = błąd, nie treść)
✗ ślady maszynerii: nazwy narzędzi, statusy bramek (PASS/FAIL), ID agentów
✗ branding Danaco Core na piśmie TYPE 6            (to dokument operatora, nie Danaco)
✗ błędy / komunikaty o niepowodzeniu              (PDF: czysty ALBO nieobecny — nigdy z błędem)
```

> **Reguła czystości (SPEC, dosłownie):** *„PDF nigdy nie nosi zapisów technicznych, logów ani błędów.
> Błędy żyją WYŁĄCZNIE w danaco-log."* oraz: *„PDF: czysty ALBO nieobecny — NIGDY z błędami /
> adnotacjami technicznymi."* Jeśli pismo nie może być czyste → NIE wychodzi wcale (STAN 3, error log).

---

## 3. Specyfikacja papieru brandowego — artefakty Danaco (TYPE 1–4)

Artefakty analityczne niosą markę **Danaco Core** i są generowane przez hardcodowane generatory
(SPEC: `generatory_artefaktow.py:22-26` — NIE RUSZAĆ). Papeteria Danaco:

```
┌──────────────────┬─────────────────────────────────────────────────────────────────────┐
│ ELEMENT          │ SPECYFIKACJA                                                        │
├──────────────────┼─────────────────────────────────────────────────────────────────────┤
│ Nagłówek         │ logo/nazwa „Danaco Core" + nazwa artefaktu (np. „ANALIZA PRAWNA")   │
│ Stopka           │ metryczka: wersja artefaktu · timestamp · sygnatura sprawy          │
│ Autor (metadane) │ POLE w stopce/metryce, NIE osobna sekcja (W-7: parytet sekcji)      │
│                  │ „wykonał: danaco-agent-[etap]" lub „danaco_orchestrator" (STAN 2)   │
│ Sekcje           │ wg szablonu artefaktu (Karta 6 / Mapa 14 / Analiza 7 / Memorandum 10)│
│ Czystość         │ ta sama reguła — bez logów technicznych w treści artefaktu          │
└──────────────────┴─────────────────────────────────────────────────────────────────────┘
```

> **W-7 (ryzyko regresji).** Autor jest **polem metadanych w metryce/stopce**, NIGDY nową sekcją
> artefaktu — wstawienie sekcji rozbija parytet sekcji (14/6/7/10) walidowany przez walidator. Patrz
> [`subsumpcja-i-argumentacja.md`](subsumpcja-i-argumentacja.md) i kontrakt etapu redakcji.

---

## 4. Draft pisma (TYPE 5) — branding Danaco + watermark obowiązkowy

„Draft pisma" to **artefakt Danaco** (working draft pisma w strukturze A–G; STRUMIEŃ A, wspólny
branding wizualny **Danaco Core CRS**), nie pełne pismo operatora. Jego spec treści to nazwany plik
`draft_pisma.md` (A–G) — w szeregu spec artefaktów Danaco obok `karta_kontrolna.md`, `mapa_sprawy.md`,
`analiza_prawna.md`, `memorandum_dossier.md`. Jego jedynym celem jest akceptacja operatora
(`danaco-tool-hub-brief`). Reguły:

```
✓ spec treści: draft_pisma.md (A–G); branding wizualny WSPÓLNY z artefaktami Danaco Core CRS
  (NIE szablon DOCX operatora — draft pozostaje w torze Danaco)
✓ MUSI mieć watermark „DRAFT — do zatwierdzenia" (czytelny, na każdej stronie)
✓ zawartość: working draft pisma w strukturze A–G (oznaczony jako roboczy)
✓ po akcepcie operatora → finalizacja: pełne pismo PISANE/ROZWINIĘTE z zatwierdzonego draftu
  (NIE 1:1) → TYPE 6 (zmiana strumienia A→B: branding Danaco zastąpiony papierem operatora,
  watermark usunięty; pełna proza wywodu powstaje DOPIERO na piśmie TYPE 6)
✗ draft NIGDY nie jest składany w sądzie — watermark + branding Danaco to bezpiecznik przed pomyłką
```

Diagram przejścia draft → finał:

```
   [studio_draft]              [akcept operatora]            [pisane z draftu → docx→pdf]
  Draft pisma A–G     ───────►  danaco-tool-hub-brief  ───────►  TYPE 6 pisane/rozwinięte
  + watermark „DRAFT"           checkpoint                        z draftu (NIE 1:1), papier
                                                                  operatora, watermark USUNIĘTY
        │                              │                                 │
        └─ brak akceptu ──► korekta ───┘                                 └─► KANAŁ 1 (PDF operatora)
```

---

## 5. Relacja do `assets/szablon_pism.docx` i `assets/szablon_pism_krotkich.docx`

Te dwa pliki DOCX w katalogu `assets/` są **fizycznymi szablonami operatora** używanymi przez generator
pisma (`danaco-tool-studio-artefakt` → `danaco-tool-docx-pdf`). Relacja referencji do szablonów:

```
┌─────────────────────────────┬───────────────────────────────────────────────────────────────┐
│ PLIK                        │ ROLA                                                          │
├─────────────────────────────┼───────────────────────────────────────────────────────────────┤
│ assets/szablon_pism.docx    │ FIZYCZNY szablon pisma PEŁNEGO (A–G) — papier operatora.       │
│                             │ Zawiera: nagłówek/stopkę, marginesy, czcionkę, sekcje A–G      │
│                             │ z komentarzami redakcyjnymi. To „forma", którą wypełnia        │
│                             │ generator treścią z vault.                                     │
├─────────────────────────────┼───────────────────────────────────────────────────────────────┤
│ assets/szablon_pism_        │ FIZYCZNY szablon pisma SKRÓCONEGO (A–D) — papier operatora.    │
│ krotkich.docx               │ Sekcje A–D, papeteria jak wyżej.                              │
├─────────────────────────────┼───────────────────────────────────────────────────────────────┤
│ references/wzor-pisma-      │ TEKSTOWY wzorzec metodyczny A–G z adnotacjami redakcyjnymi —   │
│ pelnego.md                  │ uczy MODEL jak wypełnić sekcje. Nie jest plikiem składu,       │
│                             │ jest wykładem „co i jak ma się znaleźć w każdej sekcji".       │
├─────────────────────────────┼───────────────────────────────────────────────────────────────┤
│ references/wzor-pisma-      │ TEKSTOWY wzorzec metodyczny A–D z adnotacjami.                 │
│ krotkiego.md                │                                                               │
└─────────────────────────────┴───────────────────────────────────────────────────────────────┘
```

**Podział pracy (kluczowy):**

```
DOCX (assets/)  = FORMA / papeteria / skład — co generator fizycznie wypełnia.
MD (references/)= TREŚĆ / metodyka / wzorzec rozumowania — czego model się uczy, by wypełnić dobrze.

      references/wzor-*.md  ──uczy model JAK──►  generator  ──wypełnia──►  assets/szablon_*.docx  ──►  PDF
      (wiedza)                                                            (forma)                    (KANAŁ 1)
```

Innymi słowy: **wzór-pisma-\*.md mówi „co napisać i dlaczego tak"; szablon_\*.docx mówi „jak to ma
wyglądać na papierze".** Oba muszą być zsynchronizowane co do struktury sekcji (A–G / A–D) — jeśli wzór
opisuje sekcję E jako most argumentacyjny P5, szablon DOCX musi mieć w tym miejscu odpowiednią ramę
redakcyjną.

> **Uwaga implementacyjna (SPEC, NIE RUSZAĆ).** `danaco_draft + docxgen + operator.json` to istniejąca
> maszyneria operatora (TYPE 6 — poza zakresem Danaco). Walidator artefaktów, normalizatory, `_zapisz_pdf`
> i `nastepna_wersja` są oznaczone „NIE RUSZAĆ". Zmiany papeterii operatora realizuje operator w swoich
> szablonach DOCX, nie przez modyfikację rdzenia.

---

## 6. Test integralności przed wysyłką (czystość = bezpieczeństwo)

Przed eksportem KANAŁ 1 obowiązuje test integralności (SPEC):

```
treść WCHODZĄCA do generatora  ==  treść WYCHODZĄCA z generatora
PASS → wpis log + wyślij KANAŁ 1
FAIL → error do danaco-log + artefakt NIEOBECNY  (PDF: czysty ALBO nieobecny)
```

Lista kontrolna czystości (przed wpuszczeniem PDF do KANAŁU 1):

```
[ ] brak watermark „DRAFT" na piśmie finalnym (TYPE 6)
[ ] brak adnotacji 3×FAIL / linia ryzykowna / statusów bramek w treści
[ ] brak placeholderów, TODO, [do uzupełnienia], komentarzy redakcyjnych
[ ] brak logów technicznych, ID sesji, hashy, nazw narzędzi w treści PDF
[ ] poprawny branding: TYPE 6 = operator (STRUMIEŃ B); TYPE 1–5 (w tym draft) = Danaco Core CRS (STRUMIEŃ A)
[ ] numeracja stron obecna (pismo > 1 strona)
[ ] miejsce na podpis + lista załączników (art. 126/128 KPC)
[ ] jeśli pismo nie może być czyste → STAN 3: brak PDF, error do danaco-log
```

---

## 6a. WORKED EXAMPLE — fragment z maszynerią → czysta proza finalna (PRZED / PO)

Czystość brandowa (sekcje 2.2, 6) to nie reguła abstrakcyjna — to **operacja redakcyjno-składowa** na
konkretnym tekście. Materiał, który redakcja niesie z vault, **pamięta swoją maszynerię**: statusy
bramek, ślady sad, znaczniki wersji, pinpointy w formie technicznej. Finalizacja **usuwa maszynerię,
zachowując argument**. Ten przykład pokazuje to przejście.

**① PRZED — fragment uzasadnienia z osadzoną maszynerią (forma robocza M2/M5, NIGDY do PDF):**

```
[E.I — most P5, status: gate6 PASS, gate8 PASS]
[USTALA] Pozwany nie wydał rzeczy w terminie {fakt F-3, pinpoint k.14}.
[WSKAZUJE] art. 471 KC «Dłużnik obowiązany...» {lex_artykul OK, sentinel ✓}
[POPIERA] SN I CSK 33/18 «zwłoka... niezależnie od winy» {lex_wiernosc 1:1 PASS, pkt 12}
[KWALIFIKUJE] przesłanki 471 spełnione {kotwica K-2, S=0.71}
[ANTYCYPACJA — z sad, P-siła-wyższa ODPARTA 3/3]
[WNIOSEK] odpowiedzialność — TODO: potwierdzić kwotę z vault.case.koszty
<<DRAFT — do zatwierdzenia · agent: danaco-agent-redakcja · v3>>
```

**② PO — proza finalna, czysta (TYPE 6, papier operatora, do KANAŁU 1):**

> Pozwany nie wydał rzeczy w terminie do dnia 1 marca 2025 r., co potwierdza protokół zdawczo-odbiorczy
> (k. 14). Zgodnie z art. 471 k.c. dłużnik obowiązany jest do naprawienia szkody wynikłej z niewykonania
> lub nienależytego wykonania zobowiązania, chyba że niewykonanie jest następstwem okoliczności, za które
> odpowiedzialności nie ponosi. Jak wskazał Sąd Najwyższy w wyroku z dnia 9 stycznia 2019 r., sygn.
> I CSK 33/18, „zwłoka dłużnika w spełnieniu świadczenia pieniężnego rodzi odpowiedzialność
> odszkodowawczą niezależnie od stopnia jego winy" (uzasadnienie, pkt 12). Skoro pozwany pozostawał w
> zwłoce, a powołana norma wiąże z tym stanem odpowiedzialność odszkodowawczą, za powstałą szkodę
> odpowiada; twierdzenie o sile wyższej, którego pozwany zresztą nie wykazał, oceny tej nie zmienia,
> ciężar dowodu okoliczności zwalniającej spoczywa bowiem na dłużniku. Żądanie zapłaty jest zatem
> uzasadnione co do zasady i co do wysokości.

**③ Co usunięto, co zachowano:**

| Element PRZED | Los w finalizacji | Dlaczego |
|---|---|---|
| `[USTALA]/[WSKAZUJE]…` etykiety funkcji | **USUNIĘTE** | legenda pracy agenta, nie treść pisma |
| `{status: gate6 PASS}`, `S=0.71`, `lex_wiernosc PASS` | **USUNIĘTE** | ślad maszynerii — żyje w danaco-log (KANAŁ 2) |
| `{fakt F-3}`, `{kotwica K-2}` identyfikatory | **USUNIĘTE** | ID wewnętrzne — pismo niesie treść, nie wskaźniki |
| `pinpoint k.14` (forma techniczna) | **ZACHOWANE jako proza** | „(k. 14)" — pinpoint zostaje, zmienia formę |
| norma + ratio verbatim | **ZACHOWANE 1:1** | rdzeń argumentu — wierność cytatu (bramka 8) |
| `[ANTYCYPACJA — z sad]` | **ZACHOWANE jako zdanie** | odparcie wplecione w prozę (zasada 7) |
| `TODO: potwierdzić kwotę` | **ROZSTRZYGNIĘTE lub STAN 3** | placeholder = błąd; albo uzupełnij, albo pismo nie wychodzi |
| `<<DRAFT… v3>>` watermark/wersja | **USUNIĘTE** | znak roboczy — NIGDY na finale (Pułapka 1) |

**④ Reguła.** Test integralności (sekcja 6) sprawdza, czy **treść argumentacyjna** weszła i wyszła
nienaruszona — ale czystość wymaga zarazem, by **cała maszyneria zniknęła**. Te dwa wymogi działają
razem: zachowaj każdy atom prawny (fakt, pinpoint, normę, ratio, subsumpcję, skutek, odparcie), usuń
każdy atom techniczny (etykietę, status, ID, watermark, TODO). Jeśli `TODO`/placeholder nie da się
rozstrzygnąć — pismo **nie wychodzi** (STAN 3, error do danaco-log): PDF czysty albo nieobecny, nigdy z
luką. Przebudowa skrótu w prozę: [`matryca-i-poziomy.md`](matryca-i-poziomy.md) §2.4.

---

## 7. Pułapki

```
PUŁAPKA 1: Watermark „DRAFT" pozostawiony na finale.
  → najgroźniejszy błąd składu. Bezpiecznik: finalizacja USUWA watermark przed PDF operatora.

PUŁAPKA 2: Branding Danaco Core na piśmie procesowym (TYPE 6).
  → pismo składa operator pod swoją marką. Danaco brandujemy TYLKO artefakty analityczne.

PUŁAPKA 3: Wstawienie autora jako sekcji artefaktu zamiast pola metryki.
  → łamie parytet sekcji (W-7). Autor = pole stopki/metryki, nigdy nowa sekcja.

PUŁAPKA 4: Wpuszczenie błędu do PDF („nie udało się pobrać orzeczenia — sprawdź ręcznie").
  → błąd żyje w danaco-log. PDF z błędem = NIE wychodzi (STAN 3).

PUŁAPKA 5: Modyfikacja rdzenia generatora/walidatora dla zmiany papeterii.
  → papeterię operatora zmienia operator w DOCX. Rdzeń (generatory/walidator/_zapisz_pdf) = NIE RUSZAĆ.
```

---

## 8. Powiązania

- [`../learning/zasada-czystosci-brandowej.md`](../learning/zasada-czystosci-brandowej.md) — operacyjna zasada czystości (cross-etap)
- [`../learning/stany-wyjscia.md`](../learning/stany-wyjscia.md) — STAN 1/2/3 i adnotacje autora
- [`wzor-pisma-pelnego.md`](wzor-pisma-pelnego.md) — wzorzec treści A–G (uczy wypełniania szablonu pełnego)
- [`wzor-pisma-krotkiego.md`](wzor-pisma-krotkiego.md) — wzorzec treści A–D
- [`matryca-i-poziomy.md`](matryca-i-poziomy.md) — jakość językowa treści, która trafia na papier
- [`../assets/szablon_pism.docx`](../assets/szablon_pism.docx) · [`../assets/szablon_pism_krotkich.docx`](../assets/szablon_pism_krotkich.docx) — szablony fizyczne (operator)
- [`../stages/redakcja/modules/danaco-mod-pismo.md`](../stages/redakcja/modules/danaco-mod-pismo.md) — moduł M5 (generowanie + skład)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
