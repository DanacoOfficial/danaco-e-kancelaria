---
name: av-redakcja
description: >-
  Roboczy schemat JSON vaulta agenta etapu finalnego redakcja (av-redakcja), z bramkami 1, 2, 4, 5, 6, 8 na poziomie modułu oraz pełnym audytem DanacoGate 0-9 po module M5, integrowany do vault.redakcja. Definiuje pola: brief jedenastoelementowy z checkpointem zatwierdzenia operatora, warstwę językową z mostem argumentacyjnym, warunkowe zarzuty i zabezpieczenie, dwa strumienie artefaktów (Draft Danaco i pismo operatora), listę PDF, doręczenia oraz audyt finalny 0-9.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Schemat danaco-agent-vault (redakcja) — etap DANACO REDAKCJA

> Roboczy vault agenta etapu REDAKCJA — etap finalny pipeline'u. Bramki 1·2·4·5·6·8 (per moduł)
> + pełny audyt DanacoGate 0–9 po M5. Po DOPUSZCZONE: KANAŁ 1 (PDF) + KANAŁ 2 (vault/index/log).
> Integracja do [`vault.redakcja`](../_vault-master-schema.md).

---

## 1. ROLA SEKCJI

Etap REDAKCJA przekształca strategię w **pismo procesowe** (artefakt PDF na papierze
brandowym). To jedyny etap, w którym wolno wywołać `danaco-tool-studio-analiza` (M5).
Sekwencja: brief (11 elementów, checkpoint operatora) → warstwa językowa (most argumentacyjny,
mikroredakcja) → [zarzuty / zabezpieczenie — warunkowe] → generowanie pisma A–G / A–D →
doręczenia. Po M5 — **pełny audyt 0–9** jako brama eksportu.

### Metodyka prawnicza

- **Most argumentacyjny (P5):** WSKAZUJE NORMĘ (przepis + brzmienie + zakres) + POPIERA
  AUTORYTETEM (orzeczenie/komentarz) — dwa człony, nie monolit.
- **R-PINPOINT-ADWERSARYJNY (R3):** każdy cytat autorytetu i twierdzenie sądu/przeciwnika w
  formacie `[podmiot] orzekł/wskazał: "[verbatim]" — sygn./str./akapit`. Brak pinpointu =
  zarzut bezbronny.
- **Architektura pisma:** A–G (pełne: sąd / strony / rodzaj+sygn / petitum / uzasadnienie
  /dowody / podpis+załączniki) lub A–D (krótkie).
- **Zarzuty zaskarżeniowe (warunkowe, M3):** format 3-elementowy + cytat z zaskarżonego
  orzeczenia; hierarchia per reżim (KPC: 379→materialne→procesowe→fakty; KPK: 439→438 pkt 1-4;
  PPSA: 174 pkt 1→2).
- **Doręczenia:** e-Doręczenia (ustawa 18.11.2020) / Portal Informacyjny / EPU / tradycyjne.

---

## 2. WŁASNOŚĆ I PRAWA

```
WRITE:  danaco-agent-redakcja → danaco-agent-vault (redakcja)
READ:   vault.strategia (linia_wiodaca, armata), vault.ratio (subsumpcja, orzecznictwo, cytaty),
        vault.akta (mapa dowodowa), vault.case (strony, sygnatura, reżim, koszty)
WARUNEK WEJŚCIA: PASS sad (lub 3×FAIL z przepuszczeniem) + brief 11-el. zatwierdzony przez operatora
STUDIO: danaco-tool-studio-analiza WYŁĄCZNIE w M5
```

---

## 3. SCHEMAT (delegatura bazowa)

```json
{
  "agent_vault_redakcja": {
    "wywolanie": "bazowe",
    "brief": {
      "elementy_11": {
        "1_cel": "obniżenie zasądzonej kary umownej", "2_typ_pisma": "odpowiedź na pozew",
        "3_rezim": "KPC", "4_sad": "SO Warszawa", "5_strony": "…", "6_petitum": "oddalenie ponad 24 000 zł",
        "7_linia": "L1 — miarkowanie 484 §2", "8_dowody": ["DOC-004","opinia biegłego"],
        "9_termin": "2026-04-30 (art. 205¹ KPC)", "10_zalaczniki": ["pełnomocnictwo","odpis"], "11_uwagi": "—"
      },
      "checkpoint_operatora": { "zatwierdzony": true, "data": "2026-04-20", "operator": "…" }
    },
    "jezyk": {
      "most_argumentacyjny": [
        { "wskazuje_norme": { "przepis": "art. 484 §2 KC", "brzmienie": "…", "zakres": "miarkowanie kary" },
          "popiera_autorytetem": { "podmiot": "Sąd Najwyższy", "verbatim": "miarkowanie dopuszczalne, gdy…",
                                   "pinpoint": "III CSK 87/18, uzasadnienie str.6 ak.3" } }
      ],
      "mikroredakcja_poziom": "elitarny"
    },
    "zarzuty": null,
    "zabezpieczenie": null,
    "draft": {
      "typ_artefaktu": "TYPE 5",
      "nazwa": "Draft pisma",
      "branding": "danaco_core_crs",
      "szablon": "draft_pisma.md (A-G)",
      "strumien": "A",
      "watermark": "DRAFT — do zatwierdzenia",
      "struktura": "A-G",
      "akcept_operatora": { "zatwierdzony": false, "data": null },
      "uwaga": "working draft pisma Danaco — NIE pełne pismo operatora"
    },
    "pismo": {
      "typ_artefaktu": "TYPE 6",
      "branding": "operator",
      "szablon": "szablon_pism_obszerne.docx",
      "strumien": "B",
      "zrodlo": "rozwiniecie zatwierdzonego draftu (nie 1:1)",
      "warunek_generacji": "akcept Draftu pisma (TYPE 5) + finał Gate DOPUSZCZONE",
      "typ": "A-G", "sekcje": { "A":"SO Warszawa","B":"…","C":"odpowiedź na pozew sygn. …",
        "D":"petitum: oddalenie ponad 24 000 zł","E":"uzasadnienie (most arg.)","F":"dowody","G":"podpis+załączniki" },
      "studio_analiza_ref": "M5 — danaco-tool-studio-analiza"
    },
    "artefakty_pdf": [ { "typ": "odpowiedź na pozew", "branding": "operator", "plik": "odp_na_pozew_v1.pdf", "hash": "sha256:…", "timestamp": "2026-04-28T12:00:00+02:00" } ],
    "doreczone": [ { "kanal": "Portal Informacyjny", "adresat": "SO Warszawa", "termin_potwierdzenia": "2026-04-29", "podstawa": "art. 131¹ KPC" } ],
    "audyt_final": { "0":"PASS","1":"PASS","2":"PASS","3":"PASS","4":"PASS","5":"POMINIĘTA — nie środek zaskarżenia","6":"PASS","7":"PASS","8":"PASS","9":"DOPUSZCZONE" }
  }
}
```

### Pola — typy, semantyka, walidacja

| Pole | Typ | Semantyka | Walidacja |
|---|---|---|---|
| `brief.elementy_11` | object | 11 elementów briefu | wszystkie 11 obecne |
| `brief.checkpoint_operatora.zatwierdzony` | bool | zgoda operatora = warunek wejścia | `true` wymagane przed M5 |
| `jezyk.most_argumentacyjny[]` | array | dwa człony (P5) | każdy z `wskazuje_norme` + `popiera_autorytetem` |
| `jezyk.most_argumentacyjny[].popiera_autorytetem.pinpoint` | string | R3 | format `[podmiot]: "[verbatim]" — sygn./str./akapit` |
| `zarzuty` | object\|null | warunkowy M3 | `null` jeśli nie środek zaskarżenia (bramka 5 POMINIĘTA) |
| `zabezpieczenie` | object\|null | warunkowy M4 | `null` jeśli brak przesłanek |
| `draft.branding` | const | TYPE 5 — STRUMIEŃ A (Danaco), warstwa wizualna | `"danaco_core_crs"` (twardo, wspólny z TYPE 1–4; NIE operator) |
| `draft.szablon` | const | spec TREŚCI artefaktu (.md), NIE wizualny | `"draft_pisma.md (A-G)"` |
| `draft.watermark` | string | znak roboczy | obecny, NIE trafia na pismo procesowe (TYPE 6) |
| `pismo.branding` | const | TYPE 6 — STRUMIEŃ B (operator) | `"operator"` (twardo; NIE Danaco) |
| `pismo.zrodlo` | string | relacja TYPE 5→6 | `"rozwiniecie zatwierdzonego draftu (nie 1:1)"` |
| `pismo.szablon` | enum | wizualny plik DOCX operatora per typ | A-G → `szablon_pism_obszerne.docx`; A-D → `szablon_pism_krotkie.docx` |
| `pismo.typ` | enum | architektura | ∈ {A-G, A-D} |
| `artefakty_pdf[].branding` | enum | branding artefaktu PDF | `"danaco_core_crs"` (TYPE 1–5) \| `"operator"` (TYPE 6) |
| `artefakty_pdf[]` | array | PDF na papierze brandowym | każdy z `hash` + `timestamp` |
| `doreczone[]` | array | kanał + adresat + termin | każdy z `podstawa` (bramka 1) |
| `audyt_final` | object | DanacoGate 0–9 | 9 ∈ {DOPUSZCZONE, DO POPRAWY, ZABLOKOWANE} |

---

## 4. AUDYT FINALNY (po M5, przed eksportem) — DanacoGate 0–9

| # | Treść | Charakter |
|---|---|---|
| 0 | reżim i dopuszczalność pisma | KRYTYCZNA |
| 1 | wszystkie terminy (+ termin doręczenia) | KRYTYCZNA |
| 2 | pokrycie dowodowe (każda teza → dowód → pinpoint) | KRYTYCZNA |
| 3 | prowenancja (każdy cytat = baza) | BLOKUJĄCA |
| 4 | formalia i zgodność z briefem | — |
| 5 | zarzuty zaskarżeniowe | **POMINIĘTA jeśli nie środek zaskarżenia** |
| 6 | warstwa językowa + most argumentacyjny | — |
| 7 | spójność grafu sprawy | Wysoka |
| 8 | wierność cytatu (pomiar końcowy) | Wysoka |
| 9 | synteza: DOPUSZCZONE / DO POPRAWY / ZABLOKOWANE | — |

```
   9 = DOPUSZCZONE → KANAŁ 1 (PDF) + KANAŁ 2 (vault/index/log)
   9 = DO POPRAWY  → orchestrator wskazuje etap do zawrócenia + konkretne korekty
   9 = ZABLOKOWANE → STOP, error_log, brak eksportu PDF (STAN 3)
```

---

## 5. DELEGATURA DELTA — różnice

Zapis do `danaco-agent-vault-delta`. KROK 0: READ vault.redakcja + wszystkie wyniki delta z
av-delta + identyfikacja wymaganego pisma. Mapowanie zapalnik → pismo: NOWY DOKUMENT →
odpowiedź/stanowisko; WYROK NIEKORZYSTNY → apelacja/kasacja/skarga WSA; POSTANOWIENIE →
zażalenie; STAGNACJA → skarga na przewlekłość/ponaglenie; WĄTEK RÓWNOLEGŁY → pismo per wątek.
Pełny pipeline redakcji per typ + brief DELTA (uproszczony, zatwierdzenie operatora).
**IF pismo niewymagane → UTRZYMAJ** (brak PDF, wpis w log: „delta analityczna — pismo
niewymagane"). Schemat: [`av-delta.md`](av-delta.md).

---

## 6. POWIĄZANIE Z TBD-06

```jsonc
"brief.checkpoint_operatora.zatwierdzony": { "const": true },   // warunek wejścia M5
"most_argumentacyjny[]": { "required": ["wskazuje_norme","popiera_autorytetem"] },  // P5
"draft.branding": { "const": "danaco_core_crs" },               // TYPE 5 — STRUMIEŃ A (wizualny, Danaco)
"draft.szablon": { "const": "draft_pisma.md (A-G)" },           // spec TREŚCI (.md), NIE wizualny
"pismo.branding": { "const": "operator" },                       // TYPE 6 — STRUMIEŃ B (operator)
"pismo.zrodlo": { "const": "rozwiniecie zatwierdzonego draftu (nie 1:1)" },  // TYPE 5→6
"pismo.szablon": { "enum": ["szablon_pism_obszerne.docx","szablon_pism_krotkie.docx"] },  // wizualny DOCX per typ
"pismo.typ": { "enum": ["A-G","A-D"] },
"audyt_final.9": { "enum": ["DOPUSZCZONE","DO POPRAWY","ZABLOKOWANE"] }
```

---

## 7. REGUŁY BRZEGOWE I LEARNING

1. **Brief zatwierdzony = warunek wejścia.** Bez `checkpoint_operatora.zatwierdzony=true`
   M5 nie startuje (operator akceptuje cel pisma przed produkcją).
2. **Studio tylko w M5.** `danaco-tool-studio-analiza` NIE wolno wywołać poza M5 — naruszenie
   = błąd segregacji narzędzi.
3. **Most = dwa człony (P5).** Każde zdanie nośne: WSKAZUJE NORMĘ + POPIERA AUTORYTETEM.
4. **Bramka 5 POMINIĘTA jawnie.** Gdy nie środek zaskarżenia — adnotacja, NIE udawany PASS.
5. **Każdy cytat z pinpointem (R3).** Cytat autorytetu i twierdzenie sądu w formacie
   adwersaryjnym; brak pinpointu = bramka 8/3 FAIL.
6. **DOPUSZCZONE uruchamia OBA kanały.** PDF (operator) || vault+index+log (Hub) — równolegle.
7. **Dwa strumienie brandingu (twardo).** „Draft pisma" (`draft.branding="danaco_core_crs"`, TYPE 5,
   STRUMIEŃ A — working draft pisma na wspólnym brandingu wizualnym Danaco z watermarkiem; spec treści
   `draft.szablon="draft_pisma.md (A-G)"`) ≠ pismo procesowe (`pismo.branding="operator"`, TYPE 6,
   STRUMIEŃ B — wizualny DOCX operatora, pismo sądowe). Pismo TYPE 6 jest pisane/rozwinięte z
   zatwierdzonego draftu (`pismo.zrodlo`), NIE 1:1; wizualny DOCX dobierany per typ: A-G →
   `szablon_pism_obszerne.docx`, A-D → `szablon_pism_krotkie.docx`. Draft NIGDY nie dostaje tożsamości
   operatora; pismo procesowe NIGDY nie dostaje brandingu Danaco. **Dwa znaczenia „szablonu":** spec
   TREŚCI .md (artefakty Danaco 1–5, w tym `draft_pisma.md`) vs wizualny DOCX (pismo operatora 6).
   Pomylenie = błąd architektury (rozstrzygnięcie właściciela 29.06.2026).

> **Learning — pismo to synteza, nie kompilacja:** redakcja nie „skleja" wyników etapów —
> przekuwa je w spójną narrację z mostem argumentacyjnym. Kontrprzykład: uzasadnienie wylicza
> normy bez powiązania ich z autorytetem i faktem → ściana cytatów bez siły perswazyjnej.
> Wzorzec: każdy akapit nośny WSKAZUJE NORMĘ (co stanowi prawo), POPIERA AUTORYTETEM (kto i
> gdzie tak orzekł — pinpoint), i wiąże to z faktem z mapy dowodowej. Audyt 0–9 jest ostatnią
> linią obrony — pismo wychodzi dopiero, gdy każda bramka PASS lub jawnie POMINIĘTA.

---

## 8. POWIĄZANIA

- Master vault: [`../_vault-master-schema.md`](../_vault-master-schema.md) (`vault.redakcja`)
- Kontrakt: `../../contracts/danaco-contract-redakcja.md` · Etap: `../../stages/redakcja/`
- Audyt: `../../stages/redakcja/audit-final.md` · Most: `../../stages/redakcja/learning/most-argumentacyjny.md`
- Strategia (wejście): [`av-strategia.md`](av-strategia.md) · Ratio (cytaty): [`av-ratio.md`](av-ratio.md)
- Kanały: `../../orchestrator/kanaly-wyjscia.md` · Delta: [`av-delta.md`](av-delta.md)
- TBD: `../../tbd/tbd-06-vault-json-schema.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
