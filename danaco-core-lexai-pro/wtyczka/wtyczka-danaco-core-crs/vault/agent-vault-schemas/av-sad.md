---
name: av-sad
description: >-
  Osobny, nienadpisywalny schemat JSON vaulta próbnego sądu (av-sad), zapisywany metodą append-only w każdej iteracji pętli PETL razy trzy — vault.sad jest jedynie wskaźnikiem do tego pliku. Definiuje pola dla każdej iteracji: cios czteroelementowy (kontrteza, ognisko jako pinpoint linii, podstawa z bazy LEX, skutek), werdykt agenta (BRONI SIĘ/UPADA/DO PRZEBUDOWY), procent przekonania, werdykt orchestratora PASS/FAIL przy progu 80%, koniunkcję warunków a-d oraz znacznik czasu i tryb wywołania.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Schemat danaco-agent-vault-sad (próbny sąd)

> · komponent: `danaco-sedzia`
>
> **STATUS WYJĄTKOWY:** OSOBNY plik (nie część `danaco-agent-vault` głównego), **nienadpisywalny
> per iteracja**. Każda iteracja PETL×3 zachowana odrębnie (append). `vault.sad` w master vault
> jest jedynie wskaźnikiem do tego pliku.

---

## 1. ROLA SEKCJI — DLACZEGO STATUS WYJĄTKOWY

Etap SAD to **próbny sąd**: agent_sad próbuje **obalić własną linię wiodącą** (konfrontacja
adwersaryjna). To jedyny etap z **pętlą zarządzaną przez orchestratora** (PETL×3) i jedyny
schemat z wymogiem **nienadpisywalności per iteracja**.

Dlaczego nienadpisywalność jest kluczowa: trzy iteracje obalania to **trzy odrębne tezy
adwersaryjne**. Orchestrator potrzebuje WSZYSTKICH trzech do:
1. **werdyktu pętli** (czy linia broni się przez 3 rundy),
2. **takeover-dossier** (reguła 3-strike — przy 3×FAIL orchestrator dysponuje pełnym
   materiałem obalającym, by chirurgicznie przejąć rolę agenta),
3. **audytu konfrontacji** (dowód, że linia była realnie testowana, nie „przepuszczona").

Gdyby iteracja nadpisywała poprzednią, utracilibyśmy materiał obalający — a to on jest
najcenniejszy dla wzmocnienia pisma. Stąd **append-only per iteracja**.

### Metodyka prawnicza

- **Cios 4-elementowy:** KONTRTEZA (twierdzenie obalające, falsyfikowalne, sprzeczne z linią)
  / OGNISKO (konkretny pinpoint linii pod ostrzałem) / PODSTAWA (norma/orzeczenie 1:1 z bazy,
  pinpoint) / SKUTEK (co upada gdy cios pada: oddalenie / nieważność / niemożność ochrony).
- **Werdykt orchestratora:** ≥80% przekonania o obaleniu → **FAIL** (linia upada) / <80% → **PASS**.
- **Koniunkcja warunków (a)–(d) — P7:** FAIL wymaga jednoczesnego spełnienia warunków
  konfrontacji (cios trafia w punkt nośny, podstawa zweryfikowana, skutek realny, przekonanie ≥80%).
- **R3 PINPOINT-ADWERSARYJNY:** podstawa ciosu musi mieć pinpoint 1:1 z bazy — cios z pamięci nie liczy się.

---

## 2. WŁASNOŚĆ I PRAWA (status wyjątkowy)

```
Format:     JSON — nienadpisywalne iteracje (append-only)
Właściciel: danaco_orchestrator (APPEND iteracji + werdykt po każdej)
Agent:      danaco-agent-sad — WRITE treści tezy; BRAK prawa modyfikacji poprzednich iteracji
WEJŚCIE A:  danaco-vault/strategia → linia_wiodaca + armata (IZOLACJA — bez linii zapasowych)
```

| Podmiot | Prawo | Uzasadnienie |
|---|---|---|
| `danaco_orchestrator` | **APPEND iteracji + werdykt** | zarządca pętli; ocenia przekonanie |
| `danaco-agent-sad` | **WRITE treści tezy** (nowa iteracja); BRAK modyfikacji poprzednich | autor ciosu; izolowany od linii zapasowych |

---

## 3. SCHEMAT — PER ITERACJA (append-only)

```json
{
  "agent_vault_sad": {
    "sesja_bazowa_DNC-2026-000123": {
      "wejscie_A": { "linia_ref": "L1", "armata_ref": "armata", "_izolacja": "bez linii_zapasowych" },
      "iteracja_1": {
        "teza":      "Linia miarkowania upada — sąd uzna pełne wykonanie za niewykazane",
        "kontrteza": "Dowód 90% wykonania (DOC-004) nie obejmuje istotnego elementu świadczenia",
        "ognisko":   "ogniwo: dowód 90% wykonania (L1.ogniwa[1])",
        "podstawa":  { "zrodlo": "wyrok SN II CSK 14/19", "cytat": "częściowe wykonanie nie wyłącza kary, gdy…",
                       "pinpoint": "uzasadnienie str.5 ak.2", "weryfikacja": "danaco-tool-lex-wiernosc → 1:1 PASS" },
        "skutek":    "Linia traci ogniwo nośne → kara należna w większej części niż zakładano",
        "werdykt":   "BRONI SIĘ", "przekonanie_%": 62,
        "werdykt_orchestratora": "PASS",
        "warunki_PETL": { "a": true, "b": true, "c": false, "d": false },
        "timestamp": "2026-06-29T17:10:00+02:00", "wywolanie": "bazowe"
      },
      "iteracja_2": { "...": "analogicznie — kolejny kąt ataku" },
      "iteracja_3": { "...": "analogicznie" }
    }
  }
}
```

> Klucze sesji: `sesja_bazowa_[id]` → `iteracja_1 / iteracja_2 / iteracja_3 / iteracja_zap_N`;
> `sesja_delta_[id]` → `iteracja_delta_1 / iteracja_delta_2 / iteracja_delta_3`.

### Pola per iteracja — typy, semantyka, walidacja

| Pole | Typ | Semantyka | Walidacja |
|---|---|---|---|
| `teza` | string | pełna teza obalająca (kontrteza+ognisko+podstawa+skutek) | niepusta |
| `kontrteza` | string | twierdzenie obalające (1 zdanie, falsyfikowalne) | sprzeczne z linią; nie parafraza |
| `ognisko` | string | pinpoint punktu linii pod ostrzałem | konkretny (paragraf/fakt/norma), NIE „całość" |
| `podstawa` | object | norma/orzeczenie 1:1 z bazy | `pinpoint` + `weryfikacja` (R3); cytat z bazy nie z pamięci |
| `skutek` | string | co upada gdy cios pada | konkretny skutek procesowy |
| `werdykt` | enum | wynik agenta | ∈ {BRONI SIĘ, UPADA, DO PRZEBUDOWY} |
| `przekonanie_%` | number | przekonanie o obaleniu | ∈ [0,100] |
| `werdykt_orchestratora` | enum | ocena pętli | PASS (<80%) / FAIL (≥80%) |
| `warunki_PETL` | object | koniunkcja (a)–(d) — P7 | FAIL wymaga (a∧b∧c∧d) |
| `timestamp` | datetime | czas iteracji | ISO-8601 |
| `wywolanie` | enum | bazowe/delta | — |

> **Mapowanie werdyktów:** werdykt agenta {BRONI SIĘ / UPADA / DO PRZEBUDOWY} jest oceną
> jakościową; werdykt orchestratora {PASS/FAIL} jest progowy (≥80%). FAIL (linia upada)
> wymaga **koniunkcji (a)–(d)** — nie wystarcza samo wysokie przekonanie.

---

## 4. PĘTLA KONFRONTACJI (zarządzana przez orchestratora)

```
   WEJŚCIE A: linia wiodąca + armata (izolacja)
        │
   iteracja_N: agent buduje cios 4-elementowy → av-sad (APPEND)
        │
   werdykt orchestratora: przekonanie ≥80% ?
        │
   ┌────┴─────────────┐
  FAIL (≥80%)        PASS (<80%)
   │                  │
   ujawnij tezę →     PASS pętli → redakcja
   strategia          (proof_iteracji w av-sad)
   wzmacnia →
   iteracja N+1 (max 3)
        │
   3×FAIL + lepsza linia → STOP (linie zapasowe do redakcji)
   3×FAIL + brak lepszej → PRZEPUŚĆ z adnotacją "3×FAIL" (STAN 1 z flagą)
   żadna linia nie przechodzi → STOP KONSULTACYJNY (Danaco Chat z operatorem)
```

---

## 5. BRAMKI FINALNE (per iteracja)

| Bramka | Treść | Charakter |
|---|---|---|
| **7** | cios w punkt nośny, nie obok | Wysoka |
| **9** | werdykt per iteracja | — |

---

## 6. DELEGATURA DELTA

KROK 0: READ av-sad (poprzednia teza) + vault-delta/strategia-delta (DELTA linia) + zapalnik.
Zadania: weryfikacja, czy nowe okoliczności zmieniają wynik konfrontacji poprzedniej linii z
poprzednią tezą. Klucze: `sesja_delta_[id]` → `iteracja_delta_N`. Nienadpisywalność dotyczy
także iteracji delta. Schemat wyniku delta: [`av-delta.md`](av-delta.md).

---

## 7. POWIĄZANIE Z TBD-06

```jsonc
"iteracja_*": { "required": ["teza","kontrteza","ognisko","podstawa","skutek","werdykt","przekonanie_%","werdykt_orchestratora","timestamp"] },
"podstawa": { "required": ["pinpoint","weryfikacja"] },           // R3 pinpoint-adwersaryjny
"werdykt": { "enum": ["BRONI SIĘ","UPADA","DO PRZEBUDOWY"] },
"werdykt_orchestratora": { "enum": ["PASS","FAIL"] },
"przekonanie_%": { "type": "number", "minimum": 0, "maximum": 100 },
// reguła: werdykt_orchestratora==FAIL  ⟺  przekonanie_%>=80 AND warunki_PETL all true (P7)
// reguła: max 3 iteracje per sesja; append-only (brak update/delete poprzednich)
```

---

## 8. REGUŁY BRZEGOWE I LEARNING

1. **Nienadpisywalność absolutna.** Iteracja raz zapisana jest niezmienialna — nowa iteracja
   = nowy klucz. Modyfikacja = naruszenie architektury i utrata dossier.
2. **Max 3 iteracje per sesja.** 4. iteracja nie istnieje w trybie normalnym (poza `iteracja_zap_N`
   przy zapalniku w trakcie sesji).
3. **FAIL = koniunkcja (a)–(d), nie samo ≥80% (P7).** Wysokie przekonanie bez spełnienia
   wszystkich warunków konfrontacji nie daje FAIL.
4. **Izolacja linii.** Agent_sad NIE zna linii zapasowych — cios w oś, nie w peryferia.
5. **Podstawa z bazy (R3).** Cios oparty na cytacie z pamięci = bramka FAIL.
6. **3×FAIL ≠ porażka systemu.** To sygnał: albo lepsza linia (STOP, zapas do redakcji), albo
   przepuszczenie z adnotacją, albo STOP konsultacyjny — w każdym wypadku dossier (3 iteracje)
   zasila takeover/redakcję.

> **Learning — sąd próbny to falsyfikacja, nie obrona:** agent_sad ma realnie *zniszczyć*
> własną linię. Im mocniejszy cios, który linia przetrwa, tym pewniejsze pismo. Kontrprzykład:
> agent buduje słaby, pozorny cios, by linia „przeszła" → fałszywe poczucie siły, pismo pada
> na prawdziwej rozprawie. Wzorzec: cios celuje w PUNKT NOŚNY, opiera się na zweryfikowanej
> podstawie (pinpoint), a werdykt FAIL spełnia koniunkcję (a)–(d). Trzy iteracje to trzy
> realne próby zabicia linii — ich zapis jest amunicją, nie balastem.

---

## 9. POWIĄZANIA

- Master vault: [`../_vault-master-schema.md`](../_vault-master-schema.md) (`vault.sad` → wskaźnik)
- Kontrakt: `../../contracts/danaco-contract-sad.md` · Etap: `../../stages/sad/`
- Pętla: `../../stages/sad/petla-konfrontacji.md` · Izolacja: `../../stages/sad/learning/izolacja-linii.md`
- Strategia (wejście A): [`av-strategia.md`](av-strategia.md) · Takeover: `../../orchestrator/takeover.md`
- Wersjonowanie per iteracja: [`../versioning.md`](../versioning.md) (§6) · Delta: [`av-delta.md`](av-delta.md)
- TBD: `../../tbd/tbd-06-vault-json-schema.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
