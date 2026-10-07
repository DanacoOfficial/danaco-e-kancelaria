---
name: danaco-korelacje-contract
description: >-
  Kontrakt wywołania komponentu danaco-korelacje — moduł M4 danaco-mod-korelacje (ostatni
  moduł etapu danaco-case). Wydaje osąd procesowy o powiązaniach (wzmacniają/osłabiają
  linię wiodącą), bada obligatoryjnie blokady formalne (res iudicata, litispendencja,
  art. 386 § 6 KPC) i sygnalizuje wzorzec cross-portfolio. Bramka 7 z częściową zasadą
  POMINIĘTA — część cross-portfolio zależna od portfolio-indeksu (TBD-02). Status: NOWY.
  Agent wykonujący: danaco-agent-case.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania komponentu: danaco-korelacje

`[🆕 NOWY · ⚠ TBD-02]`

---

## 2. Warunek aktywacji — bieg bazowy / delta

### BIEG BAZOWY
```
ZAKRES FORMALNY (res iudicata / litispendencja / 386 §6):
  WARUNEK: ZAWSZE — obligatoryjny, niezależny od portfolio-indeksu
ZAKRES CROSS-PORTFOLIO:
  WARUNEK: WARUNKOWY — aktywny tylko gdy portfolio-indeks dostępny
           ELSE → POMINIĘTA (jawna adnotacja na bramce 7; NIE symuluje PASS)
```

### DELTA
```
WARUNEK: ZAWSZE (zakres formalny)
AKCJA  : czy zapalnik tworzy nowe powiązanie/blokadę?
WERDYKT: UTRZYMAJ | KORYGUJ (386 §6 / litispendencja) | DODATKOWY (równoległa sprawa)
         | UZUPEŁNIJ (historia instancyjna) | WYCOFANIE (R5)
```

Mapowanie:
| Sytuacja zapalnika | Werdykt |
|---|---|
| Brak nowych powiązań | UTRZYMAJ |
| Równoległa sprawa → litispendencja | KORYGUJ / DODATKOWY |
| Nowe rozstrzygnięcie → związanie 386 §6 (ponowne rozpoznanie) | KORYGUJ |
| Aktualizacja historii instancyjnej | UZUPEŁNIJ |

---

## 3. Kontrakt I/O

### Wejście
```
vault.case.strony            (z M1 — test res iudicata)        (obowiązkowe)
vault.case.rezim_procesowy   (z M2 — przedmiot/podstawa)       (obowiązkowe)
portfolio-indeks             (HUB → indeks → case)             (OPCJONALNY ⚠ TBD-02)
vault.case.powiazania        (delta — READ)
```

### Wyjście
```
vault.case.powiazania {
  res_iudicata{ocena,test{strony,zadanie,podstawa},uzasadnienie},
  litispendencja{ocena,sygn_sprawy}, art_386_6{ocena,zakres_zwiazania},
  historia_inst[], cross_portfolio{status,wzmacniaja[],oslabiaja[],sygnal_systemowy}
}
```

---

## 4. Bramki per-modułowe

| Bramka | Warunek PASS | Zasada POMINIĘTA |
|---|---|---|
| **7** (Wysoka) | Res iudicata + litispendencja + 386 §6 ocenione obligatoryjnie; spójność powiązań | **POMINIĘTA** (jawna adnotacja) WYŁĄCZNIE dla części cross-portfolio, gdy brak portfolio-indeksu. Część formalna ZAWSZE oceniana — nie podlega pominięciu |

Walidator: `danaco-tool-gate-audyt`. POMINIĘTA NIE jest PASS — to jawny status pośredni.

---

## 5. Zależności

```
NARZĘDZIA:
  danaco-tool-lex-szukaj      READ        normy 366/192/386, sprawdzenie sygnatur
  danaco-tool-sprawa-podgraf  READ+WRITE  węzeł grafu sprawy (powiązania)
  danaco-tool-korelacje       READ ⚠TBD   cross-fact / portfolio-indeks (gdy dostępny)
  danaco-tool-gate-audyt      GATE        bramka 7

KONSUMUJE:    vault.case.strony (M1), vault.case.rezim_procesowy (M2)
KONSUMUJE(o): portfolio-indeks (HUB) — ⚠ TBD-02
PRODUKUJE:    ogniwa rozstrzygnięte → ratio (kontekst kotwic)
              sygnał systemowy → silnik P1 (danaco-tool-korelacje, cross-fact)
```

---

## 6. Błędy i przypadki brzegowe

| Kod | Sytuacja | Reakcja |
|---|---|---|
| `E-KOREL-01` | Res iudicata BLOKUJE (pełna koniunkcja 366) | STOP konsultacyjny — wstrzymanie do decyzji prowadzącego |
| `E-KOREL-02` | Litispendencja TAK | FLAGA — ryzyko odrzucenia (art. 199 §1 pkt 2) |
| `E-KOREL-03` | Brak portfolio-indeksu | cross-portfolio → POMINIĘTA + adnotacja (NIE FAIL, NIE PASS) |
| `E-KOREL-04` | Wyjście = lista spraw bez oceny | FAIL metodyki P3 — wymagaj osądu wzmacnia/osłabia |
| `E-KOREL-05` | Symulacja PASS przy braku indeksu | ODRZUĆ — POMINIĘTA musi być jawna |

---

## Powiązania

- Skill komponentu: [`SKILL.md`](SKILL.md) · Znacznik decyzji: [`TBD.md`](TBD.md)
- Moduł: [`../../../stages/case/modules/danaco-mod-korelacje.md`](../../../stages/case/modules/danaco-mod-korelacje.md)
- TBD repo: `../../../tbd/tbd-02-portfolio-indeks.md` · `../../../tbd/tbd-04-korelacje-granularnosc.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
