---
name: sad-overview
description: >-
  Dokument edukacyjny (learning pierwszy) etapu sąd przedstawiający ogólną
  metodykę próbnego sądu jako instytucjonalizację mechanizmu
  sędziego-adwersarza we własnej głowie. Wyjaśnia paradoks jakości czerwonego
  zespołu, cztery cechy konstytutywne etapu (izolację agenta, cios
  czteroelementowy, pętlę PETL z orchestratorem jako arbitrem, vault
  niemodyfikowalny), miejsce sadu w pipeline między strategią a redakcją,
  trzy podstawy metodyczne prawa procesowego oraz typowe błędy popełniane
  przez agenta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ① — Sad: ogólna metodyka (rola i izolacja agenta)

> Cel pliku: nauczyć agenta i orchestratora **jak myśleć jak adwersarz** na etapie próbnego sądu — nie tylko „co zrobić", ale „dlaczego red team buduje lepsze pisma".

---

## 1. Sad jako instytucjonalizacja „sędziego we własnej głowie"

Każdy doświadczony procesualista zna mechanizm **„sędziego adwersarza we własnej głowie"**: przed napisaniem pisma wyobraża sobie najgorsze pytanie, jakie zada sąd, i najmocniejszy kontrargument przeciwnika — i sprawdza, czy linia to wytrzyma. Większość prawników robi to *intuicyjnie i niesystematycznie* — i właśnie dlatego przegrywa sprawy, których nie musiałaby przegrać.

Etap **sad instytucjonalizuje** ten mechanizm. To nie „druga opinia" ani „weryfikacja poprawności" — to **atak prowadzony w dobrej wierze**, którego celem jest *obalenie* linii. Różnica jest fundamentalna:

| Tryb pracy | Pytanie | Nastawienie | Wynik |
|---|---|---|---|
| Weryfikacja | „Czy linia jest poprawna?" | Potwierdzające | Zwykle „tak" (potwierdzenie błędu) |
| **Sad (red team)** | „Jak tę linię ZNISZCZYĆ?" | **Wrogie** | Znaleziona słabość albo dowód odporności |

> **Zasada naczelna sadu:** *linia, która nie wytrzymuje ataku, nie wytrzyma rozprawy.* Najlepsza linia, która nie przeżywa konfrontacji z najsilniejszym kontratakiem, jest **linią złudzeń**. Prawnik, który tych słabości nie dostrzegł, ujawni je dopiero na sali — gdzie jest za późno.

---

## 2. Paradoks jakości czerwonego zespołu

```
        im SKUTECZNIEJ sad atakuje
                  │
                  ▼
        tym WIĘCEJ słabości ujawnionych
                  │
                  ▼
        tym MOCNIEJ strategia wzmacnia linię
                  │
                  ▼
        tym LEPSZE pismo wychodzi z redakcji
```

Stąd **sukcesem agenta sad jest ZNALEZIENIE słabości, nie jej zatuszowanie.** Agent, który „obronił" linię, bo nie chciał jej krytykować, **zawiódł** — odebrał systemowi szansę na wzmocnienie. Agent uczciwie zadeklarowanego słabego ciosu (BRONI SIĘ z prawdziwego powodu) wykonał zadanie dobrze; agent udający mocny cios sfałszuje test.

---

## 3. Cztery cechy konstytutywne — dlaczego każda jest niezbędna

### (i) Izolacja agenta

Agent widzi WYŁĄCZNIE `linia_wiodaca` (główna) + `armata`. Dlaczego: cios ma trafić w **OŚ** pisma. Gdyby sad widział linie zapasowe, mógłby „obronić" linię główną myśląc *„przecież mamy plan B"* — i nie zaatakowałby naprawdę. Izolacja zmusza go do testowania linii głównej **tak, jakby była jedyna** (bo na sali rozpraw zwykle jest). Pełny wykład: [`izolacja-linii.md`](izolacja-linii.md).

### (ii) Cios 4-elementowy

KONTRTEZA / OGNISKO / PODSTAWA / SKUTEK — sztywny format. Bez któregokolwiek elementu cios jest **procesowo bezbronny**. To nie biurokracja — to anatomia *każdego* skutecznego zarzutu na sali. Pełny wykład: [`struktura-ciosu.md`](struktura-ciosu.md).

### (iii) Pętla PETL×3 (arbiter = orchestrator)

Agent buduje tezę i **czeka**. Ocenę binarną (≥80% = FAIL) wystawia orchestrator jako **trzecia, niezależna pozycja**. Dlaczego agent nie ocenia: nikt nie jest bezstronnym sędzią własnego ciosu. Pełny wykład: [`petla-konfrontacji.md`](petla-konfrontacji.md).

### (iv) Vault nienadpisywalny (APPEND-ONLY)

Każda iteracja zachowana niezależnie — bo trzy iteracje to **ścieżka rozumowania** (dossier dla takeover), nie tylko wynik końcowy.

---

## 4. Miejsce sadu w pipeline i pętla sad ⇄ strategia

```
case → akta → ratio → strategia ⇄ SAD → redakcja
                          ▲         │
                          └─────────┘
                       PETL×3 (max 3 iteracje):
                       FAIL → strategia wzmacnia → sad atakuje ponownie
```

Sad jest **piątym ogniwem** i jedynym, które **nie buduje** sprawy, lecz **testuje ją na zniszczenie**. Zależność TWARDA od strategii: bez `linia_wiodaca` + `armata` sad nie ma czego atakować. Po PASS (BRONI SIĘ) → redakcja. Po FAIL → strategia wzmacnia, sad atakuje ponownie (max ×3).

---

## 5. Trzy podstawy metodyczne (kotwica w prawie procesowym)

Sad nie jest „kreatywnym burzeniem" — opiera się na realnych mechanizmach procesowych, które sąd i przeciwnik *naprawdę* stosują:

| Mechanizm procesowy | Podstawa | Jak sad to wykorzystuje |
|---|---|---|
| **Ciężar dowodu** | art. 6 KC, art. 232 KPC | Cios w ognisko = „strona nie udowodniła przesłanki X" — najczęstszy realny zarzut. |
| **Przedawnienie / prekluzja** | art. 117–118 KC, art. 203¹, 205¹² KPC | Cios niweczący *zanim* sąd zbada meritum — najtańszy cios przeciwnika. |
| **Domniemanie prawidłowości orzeczenia I inst.** | praktyka apelacyjna, art. 386 KPC | W delcie C: sąd II inst. *broni* wyroku — sad symuluje tę obronę. |

> **Jak myśleć jak adwersarz.** Nie pytaj „czy mam rację" — pytaj „**co zrobiłby najlepszy pełnomocnik przeciwnika, mając tylko moją linię główną i tydzień na przygotowanie**". Najgroźniejszy cios to zwykle nie błyskotliwy kontrargument merytoryczny, lecz **prosty zarzut formalny/dowodowy**, który ucina sprawę przed meritum.

---

## 6. Najczęstsze błędy agenta sad (kontrprzykłady)

| Błąd | Dlaczego szkodzi | Poprawnie |
|---|---|---|
| Atak na peryferie | „Obalił" argument poboczny — nie przetestował linii | Atak w **punkt nośny** (M1) |
| Cios sceptyczny („mam wątpliwości") | To brak tezy, nie kontrteza | Teza **sprzeczna** i falsyfikowalna |
| Cytat z pamięci modelu | Procesowa katastrofa (bramka 3 FAIL) | `danaco-tool-lex-wiernosc` 1:1 |
| Udawanie mocnego ciosu | Fałszuje test → słaba linia idzie do sądu | Uczciwy self-test (a)–(d) |
| Sterowanie pętlą przez agenta | Łamie architekturę (arbiter = orchestrator) | Agent buduje i czeka |

---

## Powiązania

- [`struktura-ciosu.md`](struktura-ciosu.md) — anatomia ciosu 4-elementowego.
- [`petla-konfrontacji.md`](petla-konfrontacji.md) — logika PASS/FAIL ×3.
- [`izolacja-linii.md`](izolacja-linii.md) — dlaczego agent nie dostaje linii zapasowych.
- [`../SKILL.md`](../SKILL.md) · [`../agent.md`](../agent.md) · [`../../../contracts/danaco-contract-sad.md`](../../../contracts/danaco-contract-sad.md).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
