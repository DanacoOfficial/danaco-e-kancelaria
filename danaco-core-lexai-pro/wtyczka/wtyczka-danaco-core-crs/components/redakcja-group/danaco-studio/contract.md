---
name: danaco-studio-contract
description: >-
  Kontrakt wywołania komponentu danaco-studio — moduł nadrzędny danaco-mod-pismo (M5 z 6)
  etapu danaco-redakcja; jedyne miejsce wywołania danaco-tool-studio-analiza. Maszyneria
  warstwy artefaktów: strumień A — artefakty Danaco (TYPE 1–5, branding Danaco Core CRS,
  w tym Draft pisma, spec `draft_pisma.md`) oraz strumień B — Pismo procesowe operatora
  (TYPE 6, DOCX operatora po DOPUSZCZONE, z Draftu, nie 1:1), branding wg typu. Zasila
  bramki 4 (formalia), 6 (język) i 8 (wierność cytatu).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania komponentu: danaco-studio

> Alias kanonu: `contract`. Kontrakt **WYWOŁANIA** komponentu.
> Komponent: [`SKILL.md`](./SKILL.md) · Moduł: [`danaco-mod-pismo` (M5)](../../../stages/redakcja/modules/danaco-mod-pismo.md) · Kontrakt etapu: [`danaco-contract-redakcja`](../../../contracts/danaco-contract-redakcja.md)

---

## 2. Warunek aktywacji — BIEG BAZOWY / DELTA

```
BAZOWY: AKTYWNY ZAWSZE (moduł finalnej produkcji).
        Generuje pismo A–G lub A–D per brief.architektura. Studio wywołane TU.

DELTA:  AKTYWNY (delta-M5).
        - generowanie pisma delta (studio jak w biegu bazowym)
        - tryb UTRZYMAJ → moduł NIE produkuje artefaktu (brak PDF; wpis do log)
        - tryb WYCOFANIE (R5) → brak pisma
```

---

## 3. Kontrakt I/O

### Wejście (precondition)

| Wymóg | Źródło | Twardość |
|---|---|---|
| Wszystkie sekcje vault scalalne | `vault.case/akta/ratio/strategia/sad` | TWARDY — studio scala kompletny materiał |
| Brief zatwierdzony (typ, architektura) | `vault.redakcja.brief` (M1) | TWARDY — warunek wejścia |
| Most z M2 | `vault.redakcja.jezyk` | TWARDY — sekcja E pisma |
| Zarzuty / zabezpieczenie | `vault.redakcja.zarzuty*` / `*.zabezpieczenie*` | WARUNKOWY — gdy moduły aktywne |
| Werdykt sadu | `vault.sad` | TWARDY — linia musi się obronić przed pismem |

> Precondition niespełniona (materiał niekompletny / brak briefu / linia nieobroniona) → studio nie
> startuje. Studio NIE generuje pisma z niedokończonego materiału.

### Wyjście (postcondition)

```
vault.redakcja.pismo = {
  typ: "A-G" | "A-D",
  draft: { sciezka, hash, szablon: "draft_pisma.md (A-G)", branding: "danaco_core_crs",
           watermark: "DRAFT — do zatwierdzenia" },               // TYPE 5 — Draft pisma (Danaco)
  pismo: { sciezka, hash, branding: "operator", szablon: "szablon_pism_obszerne.docx|szablon_pism_krotkie.docx",
           zrodlo: "rozwiniecie zatwierdzonego draftu (nie 1:1)" },  // TYPE 6 — Pismo procesowe (operator)
  artefakt_pdf: { sciezka, hash, papier_operatora: true },  // TYPE 6, dopiero po DOPUSZCZONE finału 0–9
  most_argumentacyjny: true,
  studio_wywolane: "M5"
}
```

> **Branding per typ (dwa strumienie).** Draft pisma (TYPE 5, spec `draft_pisma.md (A–G)`) materializuje
> się na wspólnym brandingu **Danaco Core CRS** z watermarkiem (podgląd wewnętrzny do akceptacji
> operatora); Pismo procesowe (TYPE 6) — na **wizualnym DOCX operatora** (papier operatora),
> napisane/rozwinięte z zatwierdzonego Draftu pisma (nie 1:1), po akcepcie Draftu pisma i po DOPUSZCZONE.
> Dwa znaczenia „szablonu": spec treści .md (artefakty Danaco 1–5, w tym `draft_pisma.md`) vs wizualny
> DOCX (Pismo procesowe operatora 6).

---

## 4. Bramki per-modułowe

| Bramka | Warunek PASS | FAIL → | POMINIĘTA |
|---|---|---|---|
| **4** | formalia pisma + zgodność z briefem (11 elem., art. 126 KPC) | korekta struktury | NIGDY (ZAWSZE aktywna) |
| **6** | warstwa językowa finalna — most kompletny, poziom ≥ EKSPERT | korekta językowa | NIGDY |
| **8** | wierność cytatu: norma i ratio decidendi 1:1 z bazy LEX | odrzucenie cytatu spoza bazy | NIGDY |

Po PASS wszystkich trzech → przekazanie do **finału DanacoGate 0–9** (audit-final). Retry zgodny z
regułą 3-strike (R2 takeover chirurgiczny) na poziomie kontraktu etapu.

---

## 5. Zależności

```
WEJŚCIOWE:
  vault.case / akta / ratio / strategia / sad → materiał do scalenia
  vault.redakcja.brief                        → typ, architektura A–G/A–D
  vault.redakcja.jezyk (M2)                    → most P5 (sekcja E)
  vault.redakcja.zarzuty* / zabezpieczenie*    → wkład warunkowy (M3/M4)

WYJŚCIOWE:
  finał DanacoGate 0–9   → audit-final przed emisją PDF
  M6 (danaco-doreczenia) → doręczenie gotowego pisma
  KANAŁ 1 (PDF operatora) || KANAŁ 2 (vault+index+log)

NARZĘDZIA:
  danaco-tool-studio-analiza   (WYŁĄCZNIE M5) — scalenie sekcji vault w narrację
  danaco-tool-studio-artefakt  (WRITE)        — Draft pisma (TYPE 5, spec draft_pisma.md, branding Danaco) ||
                                                Pismo procesowe (TYPE 6, wizualny DOCX operatora, z draftu nie 1:1) — per typ
  danaco-tool-docx-pdf         (WRITE)        — DOCX → PDF (TYPE 6 papier operatora, po DOPUSZCZONE)
  danaco-tool-gate-audyt       (bramki 4,6,8) — formalia + język + wierność cytatu
```

---

## 6. Błędy i stany brzegowe

| Kod | Sytuacja | Reakcja |
|---|---|---|
| `STUDIO_POZA_M5` | wywołanie `studio-analiza` poza M5 | naruszenie architektury bezwzględne — orchestrator blokuje |
| `MATERIAL_NIEKOMPLETNY` | brak sekcji vault do scalenia | studio nie startuje |
| `LINIA_NIEOBRONIONA` | werdykt sadu ≠ BRONI SIĘ | brak wejścia do produkcji pisma |
| `CYTAT_SPOZA_BAZY` | studio dopisało normę/orzeczenie spoza vault | bramka 8 FAIL — odrzucenie |
| `PDF_PRZED_DOPUSZCZONE` | próba emisji PDF przed finałem 0–9 | zablokowane (zasada czystości) |
| `PETITUM_NIEMIERZALNE` | żądanie wieloznaczne (art. 321 § 1 KPC) | bramka 4 — doprecyzowanie petitum |

---

## 7. Inwarianty (nienaruszalne)

> **Zasada czystości brandowej** — pełna metodyka: [`../../../learning/zasada-czystosci-brandowej.md`](../../../learning/zasada-czystosci-brandowej.md). PDF Pisma procesowego (TYPE 6) jest **czysty albo nieobecny** — NIGDY z błędami, logami ani adnotacjami technicznymi.

- **STUDIO WYŁĄCZNIE W M5** — żaden inny etap/moduł nie wywołuje `danaco-tool-studio-analiza`.
- **Studio scala, nie tworzy** — wyłącznie materiał z vault.
- **Dwa strumienie, branding per typ** — artefakty Danaco (TYPE 1–5, branding Danaco Core CRS, w tym
  Draft pisma TYPE 5, spec `draft_pisma.md (A–G)`, z watermarkiem) ≠ Pismo procesowe operatora (TYPE 6,
  wizualny DOCX operatora). Nie pomylić. Pismo procesowe = napisane z Draftu pisma (nie 1:1).
- **PDF Pisma procesowego (TYPE 6) dopiero po akcepcie Draftu pisma i po DOPUSZCZONE finału 0–9** —
  emituje orchestrator (KANAŁ 1).
- **Po M5 → pełny re-audyt DanacoGate 0–9.**

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
