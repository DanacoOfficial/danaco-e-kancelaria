---
name: danaco-dissect-contract
description: >-
  Kontrakt wywołania komponentu danaco-dissect — dokumentuje tor pełnego prowadzenia sprawy
  procesowej od akt do gotowego pisma: ramowanie, diagnostyka, prawo (ratio), subsumpcja,
  kontra, strategia, pismo A–G i audyt 0–9. Komponent infrastrukturalny nieaktywny jako
  osobny byt operacyjny — logika żyje w orchestratorze (danaco-orchestrator), prowadzącym
  tor przez delegację etapów; kontrakt zachowany jako opis sekwencji i pokrycia bramek
  (0–9, skumulowane przez etapy).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — danaco-dissect

## 1. Rola w pipeline

Pełne prowadzenie polskiej sprawy procesowej **od akt do gotowego pisma** w jednym toku:
wszystkie etapy — od ramowania i diagnostyki, przez prawo (ratio), subsumpcję, kontrę i
strategię, po pismo A–G i audyt 0–9. Scenariusz dla sprawy z aktami na wejściu. Funkcjonalnie
logika przeniesiona do `danaco-orchestrator` (tor pełny = pipeline bazowy, prowadzony przez orchestratora
przez delegację etapów). Realizacja: `orchestrator/SKILL.md` + `routing.md` (ŚCIEŻKA 1) +
kontrakty `danaco-contract-[etap]`.

## 2. Warunek aktywacji (bieg bazowy / delta)

**WARUNKOWY.** Tor pełny aktywuje się dla **nowej sprawy z aktami na wejściu** (ŚCIEŻKA 1 =
bieg bazowy). Dla sprawy w toku → delta (ŚCIEŻKA 2). Realizowany przez orchestratora, nie jako osobny
komponent.

| Warunek | Ścieżka |
|---|---|
| `vault IS NULL` LUB (`vault EXISTS AND ukończone_etapy = 0 AND akta IS NOT NULL`) | BIEG BAZOWY — pełny tor |
| `vault EXISTS AND ukończone_etapy >= 1` | DELTA — re-run sekwencji na delegaturze delta |
| **[DS-BUG-09]** `vault EXISTS AND ukończone_etapy = 0 AND akta IS NULL` | STAN AWARYJNY — vault zainicjowany, brak akt; orchestrator zatrzymuje tor, wysyła żądanie dostarczenia akt lub wycofuje vault; nie uruchamia ani BIEGU BAZOWEGO, ani DELTY |

> **[DS-BUG-03] Uwaga do poprzedniej wersji:** wartość `akta obecne` w tabeli warunków była
> nieformalna i nieparsowalną adnotacją. Powyższe warunki zastąpiono formalnymi predykatami
> SQL-style (`IS NULL`, `IS NOT NULL`, `EXISTS`, `>= 1`) parsowalnych przez orchestratora.

## 3. Kontrakt I/O

**Wejście:** sprawa z aktami na wejściu; założona sprawa (`sprawa-init`) lub zgoda na założenie.

**Narzędzia MCP (przekrojowo, przez agentów etapowych):** `sprawa-init`, `sprawa-projekcja`,
`sprawa-zapisz-sekcje`, `tools-pdf-*`, `tools-ocr-*`, `tools-docx-na-pdf`, `lex-*`,
`studio-*`, `orchestrator-router`, `orchestrator-armata`, `orchestrator-checkpoint`,
`kontrakt-etap`, `etap-waliduj`, `gate-audyt`, `role-waliduj`, `profil-waliduj`.
Koperta: `{ok, dane|blad{...}, wersja_bazowa, wersja, ostrzezenia?}`.

> **[DS-BUG-02] Kontrakt koperty — pole `wersja_bazowa`:** koperta zwrotki musi zawierać
> pole `wersja_bazowa` (numer wersji vault na wejściu do toru/etapu), obok pola `wersja`
> (numer wersji po zakończeniu etapu). Pozwala to zweryfikować delta zmian i wykryć
> współbieżny zapis przez inny proces. Format: `"wersja_bazowa": <int>, "wersja": <int>`.

**Wyjście:** pakiet brandowany + brief (11 elementów) + pismo A–G + raport audytu; eksport
KANAŁ 1 (PDF) ║ KANAŁ 2 (vault/index/log).

## 4. Bramki (skumulowane przez etapy + finał)

| Etap | Bramki |
|---|---|
| case | 0 · 1 · 7 |
| akta | 1 · 2 · 7 |
| ratio | 3 · 7 · 8 |
| strategia | 7 · 9 |
| sad | 7 · 9 (PETL×3) |
| redakcja | 1·2·4·5·6·8 → **FINAŁ 0–9** |

Trzy checkpointy operatora: WIODĄCA_LINIA → WERDYKT_SĘDZIEGO → BRIEF.

## 5. Zależności

- `danaco-orchestrator` — przejął logikę; prowadzi tor przez delegację.
- agenci etapowi `danaco-agent-[etap]` + kontrakty `danaco-contract-[etap]`.
- `danaco-gate` — bramki skumulowane + finał.
- `danaco-rejestr` — stan/graf/wersjonowanie.
- LEX (prowenancja), studio (artefakty/pismo).

## 6. Błędy i reguły brzegowe

- Pominięcie etapu analitycznego skracające tor poniżej pokrycia bramek = zakaz.
- Cytat prawny bez prowenancji LEX (blokada bramki 3) = zakaz.
- Przejście do pisma przy otwartej blokadzie krytycznej/blokującej = zakaz.
- Pełne pismo bez akceptacji briefu = zakaz (checkpoint BRIEF nieprzekraczalny).
- Zakończenie pracy bez śladu delegacji w `danaco-log` = naruszenie integralności.
- **[DS-BUG-08] Reguła wyłączności toru per sprawa:** dla jednej sprawy (id_sprawy) może być aktywny co najwyżej jeden tor w danym momencie. Wykrycie drugiego aktywnego toru dla tej samej sprawy w trakcie pre-walidacji (krok 0) = BLOKADA; orchestrator nie inicjuje nowego toru i zwraca błąd z kodem `TOR_CONFLICT`.
- **[DS-BUG-09] Stan awaryjny `vault EXISTS AND ukończone_etapy = 0`:** patrz tabela warunków aktywacji w sekcji 2 — orchestrator zatrzymuje tor i żąda akt lub wycofuje vault.

## 7. Wyjście kontraktu (proof)

Artefakt końcowy: **pakiet brandowany + brief (11 elementów) + pismo A–G + raport audytu**.
Komponent sterowania/scenariusza — bez własnego progu (progi egzekwowane na etapach). Proof =
przeprowadzony tor + finał Gate + eksport. (W praktyce tor prowadzi orchestrator.)

## Plik spec
Pełny opis: [`SKILL.md`](SKILL.md). Komponent przejmujący logikę i pętla życia: [`../../../orchestrator/SKILL.md`](../../../orchestrator/SKILL.md). Kontrakty: [`../../../contracts/`](../../../contracts/). Registry: [`../../../meta/mapa-pokrycia-37.md`](../../../meta/mapa-pokrycia-37.md).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
