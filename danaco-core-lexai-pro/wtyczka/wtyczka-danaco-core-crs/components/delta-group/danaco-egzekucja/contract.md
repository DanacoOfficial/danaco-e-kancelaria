---
name: danaco-egzekucja-contract
description: >-
  Kontrakt wywołania komponentu danaco-egzekucja — realizuje czynności egzekucyjne zmierzające
  do przymusowego zaspokojenia świadczenia z tytułu wykonawczego: dobór sposobu egzekucji
  (art. 758 i n. KPC — 880/889/921), wniosek do komornika, kalkulacja opłat komorniczych
  i — warunkowo — skarga na czynności komornika w terminie 7 dni (art. 767 KPC). Moduł
  warunkowy (silnik czynności egzekucyjnych) etapu danaco-delta, grupa delta-group —
  kontrakt jakościowy, bez progu ilościowego.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — danaco-egzekucja

---

## 1. Warunek aktywacji (bieg bazowy / delta)

| Ścieżka | Aktywacja | Warunek |
|---|---|---|
| **bazowa** (nowa sprawa) | ❌ NIEAKTYWNY | Egzekucja to faza po rozstrzygnięciu — bieg bazowy jej nie prowadzi. |
| **delta** | ✅ WARUNKOWY | `IF tytul_wykonawczy.prawomocny=TRUE AND wniosek_egzekucyjny.zlozony=FALSE THEN run` |

Bramka kolejności: `IF brak klauzuli → najpierw danaco-mod-delta-klauzula` (art. 776 KPC). Może biec OBOK re-runu, nigdy zamiast. Brama wejścia: wyłącznie po delegacji orchestratora.

---

## 2. Kontrakt I/O

### Wejście (od orchestratora)
```
tytul_wykonawczy    : {prawomocny:bool, tresc}   (vault.redakcja)
wartosc_swiadczenia : kwota
majatek_dluznika    : opis (opcjonalny)
```

### Wyjście (danaco-agent-vault-delta — sekcja delta-mod-egzekucja)
```
sposob_egzekucji    : [art. 758 i n. KPC — 880/889/921/...]
wniosek_egzekucyjny : {komornik, tresc}            (art. 796–797 KPC)
oplaty              : {kwota, podstawa}            (ustawa o kosztach komorniczych)
skarga_767?         : {przedmiot, termin:7dni}     (art. 767 KPC, warunkowo)
KANAŁ 1 (PDF): wniosek egzekucyjny (+ skarga 767)
KANAŁ 2: danaco-index + danaco-log
```

---

## 3. Bramki per-modułowe

| Bramka | Warunek PASS | Zasada POMINIĘTA |
|---|---|---|
| **1 — terminy** | Termin skargi 767 zarejestrowany (jeśli dotyczy) | POMINIĘTA = jawna adnotacja gdy brak czynności komornika |
| **3 — prowenancja** | Przepisy egzekucyjne i stawki opłat cytowane 1:1 z LEX | nie do pominięcia (KRYTYCZNA) |

Bez progu ilościowego — kontrakt jakościowy. Ocena: `danaco-tool-etap-waliduj`.

---

## 4. Zależności

- **Narzędzia:** `danaco-tool-egzekucja-oplata-komornicza`, `danaco-tool-lex-pakiet` ({akt:"KPC", art:"758,776,796,889,921,767"}), `danaco-tool-studio-draft` ({typ:"wniosek_egzekucyjny"}), `danaco-tool-terminy-rejestr` ({termin:"skarga_767", dni:7}).
- **Komponenty:** `danaco-koszty` (opłaty), `danaco-studio` (pismo), `danaco-terminy` (termin), `danaco-reach` (orkiestracja fazy — woła egzekucję).
- **Moduł poprzedzający:** `danaco-mod-delta-klauzula` (obligatoryjnie, gdy brak tytułu wykonawczego).

---

## 5. Błędy i obsługa (3-strike, R-serie)

| Sytuacja | Reakcja |
|---|---|
| Wniosek egzekucyjny bez klauzuli/tytułu | Cofnij → `danaco-mod-delta-klauzula` najpierw (art. 776 KPC) |
| Stawka opłaty z pamięci, nie z LEX | FAIL bramki 3 → retry z prowenancją |
| Termin skargi 767 nieobliczony | FAIL bramki 1 → retry |
| Pomylenie środka (skarga 767 zamiast powództwa 840) | Korekta doboru środka |
| Wybór sposobu przy wielu opcjach | Eskalacja `danaco-tool-orchestrator-checkpoint` |
| 3× FAIL z tej samej przyczyny | Takeover chirurgiczny orchestratora (R2) → STAN 2 |

---

## 5a. Stany wyjścia (exit states)

| Stan | Kod | Opis |
|---|---|---|
| **STAN 0** | `SUCCESS` | Wniosek egzekucyjny skompletowany i wyeksportowany (KANAŁ 1); opłaty obliczone z LEX; termin skargi 767 zarejestrowany (jeśli dotyczy); bramki 1 i 3 PASS. |
| **STAN 1** | `PENDING_KLAUZULA` | Brak klauzuli wykonalności — komponent wstrzymany; kontrola przekazana do `danaco-mod-delta-klauzula`; powrót po uzyskaniu tytułu wykonawczego. |
| **STAN 2** | `TAKEOVER` | 3× FAIL z tej samej przyczyny (bramka 1 lub 3) — takeover chirurgiczny orchestratora (R2); komponent zawieszony do interwencji. |
| **STAN 3** | `CHECKPOINT` | Wybór sposobu egzekucji przy wielu równorzędnych opcjach bez wiedzy o majątku dłużnika — eskalacja do `danaco-tool-orchestrator-checkpoint`; oczekiwanie na decyzję operatora. |
| **STAN 4** | `BLOCKED_NO_ASSET` | Majątek dłużnika nieznany, dobór sposobu niemożliwy bez ryzyka bezskuteczności — sygnalizacja potrzeby wyjawienia majątku (art. 913 i n. KPC); oczekiwanie. |

---

## 6. Plik spec

Pełna metodyka: [`SKILL.md`](SKILL.md). Moduł: `stages/delta/conditional-modules/danaco-mod-delta-egzekucja.md` (+ `danaco-mod-delta-klauzula.md`). Orkiestracja fazy: `components/delta-group/danaco-reach/`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
