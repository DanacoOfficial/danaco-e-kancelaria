---
name: audit-final
description: >-
  Opis jedynego w całym pipeline pełnego re-audytu DanacoGate 0-9
  wykonywanego na gotowym piśmie po module M5, przed eksportem, jako
  ostatniej linii obrony przed wypuszczeniem wadliwego dokumentu. Zawiera
  komplet dziesięciu bramek z wagami i skutkami przy FAIL, kotwiczenie
  każdej bramki do konkretnej sekcji pisma, worked example transformacji
  bramki 6, trzy werdykty syntezy (DOPUSZCZONE, DO POPRAWY, ZABLOKOWANE),
  zasadę czystości PDF, status POMINIĘTA oraz tryb takeover.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Audyt Finalny — DanacoGate 0–9 (po module M5, przed eksportem)

> Kontrakt: [`contracts/danaco-contract-redakcja.md`](../../contracts/danaco-contract-redakcja.md) sekcja 4 · Master: [`contracts/danaco-contract-orchestrator.md`](../../contracts/danaco-contract-orchestrator.md) SEKCJA 2

---

## 0. Czym jest finał i dlaczego jest tu, a nie wcześniej

Audyt finalny jest **JEDYNYM miejscem w całym pipeline, gdzie stosowany jest komplet dziesięciu
bramek DanacoGate (0–9)** na materiale finalnym. W całej sekwencji bazowej (`case → akta → ratio →
strategia ⇄ sad → redakcja`) bramki działają **przyrostowo** — każdy etap stosuje podzbiór, bo
testuje *fragmenty*. Dopiero gotowe pismo można ocenić **jako całość**.

> **Dlaczego pełny re-audyt dopiero tu — uzasadnienie metodyczne.** Wcześniejsze etapy nie mają
> jeszcze pisma — mają materiał. Nie da się zmierzyć, czy „każda teza ma pokrycie" (bramka 2),
> dopóki tezy nie są spisane w petitum i uzasadnieniu. Nie da się sprawdzić, czy „reżim wciąż się
> zgadza" (bramka 0), dopóki nie wybrano typu pisma i adresata. Nie da się potwierdzić, że „żaden
> termin nie upłynął w trakcie produkcji" (bramka 1), zanim produkcja się skończy. Finał jest
> **ostatnią linią obrony** przed wypuszczeniem wadliwego pisma — i dlatego **nie zna kompromisu**.

**Wejście finału:** gotowe pismo (DOCX z M5) + `danaco-vault` (wszystkie sekcje) + brief (M1).
**Narzędzie:** `danaco-tool-gate-audyt(..., ktore=[0,1,2,3,4,5,6,7,8,9])`.
**Operator audytu:** orchestrator (nie agent) — agent dostarcza materiał, orchestrator wyrokuje.

---

## 1. Komplet bramek 0–9

| Nr | Przedmiot | Waga | Stosowane do | Przy FAIL |
|---|---|---|---|---|
| **0** | Reżim i dopuszczalność pisma (typ + adresat zgodne z właściwością) | KRYTYCZNA | typ pisma + adresat | **STOP** |
| **1** | Terminy: deadline złożenia + termin doręczenia nieprzekroczone | KRYTYCZNA | termin złożenia | **STOP eksportu** |
| **2** | Pokrycie dowodowe: każda teza → dowód → pinpoint | KRYTYCZNA | każda teza | **STOP eksportu** |
| **3** | Prowenancja LEX: każdy cytat = wywołanie bazy 1:1 (LEX_TRACE) | BLOKUJĄCA | normy + orzeczenia | **BLOKADA PDF** |
| **4** | Formalia + zgodność z briefem (11 elem.) | Wysoka | brief | retry agenta |
| **5** | Zarzuty zaskarżeniowe: format 3-elem. + cytat z zaskarżonego + wpływ | KRYTYCZNA/Wysoka | środki zaskarżenia | retry/STOP — **POMINIĘTA jeśli N/A** |
| **6** | Warstwa językowa + most argumentacyjny (WSKAZUJE+POPIERA) | Średnia/BLOKUJĄCA | uzasadnienie | retry/blokada |
| **7** | Spójność grafu sprawy (brak sprzeczności z vault) | Wysoka | cała treść | retry agenta |
| **8** | Wierność cytatu: norma i ratio decidendi 1:1 z bazy LEX | Wysoka | per cytat | retry agenta |
| **9** | Synteza — werdykt zbiorczy | — | wynik zbiorczy | — |

### Kotwiczenie bramek do treści pisma (co dokładnie sprawdza każda)

```
Gate 0  → sekcja A+C pisma: czy typ pisma dopuszczalny w danym reżimie i do tego adresata
          (np. skarga kasacyjna tylko do SN/NSA; zażalenie tylko na postanowienie zaskarżalne)
Gate 1  → sekcja A (sygnatura→deadline z vault.case) + M6: termin doręczenia w biegu
Gate 2  → sekcja E (uzasadnienie): KAŻDE twierdzenie o fakcie ↔ środek dowodowy ↔ pinpoint
Gate 3  → sekcje E+F: KAŻDY cytat normy/orzeczenia ma poprzedzający LEX_TRACE (wywołanie bazy)
Gate 4  → cała treść ↔ brief (11 elem.): zgodność strony, adresata, przedmiotu, linii, celu
Gate 5  → sekcja zarzutów (M3): format 3-elem. + cytat z zaskarżonego + pinpoint + wpływ na wynik
Gate 6  → sekcja E: most argumentacyjny (WSKAZUJE NORMĘ + POPIERA AUTORYTETEM per twierdzenie),
          poziom mikroredakcji ≥ EKSPERT, zero hedgingu
Gate 7  → cała treść ↔ graf sprawy: brak twierdzenia sprzecznego z ustaleniem wcześniejszego etapu
Gate 8  → per cytat: brzmienie normy i ratio decidendi VERBATIM 1:1 z bazą (pinpoint zgodny)
Gate 9  → agregacja: werdykt zbiorczy z wszystkich powyższych
```

### Bramka 6 jako kontrola transformacji — co audyt wyłapuje

Bramka 6 w finale weryfikuje **rdzeń etapu**: czy schematyczny materiał vault został rzeczywiście
przekuty w prozę, czy tylko „przepuszczony". Audyt odrzuca pismo (DO POPRAWY), gdy w uzasadnieniu
wykryje **ślad telegramu** — surowe pole vault, listę tez zamiast akapitów, identyfikator kotwicy,
poziom mikroredakcji poniżej EKSPERT.

### WORKED EXAMPLE — co audyt odrzuca, a co przepuszcza (przed/po)

> **FAIL bramki 6 → DO POPRAWY** (telegram przeciekł do uzasadnienia — agent skopiował, nie rozpisał):
>
> > *F. Uzasadnienie*
> > Teza K1: pozwany nie zapłacił.
> > - NORMA: art. 471 KC
> > - FAKT: brak zapłaty 30.06
> > - DOWÓD: faktura k.14
> > - SKUTEK: odszkodowanie 80 000 zł
>
> Audyt: surowa kotwica + lista w uzasadnieniu + brak mostu (brak wykładni, subsumpcji, autorytetu) +
> identyfikator „K1" w treści. **Bramka 6 FAIL → DO POPRAWY**: zwrot do M2 z poleceniem rozpisania.

> **PASS bramki 6** (ten sam materiał — transformacja wykonana):
>
> > *F. Uzasadnienie*
> > Pozwany pozostaje w zwłoce ze spełnieniem wymagalnego świadczenia, którego termin upłynął
> > 30 czerwca 2025 r. Zgodnie z art. 471 k.c. dłużnik obowiązany jest do naprawienia szkody wynikłej
> > z niewykonania zobowiązania... Skoro pozwany nie spełnił świadczenia mimo wezwania (faktura VAT
> > nr 14/2025, k. 14), przesłanki odpowiedzialności zostały wykazane, a żądanie zasądzenia kwoty
> > 80 000 zł jest uzasadnione co do zasady i wysokości.
>
> Audyt: ciągły akapit, most domknięty (norma → fakt → dowód → subsumpcja → skutek), zero śladu
> telegramu, poziom elitarny. **Bramka 6 PASS.**

---

## 2. Werdykt bramki 9 — trzy wyjścia

```
DOPUSZCZONE → eksport KANAŁ 1 (PDF brandowy dla operatora)
                   + KANAŁ 2 (nowa wersja vault + index + log dla Danaco HUB)
              warunek: wszystkie KRYTYCZNE/BLOKUJĄCE = PASS, Wysokie = PASS lub naprawione

DO POPRAWY  → orchestrator wskazuje: ETAP do zawrócenia + KONKRETNE korekty + LISTA pinpointów
              → agent koryguje ognisko → PONOWNY finał Gate 0–9 (nie częściowy)
              warunek: bramka Wysoka/Średnia FAIL, możliwa do naprawy bez przebudowy linii

ZABLOKOWANE → STOP / brak PDF / error_log do danaco-log (NIGDY do PDF)
              → paczka vault/index/log z error_log per bramka (KANAŁ 2 bez KANAŁU 1)
              warunek: bramka KRYTYCZNA/BLOKUJĄCA FAIL nienaprawialna (np. termin upłynął)
```

```
                   ┌──────────────────── FINAŁ Gate 0–9 ────────────────────┐
   pismo M5 ──────▶│  0 1 2 3 4 5* 6 7 8  →  9 (synteza)                     │
                   └───────────┬───────────────┬───────────────┬────────────┘
                               ▼               ▼               ▼
                          DOPUSZCZONE      DO POPRAWY       ZABLOKOWANE
                               │               │               │
                        KANAŁ 1 + KANAŁ 2  zawróć+korekty   STOP, brak PDF,
                        (PDF + vault)      → ponowny finał   error_log → log
```

---

## 3. Zasada czystości (nienaruszalna)

> **PDF czysty ALBO nieobecny — NIGDY z błędami.**

PDF brandowy nie zawiera **żadnych** adnotacji technicznych w treści — żadnego „3×FAIL",
„POMINIĘTA", „error", „TBD", komentarza audytowego. Wszystkie ślady techniczne idą do
`danaco-log` (KANAŁ 2), nigdy na papier operatora. Jeśli pismo nie może być czyste — **nie
powstaje PDF**; powstaje paczka vault/index/log z `error_log`. Operator nigdy nie otrzymuje pisma
z wadą formalną zalegalizowaną milczeniem audytu.

---

## 4. Zasada POMINIĘTA (vs PASS, vs FAIL)

```
status = POMINIĘTA        (trzeci status — NIE PASS, NIE FAIL)
adnotacja OBOWIĄZKOWA:    "bramka [N] POMINIĘTA — brak danych: [przyczyna]"
POMINIĘTA nie blokuje pipeline, ALE jest widoczna w raporcie finałowym
POMINIĘTA × bramka KRYTYCZNA = FLAGA dla operatora (nie blokada automatyczna)
ZAKAZ: POMINIĘTA NIGDY nie symuluje PASS
```

**Najczęstszy przypadek:** **bramka 5** POMINIĘTA, gdy pismo nie jest środkiem zaskarżenia (M3
nieaktywowany → brak zarzutów do oceny). Drugi typowy: bramki **1, 2** POMINIĘTE w zakresie M4,
gdy nie ma wniosku o zabezpieczenie.

---

## 5. Tryb takeover (STAN 2) — modyfikacja wag

W trybie takeover chirurgicznego (po 3×FAIL agenta, orchestrator przejmuje ognisko):

```
Bramki 3 i 8 = KRYTYCZNE STOP bez retry (prowenancja i wierność cytatu nie podlegają tolerancji,
               bo to one chronią przed cytatem zmyślonym — najgroźniejszą wadą pisma).
Pozostałe bramki = jak w trybie normalnym.
Wynik takeover = STAN 2: PDF z flagą UX "wykonał: danaco_orchestrator" (flaga w metadanych
               vault/log, NIE w treści PDF — zasada czystości obowiązuje).
```

---

## 6. Sekwencja operacyjna finału (krok po kroku)

```
1. orchestrator: gate_audyt(pismo, vault, brief, ktore=[0..9])
2. zbierz statusy: { 0:PASS, 1:PASS, 2:PASS, 3:PASS, 4:PASS, 5:POMINIĘTA, 6:PASS, 7:PASS, 8:PASS }
3. synteza (Gate 9):
     IF każda KRYTYCZNA/BLOKUJĄCA = PASS  AND  każda Wysoka = PASS  → DOPUSZCZONE
     ELIF FAIL naprawialny (Wysoka/Średnia, bez upływu terminu)     → DO POPRAWY
     ELSE (KRYTYCZNA/BLOKUJĄCA FAIL nienaprawialny)                 → ZABLOKOWANE
4. DOPUSZCZONE → studio_artefakt(DOCX) → docx_pdf(PDF brandowy) → KANAŁ 1
              → sprawa_zapisz_sekcje(redakcja) → nowa wersja vault → KANAŁ 2 → danaco-log
5. DO POPRAWY → zwróć agentowi ognisko + korekty → po korekcie wróć do kroku 1 (pełny finał)
6. ZABLOKOWANE → error_log per bramka → danaco-log → BRAK PDF
```

---

## 7. Powiązania

- Kontrakt etapu (sekcja 4): [`contracts/danaco-contract-redakcja.md`](../../contracts/danaco-contract-redakcja.md)
- Master (DanacoGate, kanały, pliki prawdy): [`contracts/danaco-contract-orchestrator.md`](../../contracts/danaco-contract-orchestrator.md)
- Moduł M5 (źródło materiału finału): [`modules/danaco-mod-pismo.md`](modules/danaco-mod-pismo.md)
- Learning: [`learning/redakcja-overview.md`](learning/redakcja-overview.md) — metodyka etapu (sekcja 4: cechy konstytutywne, finał 0–9)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
