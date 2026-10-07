---
name: av-ratio
description: >-
  Roboczy schemat JSON vaulta agenta etapu ratio (av-ratio), z bramką 3 blokującą prowenancję cytatu, integrowany po PASS bramek 3, 7 i 8 do sekcji vault.ratio. Definiuje pola: sondę Sentinel go/no-go, podstawy prawne z metryką temporalną, orzecznictwo z pinpointem i rankingiem siły, opcjonalną zgodność konstytucyjną, subsumpcję jako kotwice pięcioelementowe (norma, próg, fakt, dowód, skutek) w wariantach, argumentację nieoczywistą oraz kandydatów na linię wiodącą.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Schemat danaco-agent-vault (ratio) — etap DANACO RATIO

> Roboczy vault agenta etapu RATIO. Bramki 3·7·8 (3 = BLOKUJĄCA prowenancja cytatu). Po PASS
> orchestrator przesiewa i integruje do [`vault.ratio`](../_vault-master-schema.md).

---

## 1. ROLA SEKCJI

Etap RATIO buduje **warstwę prawną**: podstawy normatywne (z metrykami temporalnymi),
orzecznictwo (ranking siły), kontrolę konstytucyjną (warunkowo), **subsumpcję na kotwicach
5-elementowych** i argumentację nieoczywistą. To serce rozumowania prawniczego — tu fakt
spotyka normę.

### Metodyka prawnicza

- **Hierarchia źródeł** — Konstytucja → ustawa → rozporządzenie; moc wiążąca, bezpośrednie
  stosowanie Konstytucji (art. 8 ust. 2).
- **Kotwica 5-elementowa (P-subsumpcja):** NORMA / PRÓG / FAKT / DOWÓD / SKUTEK — pełny
  sylogizm prawniczy z dowodowym zakotwiczeniem faktu.
- **Most argumentacyjny (P5):** WSKAZUJE NORMĘ (przepis + brzmienie + zakres) + POPIERA
  AUTORYTETEM (orzeczenie/komentarz). To NIE stary monolit NORMA→FAKT→SUBSUMPCJA→WNIOSEK.
- **Prowenancja cytatu (bramka 3, BLOKUJĄCA, R3):** każdy cytat = wywołanie bazy LEX,
  wierność 1:1 z pinpointem. Cytat z pamięci = bramka 3 FAIL.
- **Metryki temporalne** — atrybut czasowy przepisu (obowiązywał w dacie zdarzenia?); Sentinel
  M0 (sonda LEX_TRACE go/no-go, R1 SENTINEL-TEMPORALNY).

---

## 2. WŁASNOŚĆ I PRAWA

```
WRITE:  danaco-agent-ratio → danaco-agent-vault (ratio)
READ:   vault.akta (fakty, dowody, mapa), vault.case (reżim), baza LEX (przez narzędzia)
PRE:    Sentinel M0 GO/NO-GO — OBOWIĄZKOWY przed działaniem (R1)
```

---

## 3. SCHEMAT (delegatura bazowa)

```json
{
  "agent_vault_ratio": {
    "wywolanie": "bazowe",
    "sentinel": { "lex_trace": "GO", "data_sondy": "2026-06-29", "uzasadnienie": "baza aktualna; brak luk temporalnych" },
    "podstawy_prawne": [
      { "norma": "art. 471 KC", "brzmienie": "Dłużnik obowiązany jest do naprawienia szkody…",
        "metryka_temporalna": { "obowiazuje_od": "1965-01-01", "w_dacie_zdarzenia": true },
        "komentarz": { "zrodlo": "Gniewek/Machnikowski 2023, art.471 nb.5", "teza": "domniemanie winy dłużnika" } }
    ],
    "orzecznictwo": [
      { "kotwica_ref": "K1", "orzeczenie": "wyrok SN z 2019-04-11, III CSK 87/18",
        "teza": "miarkowanie kary umownej dopuszczalne mimo zastrzeżenia ryczałtu",
        "ranking_sily": { "instancja": "SN", "rodzaj": "wyrok", "linia": "dominująca", "waga": 0.85 },
        "rozbieznosci": [ { "orzeczenie": "SA Kraków I ACa 12/20", "stanowisko": "odmienne", "waga": 0.4 } ],
        "cytat_pinpoint": "uzasadnienie str.6 ak.3", "prowenancja": "danaco-tool-lex-szukaj → PASS" }
    ],
    "zgodnosc_konst": null,
    "subsumpcja": [
      { "id": "S1", "teza": "Roszczenie o karę umowną podlega miarkowaniu",
        "warianty": {
          "A": { "norma": "art. 484 §2 KC", "prog": "rażące wygórowanie LUB znaczne wykonanie zobowiązania",
                 "fakt": "zobowiązanie wykonane w 90%", "dowod": "DOC-004 protokół częściowy str.2",
                 "skutek": "obniżenie kary do proporcji niewykonania" },
          "B": { "norma": "…", "prog": "…", "fakt": "…", "dowod": "…", "skutek": "…" }
        },
        "wariant_preferowany": "A" }
    ],
    "argumentacja_niezbo": {
      "klauzule_gen": [ { "klauzula": "zasady współżycia społecznego (art. 5 KC)", "zastosowanie": "nadużycie prawa do pełnej kary" } ],
      "lex_specialis_ukryta": [],
      "synteza": "Połączenie miarkowania (484 §2) z nadużyciem prawa (5 KC) jako linia podstawowa."
    },
    "kandydaci_linia": [ { "id": "S1-A", "sila_wstepna": 0.78, "uzasadnienie": "silne orzecznictwo + dowód częściowego wykonania" } ],
    "bramki": { "3": "PASS", "7": "PASS", "8": "PASS" }
  }
}
```

### Pola — typy, semantyka, walidacja

| Pole | Typ | Semantyka | Walidacja |
|---|---|---|---|
| `sentinel.lex_trace` | enum | sonda go/no-go (R1) | ∈ {GO, NO-GO}; NO-GO blokuje etap |
| `podstawy_prawne[].metryka_temporalna` | object | czy norma obowiązywała w dacie zdarzenia | `w_dacie_zdarzenia: bool` |
| `orzecznictwo[].cytat_pinpoint` | string | pinpoint do orzeczenia | obowiązkowy; bramka 3 (prowenancja) |
| `orzecznictwo[].prowenancja` | string | wynik wywołania bazy LEX | musi być PASS (bramka 3 BLOKUJĄCA) |
| `orzecznictwo[].ranking_sily` | object | siła orzeczenia (R7) | `waga` ∈ [0,1] |
| `subsumpcja[].warianty.X` | object | kotwica 5-elementowa | WSZYSTKIE 5 pól (norma/prog/fakt/dowod/skutek) |
| `subsumpcja[].warianty.X.dowod` | string | pinpoint do dokumentu | `id` z `danaco-index` + str./akapit |
| `zgodnosc_konst` | object\|null | TK/EKPC | `null` jeśli M3 nieaktywny |
| `kandydaci_linia[]` | array | kandydaci na linię wiodącą | przekazywani do strategii |
| `bramki` | object | 3·7·8 | bramka 3 FAIL = STOP (BLOKUJĄCA) |

---

## 4. BRAMKI FINALNE (bieg bazowy)

| Bramka | Treść | Charakter |
|---|---|---|
| **3** | prowenancja cytatu (każdy cytat = baza LEX) | **BLOKUJĄCA** (R3) |
| **7** | spójność grafu | Wysoka |
| **8** | wierność cytatu (pomiar 1:1) | Wysoka |

---

## 5. DELEGATURA DELTA — różnice

Zapis do `danaco-agent-vault-delta`. KROK 0: READ vault.ratio + zapalnik + **Sentinel M0
(obowiązkowy)** + twardy warunek akt. Zadania (zawsze): weryfikacja podstaw, orzecznictwa,
subsumpcji wobec nowego materiału. **Warunek szczególny — niekorzystne rozstrzygnięcie:**
cel zmienia się na **identyfikację uchybień prawnych sądu** (naruszenie prawa materialnego /
procesowego — art. 379 KPC nieważność / błąd w ustaleniach) — kotwica 5-elementowa PER ZARZUT
(NORMA=przepis o uchybieniu, PRÓG=przesłanki, FAKT=zachowanie sądu, DOWÓD=protokół/uzasadnienie
pinpoint, SKUTEK=uchylenie/zmiana/nieważność) + ranking uchybień. **Stagnacja:** kotwica dla
skargi na przewlekłość (ustawa 17.06.2004 art. 2 §1, art. 4). Schemat: [`av-delta.md`](av-delta.md).

---

## 6. POWIĄZANIE Z TBD-06

```jsonc
"subsumpcja[].warianty.*": { "required": ["norma","prog","fakt","dowod","skutek"] },  // kotwica 5-el.
"orzecznictwo[]": { "required": ["cytat_pinpoint","prowenancja"] },                    // bramka 3
"sentinel.lex_trace": { "enum": ["GO","NO-GO"] }
```

---

## 7. REGUŁY BRZEGOWE I LEARNING

1. **Kotwica = 5 elementów, zawsze.** Brak choćby DOWODU (pinpoint) = subsumpcja niekompletna.
2. **Cytat z bazy, nie z pamięci (R3).** Bramka 3 jest BLOKUJĄCA — FAIL zatrzymuje pipeline.
3. **Sentinel przed wszystkim (R1).** NO-GO = brak działania (ryzyko cytowania nieaktualnego prawa).
4. **Most = dwa człony (P5).** WSKAZUJE NORMĘ + POPIERA AUTORYTETEM — nie monolit.
5. **Metryka temporalna obowiązkowa.** Norma musi obowiązywać w dacie zdarzenia (intertemporalność).

> **Learning — subsumpcja jako sylogizm zakotwiczony:** klasyczny sylogizm (przesłanka większa
> = norma, mniejsza = fakt, wniosek = skutek) Danaco wzbogaca o PRÓG (przesłanki normy) i DOWÓD
> (pinpoint faktu). Bez PROGU nie wiadomo, czy fakt „pasuje" do hipotezy normy; bez DOWODU fakt
> jest gołosłowny. Kontrprzykład: „art. 471 KC → odpowiedzialność" bez wskazania, czym dowodzimy
> szkody i zwłoki → wniosek zawisa w próżni. Wzorzec: każdy z 5 elementów wypełniony i wskazany.

---

## 8. POWIĄZANIA

- Master vault: [`../_vault-master-schema.md`](../_vault-master-schema.md) (`vault.ratio`)
- Kontrakt: `../../contracts/danaco-contract-ratio.md` · Etap: `../../stages/ratio/`
- Akta (wejście): [`av-akta.md`](av-akta.md) · Strategia (odbiorca kandydatów): [`av-strategia.md`](av-strategia.md)
- Delta: [`av-delta.md`](av-delta.md) · TBD: `../../tbd/tbd-06-vault-json-schema.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
