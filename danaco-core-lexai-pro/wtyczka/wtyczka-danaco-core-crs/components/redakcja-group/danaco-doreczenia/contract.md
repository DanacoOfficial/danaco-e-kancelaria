---
name: danaco-doreczenia-contract
description: >-
  Kontrakt wywołania komponentu danaco-doreczenia — etap danaco-redakcja, moduł nadrzędny
  danaco-mod-doreczenia (M6 z 6), wywoływany przez danaco-agent-redakcja w sekwencji M6,
  po finale DanacoGate 0–9 dla samego pisma. Wybiera kanał doręczenia w zależności od reżimu i adresata,
  wykonuje checklist formalny przed wysyłką i rejestruje termin potwierdzenia odbioru w
  harmonogramie procesowym. Zasila bramkę modułową 1 (termin doręczenia — KRYTYCZNA).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania komponentu: danaco-doreczenia

> Alias kanonu: `contract`. Kontrakt **WYWOŁANIA** komponentu.
> Komponent: [`SKILL.md`](./SKILL.md) · Moduł: [`danaco-mod-doreczenia` (M6)](../../../stages/redakcja/modules/danaco-mod-doreczenia.md) · Kontrakt etapu: [`danaco-contract-redakcja`](../../../contracts/danaco-contract-redakcja.md)

---

## 2. Warunek aktywacji — BIEG BAZOWY / DELTA

```
BAZOWY: AKTYWNY ZAWSZE (ostatni moduł — pismo musi zostać doręczone).

DELTA:  AKTYWNY (delta-M6).
        - doręczenie nowego pisma delta per właściwy kanał
        - tryb UTRZYMAJ (brak pisma) → M6 pomijany
        - termin potwierdzenia rejestrowany jak w biegu bazowym, gdy pismo powstało
```

---

## 3. Kontrakt I/O

### Wejście (precondition)

| Wymóg | Źródło | Twardość |
|---|---|---|
| Gotowy artefakt pisma (po finale 0–9) | `vault.redakcja.pismo` | TWARDY — nie doręcza się niegotowego pisma |
| Reżim procesowy | `vault.case.reżim_procesowy` | TWARDY — wybór kanału |
| Adresat | `vault.case.strony` | TWARDY — kanał per typ adresata |
| Deadline | `vault.case.terminy` | TWARDY — bramka 1 |

### Wyjście (postcondition)

```
vault.redakcja.doreczenia = {
  kanal: "e-Doręczenia" | "Portal" | "EPU" | "tradycyjne",
  data_wysylki: "ISO-8601",
  adresat: "...",
  termin_potwierdzenia: "ISO-8601",
  zarejestrowane: true,
  alert_brak_upo_14dni: true
}
```

Postcondition wymaga: kanał zgodny z reżimem **i** checklist 5/5 TAK **i** termin doręczenia
nieprzekroczony **i** termin potwierdzenia zarejestrowany w harmonogramie.

---

## 4. Bramki per-modułowe

| Bramka | Warunek PASS | FAIL → | POMINIĘTA |
|---|---|---|---|
| **1** | termin doręczenia nieprzekroczony + kanał zgodny z reżimem | korekta kanału / interwencja terminowa; eskalacja (R2) | NIGDY (ZAWSZE aktywna) |

> Bramka 1 jest też częścią finału DanacoGate 0–9; zgodność musi być zachowana w obu miejscach
> (M6 i finał).

---

## 5. Zależności

```
WEJŚCIOWE:
  vault.redakcja.pismo       → gotowy artefakt (po finale 0–9)
  vault.case.reżim_procesowy → wybór kanału (e-Doręczenia/Portal/EPU/tradycyjne)
  vault.case.strony          → adresat
  vault.case.terminy         → deadline (bramka 1)

WYJŚCIOWE:
  terminy-rejestr            → termin potwierdzenia w harmonogramie + alert 14 dni
  KANAŁ 2 (log)              → wpis doręczenia (data, kanał, status)

NARZĘDZIA:
  danaco-tool-doreczenia-pakiet   (READ)       — pakiet e-doręczeń per kanał
  danaco-tool-doreczenia-rejestr  (WRITE)      — rejestracja: data, kanał, adresat, status
  danaco-tool-terminy-rejestr     (WRITE)      — termin potwierdzenia + alert 14 dni
  danaco-tool-gate-audyt          (bramka 1)   — termin doręczenia nieprzekroczony
```

---

## 6. Błędy i stany brzegowe

| Kod | Sytuacja | Reakcja |
|---|---|---|
| `PISMO_NIEGOTOWE` | brak artefaktu po finale 0–9 | komponent nie startuje |
| `ZLY_KANAL` | kanał niezgodny z reżimem/adresatem | ryzyko bezskuteczności — dobór właściwego |
| `CHECKLIST_NIEPELNY` | którakolwiek z 5 pozycji ≠ TAK | wstrzymanie wysyłki do uzupełnienia |
| `BRAK_ODPISOW` | mniej odpisów niż art. 128 KPC | uzupełnić (inaczej wezwanie sądu) |
| `TERMIN_PRZEKROCZONY` | deadline doręczenia minął | bramka 1 FAIL — interwencja |
| `BRAK_UPO_14DNI` | brak potwierdzenia odbioru | domniemanie doręczenia + alert operatora |

---

## 6a. Stany wyjścia (exit states)

| Stan | Kod | Opis |
|---|---|---|
| **STAN 0** | `SUCCESS` | Doręczenie wykonane właściwym kanałem; checklist 5/5 TAK; termin potwierdzenia zarejestrowany w harmonogramie; alert braku UPO po 14 dniach aktywny; bramka 1 PASS. |
| **STAN 1** | `BLOCKED_PISMO_NIEGOTOWE` | Pismo nie przeszło finału DanacoGate 0–9 — komponent nie startuje; oczekiwanie na dopuszczone pismo. Kod: `PISMO_NIEGOTOWE`. |
| **STAN 2** | `FAIL_GATE_1` | Bramka 1 FAIL: termin doręczenia przekroczony lub kanał niezgodny z reżimem — interwencja terminowa wymagana; eskalacja R2. |
| **STAN 3** | `CHECKLIST_WSTRZYMANY` | Którakolwiek z 5 pozycji checklisty ≠ TAK — wysyłka wstrzymana do uzupełnienia (brak podpisu / opłaty / odpisów / załączników). |
| **STAN 4** | `ALERT_BRAK_UPO` | Brak UPO po 14 dniach — domniemanie doręczenia aktywne; alert operatora wysłany; oczekiwanie na potwierdzenie lub interwencję. |
| **STAN 5** | `POMIJANY` | Delta, tryb UTRZYMAJ — brak nowego pisma; M6 pominięty; jawny wpis do log. |

---

## 7. Inwarianty (nienaruszalne)

- **Kanał zgodny z reżimem** — e-Doręczenia obowiązkowe dla podmiotów publicznych.
- **Doręczenie = zdarzenie procesowe** — od daty doręczenia biegną terminy (rejestracja obowiązkowa).
- **M6 po finale 0–9** — bramka 1 zgodna w M6 i finale.
- **Alert brak UPO po 14 dniach** — domniemanie doręczenia, powiadomienie operatora.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
