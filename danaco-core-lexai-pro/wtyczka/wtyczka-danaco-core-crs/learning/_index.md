---
name: _index
description: >-
  Indeks warstwy wiedzy cross-etapowej `learning/`: kataloguje 11 dokumentów
  (0–10) uczących zasad wspólnych dla wszystkich etapów pipeline — role i
  uprawnienia, segregację narzędzi, ścieżki wywołania (bazową i delta),
  regułę 3-strike, system bramek 0–9, stany wyjścia, semantykę terminów oraz
  sekwencje bazową i delta. Wskazuje kolejność nauki i przejście do learning
  wg etapu w `stages/[etap]/learning/`, wymienia inwarianty architektury
  (separacja tworzenia od oceny, single writer plików prawdy).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# learning/_index.md — Indeks dokumentów edukacyjnych cross-etapowych

> **Warstwa wiedzy systemu.** Katalog `learning/` to dokumenty edukacyjne **przekrojowe
> (cross-etapowe)** — uczą zasad obowiązujących we WSZYSTKICH etapach pipeline, w
> odróżnieniu od learning per-etap w `stages/[etap]/learning/`. To tu orchestrator
> i agenci **nabywają umiejętności prawnicze, umiejętność rozumowania wg workflow
> i wiedzę** niezbędną do realizacji zadań — nie suche instrukcje, lecz „jak myśleć
> jak prawnik w tej architekturze".

> **Relacja do learning per-etap.** `learning/` = zasady wspólne (architektura, ścieżki,
> bramki, stany, terminy, sekwencje). `stages/[etap]/learning/` = metodyka konkretnej
> fazy (np. kotwica 5-elementowa w ratio, most argumentacyjny w redakcji). Najpierw
> opanuj cross-etapowe, potem zanurz się w per-etapowe.

---

## 1. Pełna lista dokumentów (11)

| # | Dokument | Jednozdaniowy opis |
|---|---|---|
| 0 | [`_index.md`](_index.md) | Ten plik — indeks warstwy wiedzy + zalecana ścieżka nauki dla modelu. |
| 1 | [`architektura-agentowa.md`](architektura-agentowa.md) | Trzy role (orchestrator / agent / komponent), segregacja uprawnień READ/WRITE/BRAK oraz reguła 3-strike z takeover chirurgicznym (R2). |
| 2 | [`segregacja-narzedzi.md`](segregacja-narzedzi.md) | Które narzędzie wolno której roli: `danaco-tool-orchestrator-*` tylko orchestrator, `danaco-tool-studio-*` wyłącznie redakcja, `danaco-tool-gate-audyt` per-moduł vs finał. |
| 3 | [`dwie-sciezki-wywolania.md`](dwie-sciezki-wywolania.md) | BIEG BAZOWY (nowa sprawa, konstrukcja) vs DELTA (sprawa w toku, rewizja) — jedna infrastruktura, dwie delegatury kontraktu (CZĘŚĆ I / CZĘŚĆ II), co gdzie leży. |
| 4 | [`regula-3-strike.md`](regula-3-strike.md) | Próg 3 failures per (etap, bramka), dossier wszystkich 3 prób, takeover → STAN 2 z flagą UX oraz żelazna granica wobec pętli PETL×3. |
| 5 | [`system-bramek-0-9.md`](system-bramek-0-9.md) | Pełna tabela bramek 0–9 z wagami, zasada POMINIĘTA (nie symuluje PASS — P2) i sekwencja per-modułowa vs finałowy re-audyt. |
| 6 | [`stany-wyjscia.md`](stany-wyjscia.md) | STAN 1 / 2 / 3 — tabela artefaktów per stan oraz zasada czystości brandowej (PDF vs log). |
| 7 | [`semantyka-terminow.md`](semantyka-terminow.md) | Gdzie żyją terminy: case (materialne + procesowe-wejściowe), akta (z dokumentów, harmonogram), delta (zarządzanie w czasie, stagnacja). |
| 8 | [`sekwencja-bazowa.md`](sekwencja-bazowa.md) | Pełny pipeline bazowy case→akta→ratio→strategia⇄sad→redakcja, zależności twarde/miękkie per etap, eksport KANAŁ 1 i KANAŁ 2. |
| 9 | [`sekwencja-delta.md`](sekwencja-delta.md) | Pełny re-run delty: identyczna sekwencja, delegatura delta, zapalnik otwarty, tryby UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/WYCOFANIE per etap, twardy warunek powrotu do akt. |
| 10 | [`zasada-czystosci-brandowej.md`](zasada-czystosci-brandowej.md) | Co fizycznie wolno na PDF operatora, a co wyłącznie w `danaco-log`/`danaco-vault`: PDF czysty albo nieobecny, rozdział KANAŁ 1 / KANAŁ 2, nieobecność (STAN 3) jako stan dozwolony. |

> **Status budowy.** Wszystkie 10 dokumentów treściowych (1–10) oraz niniejszy
> `_index` są wytworzone w jakości v1.0 i obecne w katalogu. Zakres warstwy wynika
> ze SPEC (linie 3582–3631); dokument `zasada-czystosci-brandowej` rozwija temat
> czystości brandowej powiązany ze `stany-wyjscia` (SPEC 3612–3615).

---

## 2. Zalecana ścieżka nauki dla modelu

Dokumenty nie są niezależnymi wyspami — układają się w **łuk poznawczy** od fundamentu
ról do dynamiki pipeline. Czytaj w tej kolejności:

```
   FUNDAMENT (kto i co może)
   ─────────────────────────
   ① architektura-agentowa     ← role + uprawnienia + 3-strike (mapa całości)
        │
        ▼
   ② segregacja-narzedzi       ← operacyjna twarz uprawnień (które narzędzie komu)
        │
        ▼
   MECHANIKA WYWOŁANIA
   ───────────────────
   ③ dwie-sciezki-wywolania    ← bieg bazowy vs delta, kontrakt dual-delegatura
        │
        ▼
   KONTROLA JAKOŚCI
   ────────────────
   ④ regula-3-strike           ← co przy porażce wykonania (takeover R2)
        │
        ▼
   ⑤ system-bramek-0-9         ← czym mierzymy jakość (bramki + POMINIĘTA)
        │
        ▼
   STANY I DYNAMIKA  (część 2)
   ──────────────────
   ⑥ stany-wyjscia             ← jak kończy się praca (STAN 1/2/3)
        │
        ▼
   ⑦ semantyka-terminow        ← gdzie żyją terminy (case/akta/delta)
        │
        ▼
   ⑧ sekwencja-bazowa          ← pełny przepływ nowej sprawy
        │
        ▼
   ⑨ sekwencja-delta           ← pełny re-run sprawy w toku
```

### 2.1 Dlaczego ta kolejność

- **Najpierw role (①), potem narzędzia (②)** — nie da się zrozumieć, dlaczego studio
  jest zamknięte poza redakcją, bez wiedzy, czym jest agent vs orchestrator.
- **Ścieżki wywołania (③) przed kontrolą jakości (④–⑤)** — bramki i 3-strike działają
  inaczej w biegu bazowym i w delcie; trzeba najpierw wiedzieć, którą ścieżką idziemy.
- **3-strike (④) przed bramkami (⑤)** — 3-strike to reakcja NA FAIL bramki; sens nabiera
  dopiero po zrozumieniu, że bramki to mechanizm, który napędza retry i takeover.
- **Stany i sekwencje (⑥–⑨) na końcu** — to synteza: znając role, ścieżki i bramki,
  rozumiesz, jak całość przepływa od wejścia do eksportu i jak kończy się każdy bieg.

### 2.2 Po cross-etapowych — zanurzenie w per-etap

Po opanowaniu warstwy cross-etapowej przejdź do learning właściwego dla etapu, który
wykonujesz:

```
   stages/case/learning/      → case-overview → forum → terminy-materialne → koszty → korelacje
   stages/akta/learning/      → akta-overview → ocr → dekompozycja → ciężar-dowodu → mapa-faktów
   stages/ratio/learning/     → ratio-overview → hierarchia-źródeł → kotwica-5-el → prowenancja → linie
   stages/strategia/learning/ → strategia-overview → macierz-6 → model-siły → batna → armata → prognoza
   stages/sad/learning/       → sad-overview → izolacja-linii → struktura-ciosu → petla-konfrontacji
   stages/redakcja/learning/  → redakcja-overview → architektura-pisma → most-argumentacyjny → mikroredakcja → ...
   stages/delta/learning/     → delta-overview → zapalnik-otwarty → twardy-warunek-akt → wyniki-delta → ...
```

---

## 3. Inwarianty, które wybrzmiewają w całej warstwie

Każdy dokument learning konsekwentnie odwzorowuje nienaruszalne inwarianty architektury
(SPEC sekcja 5 BUILD-KERNEL):

- **Separacja tworzenia od oceny** — agent tworzy, orchestrator arbitruje; nikt nie
  ocenia siebie (poza chirurgicznym takeover R2).
- **Single writer plików prawdy** — `danaco-vault` / `danaco-log` / `danaco-index`
  zapisuje wyłącznie orchestrator.
- **Dwie ścieżki, jedna infrastruktura** — BIEG BAZOWY i DELTA dzielą vault, narzędzia, bramki.
- **POMINIĘTA nie symuluje PASS (P2)** — luka jest zawsze jawna.
- **3-strike (R2) ≠ pętla PETL** — porażka wykonania vs słabość merytoryczna.
- **Czystość brandowa** — PDF tylko z treści, która przeszła finał Gate.

---

## Powiązania

- Kontrakt orchestratora: [`../contracts/danaco-contract-orchestrator.md`](../contracts/danaco-contract-orchestrator.md)
- Wzorzec kontraktu dual: [`../contracts/_schema.md`](../contracts/_schema.md)
- Infrastruktura orchestratora: [`../orchestrator/`](../orchestrator/)
- Katalog narzędzi: [`../tools/_index.md`](../tools/_index.md)
- Learning per-etap: [`../stages/`](../stages/)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
