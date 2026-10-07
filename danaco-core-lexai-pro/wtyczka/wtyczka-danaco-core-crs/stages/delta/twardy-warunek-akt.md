---
name: twardy-warunek-akt
description: >-
  Definiuje twardy, trójstanowy (FALSE/UNCERTAIN/TRUE) warunek powrotu agenta delta do pełnych akt
  sprawy (R6), poprzedzony filtrem relacyjnym korelującym nowy zapalnik ze streszczeniem danaco-index.
  Opisuje gradację głębokości analizy (G1–G3, z obligatoryjnym G3 dla klasy C), konsekwencje pominięcia
  warunku (FAIL bramki 2, ryzyko prekluzji z art. 217 §2 i 381 KPC) oraz schemat decyzyjny i przykłady
  błędnego rozumowania. Decyzja obligatoryjna, kompetencja orchestratora, nie agenta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Twardy Warunek Powrotu do Akt — v2 (trójstan + filtr relacyjny, R6)

> Powiązania: [`SKILL.md`](SKILL.md) · [`agent.md`](agent.md) · [`pipeline-delta.md`](pipeline-delta.md) · [`learning/twardy-warunek-akt.md`](learning/twardy-warunek-akt.md) · kontrakt: [`../../contracts/danaco-contract-orchestrator.md`](../../contracts/danaco-contract-orchestrator.md) (4.5)

---

## 1. Zasada

Warunek jest **TWARDY** — kodowany w kontrakcie każdego etapu delta i inicjowany przez
**orchestratora**. Decyzja **NIE należy do agenta** — jest **obligatoryjna**, jeśli test = TRUE.
Agent wykonuje gradację wskazaną przez orchestrator; wynik testu **OBOWIĄZUJE** agenta.

```
v2: Test TRÓJSTANOWY (nie binarny) z DOMNIEMANIEM FALSE.
    Kompetencja ORCHESTRATORA. Wynik OBOWIĄZUJE agenta.
```

**Dlaczego twardy, a nie uznaniowy.** Gdyby powrót do akt był uznaniem agenta, agent „w pośpiechu"
mógłby go pominąć — a pominięcie luki faktycznej grozi **prekluzją dowodową** (art. 217 §2 KPC,
art. 381 KPC) i nieodwracalną utratą argumentu w II instancji. Dlatego warunek jest sztywnym `if/then`
z domniemaniem oszczędnym (FALSE), lecz z **obligatoryjnym** powrotem, gdy test to wymusza.

---

## 2. R-FILTR-RELACYJNY — korelacja krzyżowa PRZED testem (KROK 0)

```
KROK 0 (przed testem trójstanowym): Korelacja krzyżowa:
  Czy nowy zapalnik koreluje z treścią STRESZCZENIA akt (danaco-index)?
    → Streszczenie POKRYWA temat:    SHALLOW (poziom 1) — start od streszczenia
    → Streszczenie NIE POKRYWA:      sprawdź pełny test (sekcja 3)

  PUŁAPKA "streszczenie zatruwa":
    jeśli streszczenie jest BŁĘDNE / NIEPEŁNE, shallow może UTRWALIĆ błąd.
    IF streszczenie = TBD / brak (np. TBD-01) → ZAWSZE pełny test (nie ufaj shallow).
```

**Sens filtru.** `danaco-index` (streszczenia akt) jest tańszym proxy niż pełna analiza dokumentów.
Filtr relacyjny pyta: czy nowy fakt **dotyka** tego, co już streszczono? Jeśli tak i streszczenie jest
wiarygodne — wystarczy płytko. Jeśli streszczenia brak lub jest podejrzane — nie wolno na nim polegać.

---

## 3. Test TRÓJSTANOWY (domniemanie: FALSE)

```
┌──────────┬──────────────────────────────────────────────────────────────────────────┐
│ STAN     │ Warunek + działanie                                                       │
├──────────┼──────────────────────────────────────────────────────────────────────────┤
│ FALSE    │ Brak sygnałów luk faktycznych w vault / streszczeniach (DOMYŚLNY).        │
│ (start   │   → agent startuje od vault + streszczenia (danaco-index)                 │
│  od vault)│  → narzędzia: danaco-tool-sprawa-odczytaj + shallow-scan streszczenia    │
├──────────┼──────────────────────────────────────────────────────────────────────────┤
│ UNCERTAIN│ Zapalnik MOŻE odnosić się do faktów z akt; filtr nie daje pewności.       │
│ (sygnał  │   → SHALLOW-SCAN: skan streszczenia + nagłówki dokumentów BEZ OCR         │
│  słaby)  │   IF shallow potwierdza pokrycie:  → FALSE (start od vault)               │
│          │   IF shallow NIE rozstrzyga:       → TRUE (obligatoryjny powrót)          │
├──────────┼──────────────────────────────────────────────────────────────────────────┤
│ TRUE     │ JEDNOZNACZNA luka: zapalnik odsyła do faktów / zdarzeń / stanu POZA vault │
│ (powrót  │ i streszczeniami → sekwencja OBLIGATORYJNA bez skrócenia (gradacja niżej).│
│  głęboki)│                                                                          │
└──────────┴──────────────────────────────────────────────────────────────────────────┘
```

### Gradacja głębokości (gdy STAN = TRUE)

```
GŁĘBOKOŚĆ 1 — skan nagłówkowy (szybka weryfikacja, ~30 s):
    danaco-tool-pdf-indeks → lista dokumentów + metadane

GŁĘBOKOŚĆ 2 — analiza dokumentów powiązanych (selektywna, ~5–10 min):
    danaco-tool-pdf-tekst (per dokumenty DOTYKAJĄCE zapalnika) + danaco-tool-compas

GŁĘBOKOŚĆ 3 — pełna analiza akt (TYLKO jeśli G2 niewystarczająca):
    danaco-tool-pdf-tekst + danaco-tool-ocr-pdf → WSZYSTKIE dokumenty
    danaco-tool-compas + danaco-tool-diagnostic → deep analyze
    3-KROTNE warstwowe filtrowanie KAŻDEGO zdania i wątku:
        W1: czy zdanie odnosi się do nowego zapalnika?
        W2: jakie skutki procesowe może wywołać nowy materiał?
        W3: czy może OBALIĆ negatywny skutek procesowy z zapalnika?
    DEKONSTRUKCJA do pojedynczego przecinka.
Cel G3: wyciągnięcie WSZYSTKIEGO, co może obalić negatywny skutek procesowy.
```

---

## 4. Gradacja — kiedy która głębokość (per typ zapalnika)

| Zapalnik | Głębokość |
|---|---|
| Nowy dokument krótki (np. postanowienie 1-str.) | G1 → G2 jeśli konieczne |
| Nowy wyrok z uzasadnieniem | **G2 obligatoryjnie** |
| Stagnacja / skarga na przewlekłość (klasa E) | G1 + test terminów |
| Nowy biegły / nowa opinia | G2 → G3 jeśli opinia rozmija się z aktami |
| **Klasa C (niekorzystny wyrok)** | **G3 obligatoryjnie** (pełna analiza — bez wyjątków) |

> Klasa C zawsze G3: niekorzystny wyrok wymaga **pełnej rekonstrukcji** rozumowania sądu (6-wymiarowa
> dekompozycja — patrz [`sad-jako-adwersarz.md`](sad-jako-adwersarz.md)), by zbudować rzetelne
> zaskarżenie.

---

## 5. Konsekwencja pominięcia warunku

```
→ FAIL bramki 2 (pokrycie dowodowe nieadekwatne) — KRYTYCZNA
→ Retry agenta z JAWNYM przypomnieniem warunku w kontrakcie
→ Po 3×FAIL za tę samą przyczynę: takeover CHIRURGICZNY orchestratora (R2) → STAN 2
→ Ryzyko prekluzji: art. 217 §2 KPC, art. 381 KPC — fakty pominięte w aktach
  mogą być WYKLUCZONE w II instancji (utrata nieodwracalna).
```

---

## 6. Schemat decyzyjny (synteza)

```
            ┌─────────────────────────────────────────────┐
            │ KROK 0: FILTR RELACYJNY (korelacja z index)  │
            └───────────────┬─────────────────────────────┘
                            │
          streszczenie pokrywa? ── NIE / TBD ──► pełny test trójstanowy
                            │
                           TAK
                            ▼
                 ┌──────────────────────┐
                 │ TEST TRÓJSTANOWY      │
                 └─────────┬────────────┘
          ┌───────────────┼────────────────┐
        FALSE          UNCERTAIN           TRUE
          │                │                 │
     start od vault   shallow-scan      gradacja G1/G2/G3
                         │   │           (G3 = klasa C)
                  pokrycie?  nie rozstrzyga
                      │           │
                   FALSE        TRUE
```

---

## 7. LEARNING — jak myśleć o powrocie do akt

> **Wzorzec.** Domniemanie FALSE mówi: **zaufaj vault** (to wierna projekcja sprawy), chyba że
> zachodzi **konkretny** powód powrotu. To nie lenistwo — to proporcjonalność: pełna analiza akt jest
> kosztowna, a większość delt nie wymaga jej w całości.

> **Kontrprzykład 1.** „Przyszedł nowy wyrok — wystarczy odczytać vault". BŁĄD — wyrok z uzasadnieniem
> to G2/G3 obligatoryjnie; rozumowanie sądu trzeba zrekonstruować z akt, nie z projekcji.

> **Kontrprzykład 2.** „Streszczenie pokrywa temat, więc na pewno FALSE". UWAGA na pułapkę „zatrucia":
> jeśli streszczenie powstało wadliwie (TBD / niepełne), shallow utrwali błąd. Brak/TBD streszczenia →
> zawsze pełny test.

> **Kontrprzykład 3.** „UNCERTAIN — zrobię od razu G3 dla pewności". Nieproporcjonalne — UNCERTAIN
> rozstrzyga **shallow-scan** (tani), który dopiero kieruje do FALSE lub TRUE. G3 to ostateczność.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
