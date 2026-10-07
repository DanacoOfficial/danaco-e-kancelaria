---
name: zasada-czystosci-brandowej
description: >-
  Dokument to metodyka nienaruszalnej reguły czystości brandowej: PDF operatora jest czysty albo nieobecny, nigdy z błędami czy śladami procesu. Ustala granicę KANAŁ 1 (PDF: petitum, uzasadnienie, cytaty z pinpointem, adnotacja autorstwa) vs KANAŁ 2 (vault/log: dossier takeoveru, bramki_fail, flagi UX). Opisuje cztery mechanizmy egzekwujące (bramka 3, finał bramek 0-9, test integralności, segregacja kanałów), przesianie R8 oraz stany wyjścia 1-3, checklistę i typowe pułapki interpretacyjne.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning cross-etapowy — Zasada czystości brandowej (PDF operatora vs. log/vault)

> Pełna metodyka jednej z najważniejszych reguł uczciwości i ochrony marki w architekturze Danaco:
> **co fizycznie wolno umieścić na PDF, który widzi operator (kancelaria), a co wolno wyłącznie
> w kanale technicznym (`danaco-log` / `danaco-vault`)**. Dokument uczy agenta i orchestratora myśleć
> o produkcie końcowym jak o **wizytówce zawodowej wobec sądu i przeciwnika** — a nie jak o roboczym
> zrzucie stanu maszyny. Reguła jest **nienaruszalna**: PDF jest czysty **albo nieobecny**.

---

## 1. Sedno reguły

```
NIENARUSZALNA ZASADA CZYSTOŚCI BRANDOWEJ:

    Produkt operatora (PDF) jest CZYSTY albo NIEOBECNY.
    NIGDY z błędami, logami, adnotacjami technicznymi, śladami procesu.

    Operator widzi GOTOWY, czysty artefakt — albo NIC.
    Błędy żyją w danaco-log. NIE na papierze.
```

Trzy filary, na których stoi reguła:

1. **Czystość produktu.** Operator widzi gotowy artefakt albo nic — nigdy produkt z logami błędów.
2. **Rozdział kanałów.** KANAŁ 1 (PDF) i KANAŁ 2 (vault/index/log) niosą **te same dane źródłowe**
   w dwóch formatach; ślad techniczny zostaje w KANALE 2.
3. **Nieobecność jako stan dozwolony.** Brak PDF (STAN 3) jest **poprawnym** wyjściem — lepszym niż
   PDF skażony błędem.

---

## 2. Dlaczego — uzasadnienie zawodowe i prawne

PDF to dokument, który trafia do **akt sądowych**, do **rąk przeciwnika** i do **klienta**. Każdy
techniczny dopisek na nim:

- **kompromituje kancelarię** — pismo z adnotacją „cytat niezweryfikowany" sygnalizuje sądowi
  niestaranność profesjonalisty;
- **rodzi ryzyko odpowiedzialności** — pełnomocnik zawodowy odpowiada za należytą staranność
  (wzorzec podwyższony); dokument ujawniający własne wątpliwości co do podstawy prawnej osłabia
  pozycję mocodawcy i może być wykorzystany procesowo;
- **podważa autorytet argumentacji** — bramka 6 (warstwa językowa) strzeże tego, by pismo było
  „wolne od sprzeczności i wad podważających autorytet"; adnotacja techniczna jest taką wadą;
- **zaciera granicę** między **treścią sprawy** a **metadanymi procesu** — sąd ma czytać argument,
  nie dziennik pracy maszyny.

> **Wzorzec rozumowania.** Senior counsel oddaje albo czyste pismo, albo informację, że pisma nie ma.
> Nigdy „wersję roboczą z dopiskami korektora". Reguła czystości brandowej koduje tę postawę zawodową
> w architekturze: jakość nie jest deklarowana na papierze — jest **warunkiem** powstania papieru.

---

## 3. Granica: co na PDF (KANAŁ 1), co tylko do log/vault (KANAŁ 2)

```
  ┌────────────────────────────────────────┬─────────────────────────────────────────┐
  │ DOZWOLONE NA PDF (KANAŁ 1 — operator)  │ TYLKO KANAŁ 2 (vault/index/log — Hub)   │
  ├────────────────────────────────────────┼─────────────────────────────────────────┤
  │ • treść merytoryczna A–G / A–D         │ • dossier 3 prób (takeover R2)          │
  │ • petitum, uzasadnienie, wnioski       │ • bramki_fail / status PASS/FAIL/POMIN. │
  │ • cytaty 1:1 z pinpointem (bramka 8)   │ • error_log, przyczyny ZATRZYMANIA      │
  │ • powołane orzecznictwo (most argum.)  │ • flaga UX "STAN 2" (NIE w treści PDF)  │
  │ • adnotacja AUTORSTWA "wykonał: […]"   │ • flaga FLAGOWANE (siła linii — meta)   │
  │ • (delta) "wywołanie: delta / zapalnik:│ • hash_integ, timestamp eksportu, wersja│
  │    [opis] / klasa: [A–E]"              │ • wyniki_delta per etap                 │
  │ • (etap pojedynczy) "brak pipeline"    │ • przesianie[] (PRZYJĘTE/FLAG./ODRZUC.) │
  └────────────────────────────────────────┴─────────────────────────────────────────┘
```

**Kryterium rozróżnienia (pytanie testowe).** Czy ta informacja jest **częścią sprawy** (argument,
żądanie, podstawa, autorstwo, zakres produktu), czy **metadanymi procesu wytwarzania** (jak/ile razy/
z jakim błędem powstała)?
- **Część sprawy** → może na PDF.
- **Metadane procesu** → wyłącznie KANAŁ 2.

> **Uwaga na granicę „autorstwo".** Adnotacja „wykonał: danaco_orchestrator" (STAN 2) jest **dozwolona**
> jako informacja o autorstwie/odpowiedzialności — ale **fakt takeoveru jako zdarzenie techniczne**
> (3×FAIL, która bramka, dossier prób) NIE wchodzi na PDF; sygnalizuje go flaga UX i log. Granica jest
> cienka: „kto firmuje" — tak; „dlaczego musiał firmować i co poszło nie tak" — nie.

---

## 4. Mechanizmy egzekwujące czystość (nie deklaracja — architektura)

Reguła nie jest postulatem etycznym zawieszonym w próżni. Egzekwują ją **cztery twarde mechanizmy**:

```
(1) BRAMKA BLOKUJĄCA (3 — prowenancja LEX):
    cytat spoza bazy 1:1 → FAIL bez retry → PDF NIE powstaje (STAN 3).
    Powód: to nie kwestia jakości (naprawialnej), lecz PRAWDY źródła.

(2) FINAŁ DanacoGate 0–9:
    ZABLOKOWANE → STOP, BRAK PDF, paczka vault/index/log z error_log.
    DO POPRAWY  → zawrót do etapu (PDF wciąż nie powstaje).
    DOPUSZCZONE → dopiero TERAZ eksport KANAŁ 1.

(3) TEST INTEGRALNOŚCI (przed wysyłką):
    treść WCHODZĄCA == treść WYCHODZĄCA z generatora.
    FAIL → error do log + artefakt NIEOBECNY (nawet poprawna treść zniekształcona = brak PDF).

(4) SEGREGACJA KANAŁÓW (5.7 kontraktu):
    PDF z danaco-tool-hub-outbox; log/vault z hub-sync — różne ścieżki, ten sam przesiany vault.
```

> **Kluczowa właściwość.** Oba kanały zasila **TEN SAM** przesiany vault — nie ma rozjazdu między tym,
> co widzi operator na PDF, a tym, co widzi w Hub. Czystość PDF **nie** oznacza ukrywania prawdy: pełna
> prawda (z błędami) jest w KANALE 2, dostępna w Hub. PDF to **przefiltrowany destylat**, nie cenzura.

---

## 5. Czystość a przesianie (R8) — dlaczego nie „wszystko z vault na PDF"

Artefakt PDF jest **syntezą**, nie sklejką. Orchestrator przesiewa (R8) i klasyfikuje każdą sekcję:

```
PRZYJĘTE   → wchodzi do PDF
FLAGOWANE  → wchodzi, ale z sygnałem ryzyka w briefie/przypisie redakcyjnym (nie adnotacją techniczną)
ODRZUCONE  → NIE wchodzi do PDF (sekcja sprzeczna lub oblana na bramce KRYTYCZNEJ)
```

> **Kontrprzykład — „Wszystko z vault idzie na PDF".** BŁĄD. Sekcja sprzeczna z inną (TOR 2) albo
> oblana na bramce KRYTYCZNEJ (TOR 1, ODRZUCONA) **nie może** trafić na PDF. Przesianie jest
> obowiązkowe; bez niego artefakt nosi ryzyka, które bramki miały wyłapać — i przemyca je na czystą
> z pozoru kartę. Czystość brandowa to nie tylko „brak logów" — to także **brak treści, która nie
> przeszła osądu**.

---

## 6. Stany wyjścia w świetle czystości

| Stan | PDF | Co z błędem/śladem | Komentarz czystości |
|---|---|---|---|
| STAN 1 | czysty, autor=agent | brak błędu | produkt wzorcowy |
| STAN 2 | czysty + flaga UX (poza treścią) | dossier+takeover → log; flaga → Hub | PDF nieodróżnialny jakościowo od STAN 1 |
| STAN 3 | **NIEOBECNY** | przyczyna+bramki_fail+error_log → log | brak PDF to **poprawne** wyjście |

Patrz pełna tabela artefaktów: [`stany-wyjscia.md`](stany-wyjscia.md).

---

## 7. Lista kontrolna „czy PDF jest czysty"

- [ ] zero adnotacji technicznych w treści (brak „bramka X fail", „3×FAIL", „STAN 2", „niezweryfikowane")
- [ ] każdy cytat 1:1 z bazy LEX z pinpointem (bramka 3 + 8 PASS)
- [ ] żadna sekcja ODRZUCONA nie weszła (R8)
- [ ] adnotacja autorstwa obecna i poprawna (`wykonał:`)
- [ ] (delta) adnotacja wywołania/zapalnika/klasy obecna
- [ ] (etap pojedynczy) adnotacja „brak pipeline" obecna
- [ ] flagi UX (STAN 2) i dossier — **wyłącznie** KANAŁ 2 / Hub, nie na PDF
- [ ] test integralności PASS (treść wchodząca == wychodząca)
- [ ] jeśli cokolwiek z powyższego FAIL → **PDF NIEOBECNY** (STAN 3), nie „PDF z dopiskiem"

---

## 8. Pułapki

- **„Dodam małą adnotację, żeby operator wiedział o ryzyku."** Ryzyko sygnalizuje **brief/Hub**, nie
  treść PDF. Adnotacja techniczna na piśmie = naruszenie marki.
- **„Lepszy PDF z błędem niż brak PDF."** Odwrotnie — brak PDF (STAN 3) jest dozwolony i bezpieczny;
  PDF z fałszywym cytatem jest katastrofą zawodową.
- **„Czystość = ukrywanie problemów."** Nie — pełna prawda jest w KANALE 2 (log/vault, Hub). Czystość
  dotyczy wyłącznie **produktu operatora**, nie całości systemu.
- **„Flaga STAN 2 musi być na piśmie, bo to autorstwo."** Autorstwo (`wykonał:`) — tak; **zdarzenie
  takeoveru** — nie. To metadane procesu.
- **„Wszystko z vault na PDF — przecież przeszło."** Nie wszystko przeszło; przesianie (R8) odrzuca
  sekcje sprzeczne/oblane na KRYTYCZNEJ.

---

## Powiązania

- Stany wyjścia: [`stany-wyjscia.md`](stany-wyjscia.md)
- Kontrakt: [`../contracts/danaco-contract-orchestrator.md`](../contracts/danaco-contract-orchestrator.md) (SEKCJE 5.5–5.8: czystość, kanały, synteza R8)
- Bramki: [`system-bramek-0-9.md`](system-bramek-0-9.md) (3 BLOKUJĄCA, finał, POMINIĘTA)
- Segregacja narzędzi/kanałów: [`segregacja-narzedzi.md`](segregacja-narzedzi.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
