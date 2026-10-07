---
name: README
description: >-
  Zasada organizacji modułów warunkowych delty jako osobnej kategorii, odrębnej od pełnego re-runu
  pipeline case-redakcja. Definiuje moduły jako triggery if/then uruchamiane punktowo dla konkretnych
  zdarzeń formalnych, które nie wyzwalają analizy merytorycznej. Ustala priorytet budowy (najniższy, po
  rdzeniu) i zasadę braku kolizji (moduł i re-run działają równolegle, moduł nie zastępuje re-runu),
  wykaz sześciu modułów z warunkami if/then i akcjami, wzorzec pliku modułu oraz kontrprzykłady granicy.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduły Warunkowe — Zasada Organizacji

> Powiązania: [`../SKILL.md`](../SKILL.md) · [`../zasada-delta.md`](../zasada-delta.md) · [`../pipeline-delta.md`](../pipeline-delta.md) · moduły: [`danaco-mod-delta-egzekucja.md`](danaco-mod-delta-egzekucja.md) · [`danaco-mod-delta-klauzula.md`](danaco-mod-delta-klauzula.md) · [`danaco-mod-delta-terminy.md`](danaco-mod-delta-terminy.md) · [`danaco-mod-delta-ugoda.md`](danaco-mod-delta-ugoda.md) · [`danaco-mod-delta-zabezpieczenie.md`](danaco-mod-delta-zabezpieczenie.md) · [`danaco-mod-delta-incydent.md`](danaco-mod-delta-incydent.md)

---

## 1. Definicja

Moduły warunkowe to **OSOBNA KATEGORIA** — **NIE** są częścią pipeline re-runu. To proste triggery
`if/then` uruchamiane **punktowo** dla konkretnych zdarzeń **formalnych**. **NIE wyzwalają** pełnego
re-runu `case → redakcja`.

```
RE-RUN (rdzeń delta)              MODUŁY WARUNKOWE (osobna kategoria)
──────────────────────           ──────────────────────────────────
zapalnik OTWARTY                 trigger if/then ZAMKNIĘTY (konkretne zdarzenie formalne)
pełny pipeline case→redakcja     pojedyncza akcja punktowa
5 trybów wyniku                  produkt: pismo / wniosek / rejestracja
```

---

## 2. Priorytety implementacyjne

```
NAJNIŻSZY — budowane PO wdrożeniu i ustabilizowaniu RDZENIA pipeline.
Rdzeń (delegatura bazowa + delegatura delta) = WARUNEK KONIECZNY przed wdrożeniem modułów.
```

---

## 3. Zasada braku kolizji

```
Moduły warunkowe MOGĄ działać RÓWNOCZEŚNIE z re-runem (ten sam sprint).
Moduły warunkowe NIE MOGĄ zastępować re-runu.
Przykład: nowy wyrok (zapalnik re-runu — pełny pipeline)
          + prawomocny tytuł wykonawczy (danaco-mod-delta-egzekucja — if/then)
          → OBA niezależnie, równolegle.
```

---

## 4. Wykaz modułów

| Moduł | Warunek (if) | Akcja (then) |
|---|---|---|
| [`danaco-mod-delta-egzekucja`](danaco-mod-delta-egzekucja.md) | tytuł wykonawczy prawomocny + brak wniosku egz. | klauzula / dobór egzekucji / wniosek do komornika / opłaty / skarga art. 767 KPC |
| [`danaco-mod-delta-klauzula`](danaco-mod-delta-klauzula.md) | wyrok prawomocny + brak tytułu wykonawczego | wniosek o klauzulę wykonalności (art. 776 KPC) / opłata / termin doręczenia |
| [`danaco-mod-delta-terminy`](danaco-mod-delta-terminy.md) | termin procesowy aktywny + dni ≤ N | rejestracja + alert operatora (danaco-tool-terminy-rejestr) |
| [`danaco-mod-delta-ugoda`](danaco-mod-delta-ugoda.md) | gotowość ugody obu stron LUB decyzja operatora = ugoda | analiza ugodowa (widełki / BATNA / ocena oferty) |
| [`danaco-mod-delta-zabezpieczenie`](danaco-mod-delta-zabezpieczenie.md) | zmiana okoliczności + nowe przesłanki zabezpieczenia | nowy wniosek o zabezpieczenie (przesłanki / dobór / opłata) |
| [`danaco-mod-delta-incydent`](danaco-mod-delta-incydent.md) | wątek incydentalny (zażalenie / wniosek wpadkowy / skarga formalna) | mini-pipeline z sub-vault (pod-sprawa) |

---

## 5. Wzorzec pliku modułu

Każdy moduł stosuje format `danaco-mod-[nazwa].md` (SPEC §5):
Przynależność · Cel · Warunek aktywacji (if/then) · Skille (bieg bazowy/delta) · Narzędzia · Dane wej./wyj. ·
Bramki per-modułowe · Uwagi implementacyjne. Moduły delta są z natury **delta-only** (uruchamiane
w toku sprawy), więc sekcja „Skille (bieg bazowy)" bywa pusta (`—`).

---

## 6. LEARNING — kiedy moduł, kiedy re-run

> **Wzorzec.** Pytaj: czy zdarzenie wymaga **ponownego przemyślenia całej sprawy** (re-run), czy to
> **formalna czynność punktowa** (moduł)? Uprawomocnienie wyroku → moduł klauzula (punktowo). Nowy
> wyrok merytoryczny → re-run (zmienia analizę). Mogą zajść **oba naraz**.

> **Kontrprzykład.** „Tytuł się uprawomocnił, więc puszczam pełny re-run". Nieefektywne — to
> `danaco-mod-delta-egzekucja` (if/then), nie re-run. Re-run dotyczy zmian **merytorycznych**, nie
> rutynowych czynności egzekucyjnych. Odwrotnie: „nowy niekorzystny wyrok → tylko moduł" — BŁĄD, to
> klasa C, pełny re-run z DODATKOWYM wątkiem zaskarżenia.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
