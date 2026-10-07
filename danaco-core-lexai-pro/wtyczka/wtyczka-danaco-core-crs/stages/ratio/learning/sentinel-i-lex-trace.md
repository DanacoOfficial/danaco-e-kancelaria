---
name: sentinel-i-lex-trace
description: >-
  Dokument edukacyjny etapu ratio (learning M0) tłumaczący, dlaczego warstwa
  prawna zaczyna się od sondy sentinel LEX_TRACE sprawdzającej dostępność i
  spójność bazy LEX oraz aktualność norm i orzeczeń przez bramkę R9 sprzężoną
  z R1. Wyjaśnia mechanizm go/no-go, sprzężenie z terminem procesowym
  (DEADLINE-GATE) oraz zasady stosowania w wywołaniu delta. Zawiera schemat
  decyzyjny, przykłady wzorca i kontrprzykładu oraz odniesienia do modułu i
  kontraktu etapu ratio.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ② — Sentinel i LEX_TRACE (sonda go/no-go)

> **Dokument edukacyjny** · Etap: ratio — M0. Uczy, dlaczego warstwa prawna *zaczyna się*
> od sprawdzenia stanu i aktualności bazy LEX — i jak rozumieć wynik go/no-go.

---

## 1. Odpowiednik zawodowy: „stan prawny na dzień"

Doświadczony prawnik przed sporządzeniem pisma sprawdza stan prawny **na dzień**. Cytat
uchylonego przepisu lub nieaktualnej tezy SN kompromituje na pierwszej rozprawie. Sentinel
(M0) jest automatyzacją tego nawyku: zanim agent zacznie budować podstawy, sprawdza, że
ma czym i na czym pracować.

---

## 2. Co bada LEX_TRACE

```
              danaco-tool-sentinel → LEX_TRACE
   ┌──────────────────────────────────────────────────────┐
   │ DOSTĘPNOŚĆ : czy baza LEX odpowiada?                  │
   │ SPÓJNOŚĆ   : czy indeks/pakiety nie są uszkodzone?    │
   │   BRAK / NIESPÓJNA ──────────► NO-GO ► checkpoint     │
   │   OK ──────────────────────────► R9 gate aktualności  │
   └──────────────────────────────────────────────────────┘
```

**Dlaczego to blokuje cały etap.** Bramka 3 (prowenancja) wymaga, by *każdy* cytat
pochodził z wywołania bazy LEX. Jeśli baza jest niedostępna/niespójna, bramka 3 nie ma
jak zadziałać — cały dorobek byłby niepotwierdzalny. Dlatego NO-GO zatrzymuje pracę; nie
wolno „symulować" GO.

---

## 3. R9 — gate aktualności (sprzężony z R1)

LEX dostępny ≠ LEX aktualny. R9 sprawdza, czy *weryfikacja* norm/orzeczeń jest świeższa
niż zapalnik:

```
PER każda norma / orzeczenie:
   IF aktualnosc.data_weryfikacji < zapalnik.data:
       RECOVERY → ponowne wyszukanie aktualnej wersji
       ├─ baza potwierdza aktualność ............. OK
       ├─ norma nowelizowana po dacie weryfikacji . AKTUALIZACJA obligatoryjna
       └─ norma UCHYLONA ......................... TEMPORALNY FAIL → R1 (M1/M4)
```

R9 jest *bramą wejścia* dla R1: wykrywa, że trzeba przeliczyć temporalność; twarde
sprawdzenie (data wejścia/uchylenia vs. data zdarzenia) egzekwuje R1 w M1 i M4.

---

## 4. DEADLINE-GATE — sprzężenie z terminami

Jeśli w sprawie istnieje aktywny **termin procesowy** (zwłaszcza prekluzyjny), sentinel
sygnalizuje bramce 1: czy norma generująca termin pozwala go jeszcze dotrzymać? Cel —
nie generować pisma z normą, której termin już minął (np. wniosek po upływie prekluzji).

---

## 5. Go/no-go w delcie

W delcie M0 jest **obowiązkowy w każdym wariancie** (KROK 0). Dodatkowo bada, czy między
wersją bazową a datą zapalnika norma/orzeczenie nie zostały zmienione. Wykrycie zmiany →
flaga do M1 (przelicz kotwicę) i potencjalna kwalifikacja `KORYGUJ`.

---

## 6. Wzorzec vs. kontrprzykład

| Wzorzec (dobrze) | Kontrprzykład (źle) |
|---|---|
| NO-GO → eskalacja, etap nie startuje | „baza nie działa, ale założę, że normy aktualne" |
| norma uchylona → TEMPORALNY FAIL → R1 | „norma uchylona w 2023, ale sprawa stara, użyję" bez R1 |
| termin prekluzyjny minął → bramka 1 FAIL | pismo z wnioskiem po upływie prekluzji |

> **Zasada:** sentinel nie ocenia *treści* norm — tylko dostępność, spójność i aktualność.
> Ocena merytoryczna należy do M1+. Ale bez GO z M0 żaden moduł merytoryczny nie startuje.

---

## Powiązania

- Moduł: [`../modules/danaco-mod-sentinel.md`](../modules/danaco-mod-sentinel.md)
- Learning: [`metryki-temporalne.md`](metryki-temporalne.md) · [`ratio-overview.md`](ratio-overview.md)
- Kontrakt: [`../../../contracts/danaco-contract-ratio.md`](../../../contracts/danaco-contract-ratio.md) (M0 · R9)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
