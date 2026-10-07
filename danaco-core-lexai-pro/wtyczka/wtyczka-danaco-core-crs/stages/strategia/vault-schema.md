---
name: vault-schema
description: >-
  Specyfikacja schematu sekcji vault zapisywanej przez agenta etapu
  strategia do danaco-agent-vault: kontrargumentacja, armata, linia wiodąca
  i zapasowe, prognoza ilościowa oraz widełki ugodowe. Opisuje własność i
  prawa odczytu/zapisu, pełny przykładowy schemat JSON delegatury bazowej z
  typami i regułami walidacji pól, bramki finalne 7 i 9, zasadę izolacji
  linii wiodącej i armaty jako jedynego wejścia do etapu sad, różnice
  delegatury delta oraz powiązanie z formalnym JSON Schema z TBD-06.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Schemat `danaco-agent-vault` (strategia) — etap DANACO STRATEGIA

> Roboczy vault agenta etapu STRATEGIA. Bramki **7 · 9**. Po PASS orchestrator przesiewa i integruje do `vault.strategia` (master). Sekcje `linia_wiodaca` i `armata` są READ przez `danaco-agent-sad` (izolacja linii).
> Kanon per-agentowy (parser Hub): [`../../vault/agent-vault-schemas/av-strategia.md`](../../vault/agent-vault-schemas/av-strategia.md).

> ⚠ **TBD-06:** Formalne JSON Schema (parse-ready) wymagane przed produkcją parsera Danaco Hub. Opisowy schemat poniżej wystarcza do fazy projektowania.

---

## 1. Rola sekcji

Etap STRATEGIA przekształca **kandydatów na linię** (z ratio) w **decyzję strategiczną**: kontrargumentację (macierz 6-wymiarowa), armatę (ofensywne podważenie przez punkt nośny), linię wiodącą + zapasowe, prognozę ilościową (3 scenariusze + ryzyko ogona) i ocenę ugodową (BATNA, widełki).

### Metodyka prawnicza (skrót)

- **Macierz 6 wymiarów** — faktyczny / prawny / dowodowy / proceduralny / konstytucyjny / strategiczny.
- **Model siły linii (P8):** `S = 0.4·min(ogniwa) + 0.6·geom-EV` — najsłabsze ogniwo waży 0.4, geometryczna wartość oczekiwana całości waży 0.6.
- **Armata (R10):** najsilniejszy cios w **punkt nośny** linii przeciwnika; READ przez `danaco-agent-sad`.
- **Ryzyko ogona (R4):** `{max_strata, p_ruina, koszty_ogon}` — scenariusze katastroficzne (art. 98 KPC), nie tylko EV.
- **BATNA / ugoda:** próg, poniżej którego ugoda gorsza niż proces.

---

## 2. Własność i prawa

```
WRITE:   danaco-agent-strategia → danaco-agent-vault (strategia)
READ:    vault.ratio (kandydaci_linia, subsumpcja, orzecznictwo)
         vault.akta  (mapa_dowodowa, dekompozycja_narracji, hipotezy_niewiarygodnosci)
         vault.case  (koszty — READ, nie ponowne wywołanie kalkulatora)
IZOLACJA: linia_wiodaca + armata → READ przez danaco-agent-sad (NIE linie_zapasowe, NIE ewentualne)
PĘTLA:   strategia ⇄ sad (max ×3, zarządzana przez orchestratora)
INTEGRACJA: po PASS orchestrator przesiewa → vault.strategia (master); zapis do vault gł. WYŁĄCZNIE orchestrator
```

---

## 3. Schemat (delegatura BAZOWA)

```json
{
  "agent_vault_strategia": {
    "wywolanie": "bazowe",
    "kontrargumentacja": {
      "macierz_6w": {
        "faktyczny":     { "atak_przeciwnika": "zwłoka zawiniona", "riposta": "siła wyższa — DOC-006 k.42", "ryzyko_pct": 35 },
        "prawny":        { "atak_przeciwnika": "kara umowna należna w całości", "riposta": "miarkowanie art. 484 §2 KC", "ryzyko_pct": 15 },
        "dowodowy":      { "atak_przeciwnika": "brak protokołu = niewykonanie", "riposta": "protokół częściowy DOC-004 k.31", "ryzyko_pct": 30 },
        "proceduralny":  { "atak_przeciwnika": "prekluzja dowodowa", "riposta": "art. 205¹² KPC — wniosek w terminie", "ryzyko_pct": 10 },
        "konstytucyjny": { "atak_przeciwnika": "N/D", "riposta": "N/D — brak wzorca kontrolnego", "ryzyko_pct": 0 },
        "strategiczny":  { "atak_przeciwnika": "presja czasowa na klienta", "riposta": "gotowość ugodowa kontrolowana", "ryzyko_pct": 20 }
      },
      "mapowanie": "każda riposta → kotwica w vault.ratio (S1-A …) + węzeł grafu",
      "ranking_zagrozen": [ { "wymiar": "faktyczny", "waga": "wysoka", "ryzyko_pct": 35 } ]
    },
    "armata": {
      "sciezka": 1,
      "punkt_nosny_przeciwnika": "twierdzenie o pełnym niewykonaniu zobowiązania",
      "cios_glowny": {
        "norma": "art. 484 §2 KC + brzmienie + metryka temporalna",
        "orzecznictwo": "SN III CSK ... — pinpoint 1:1, ratio decidendi",
        "fakty": "DOC-004 k.31 — wykonanie w 90% (pinpoint z W2 akta)",
        "skutek": "upada podstawa pełnej kary umownej",
        "S": 0.81
      },
      "cios_rezerwowy": [ { "ognisko": "nadużycie prawa art. 5 KC", "S": 0.61, "_uwaga": "inne ogniwo, nie duplikat" } ],
      "S_glowna": 0.81, "S_rezerwowy": 0.61,
      "_komentarz": "READ przez danaco-agent-sad (WEJŚCIE A do PETL)"
    },
    "linia_wiodaca": [
      { "id": "L1", "teza": "miarkowanie kary (art. 484 §2 KC) + częściowe wykonanie",
        "id_kotwicy": "S1-A",
        "ogniwa": [ {"o":"norma art. 484 §2 KC","sila":0.9}, {"o":"dowód 90% wykonania","sila":0.7}, {"o":"orzecznictwo SN","sila":0.85} ],
        "model_sily": { "min_ogniwa": 0.7, "geom_EV": 0.816, "S": 0.770 },
        "ogniwo_najslabsze": "dowód 90% wykonania (0.7)",
        "uzasadnienie": "najsłabsze ogniwo akceptowalne; geom-EV korzystne; bije linię efektowną z dziurą" }
    ],
    "linie_zapasowe": [
      { "id": "L2", "id_kotwicy": "S2-B", "teza": "nadużycie prawa (art. 5 KC)", "S": 0.61,
        "uzasadnienie": "rezerwa na 3×FAIL", "_uwaga": "NIE przekazywane do danaco-agent-sad (izolacja)" }
    ],
    "ewentualne": [ { "id_kotwicy": "S3-C", "opis": "petitum ewentualne — odsetki", "_uwaga": "NIE do sad" } ],
    "prognoza": {
      "scenariusze": [
        { "wariant": "optymistyczny", "opis": "oddalenie powództwa / pełna wygrana", "p": 0.20, "wynik_pln": 0 },
        { "wariant": "bazowy", "opis": "miarkowanie — częściowa wygrana", "p": 0.55, "wynik_pln": -24000 },
        { "wariant": "pesymistyczny", "opis": "uwzględnienie żądania — przegrana", "p": 0.25, "wynik_pln": -125400 }
      ],
      "EV": -32910,
      "ryzyko_ogona": { "max_strata": -125400, "p_ruina": 0.25, "koszty_ogon": -11400 },
      "prog_ugodowy": 40000
    },
    "ugoda": {
      "widelki": { "kotwica": 50000, "rownowaga": 40000, "prog_odejscia": 30000 },
      "batna": "proces: EV -32910 zł, p_ruina 25%, czas ~18 mies.",
      "ocena_oferty": "oferta 35000 zł → NEGOCJUJ (między progiem a równowagą) → kontrpropozycja 40000 zł"
    },
    "meta": { "timestamp": "ISO-8601", "agent": "danaco-agent-strategia", "wywolanie": "bazowe", "hash": "sha256:…" },
    "bramki": { "7": "PASS", "9": "PASS" }
  }
}
```

### Pola — typy, semantyka, walidacja

| Pole | Typ | Semantyka | Walidacja |
|---|---|---|---|
| `kontrargumentacja.macierz_6w` | object | 6 wymiarów ripost | **wszystkie 6** obecne; N/D jawne z uzasadnieniem (nie milcząco) |
| `armata.sciezka` | enum 1\|2 | klasyczna (punkt nośny) vs. hipoteza obalająca wiarygodność (P1) | ∈ {1,2}; wybór wg wyższego S |
| `armata.punkt_nosny_przeciwnika` | string | ogniwo nośne linii przeciwnika | niepuste; READ przez sad |
| `armata.cios_glowny.S` / `S_glowna` | number | siła ciosu (P8) | ∈ [0,1] |
| `armata.cios_rezerwowy[]` | array (1–2) | R10 — inne ognisko, nie duplikat głównego | każdy w INNE ogniwo |
| `linia_wiodaca[]` | array (1–2) | linie główne z modelem siły | 1–2 elementy; każdy z `ogniwa[]` i `model_sily` |
| `linia_wiodaca[].model_sily.S` | number | siła linii (P8) | `S = 0.4·min_ogniwa + 0.6·geom_EV` |
| `linie_zapasowe[]` | array | alternatywy na 3×FAIL | **NIE** przekazywane do sad (izolacja) |
| `ewentualne[]` | array | petitum/argumentacja ewentualna | **NIE** do sad (izolacja WEJŚCIA A) |
| `prognoza.scenariusze` | array (3) | optymistyczny/bazowy/pesymistyczny | **Σp = 1.0**; każdy `{p, wynik_pln}` |
| `prognoza.ryzyko_ogona` | object | R4 — obowiązkowy | `{max_strata, p_ruina, koszty_ogon}` |
| `prognoza.prog_ugodowy` | number | próg skorygowany o ogon | spójny z EV i max_strata |
| `ugoda.widelki` | object | 3 punkty | `{kotwica ≥ rownowaga ≥ prog_odejscia}` |
| `ugoda.ocena_oferty` | string\|null | PRZYJMIJ/NEGOCJUJ/ODRZUĆ + uzasadnienie | null jeśli operator nie podał oferty |
| `bramki` | object | 7·9 | 9 = synteza zbiorcza |

---

## 4. Bramki finalne (bieg bazowy)

| Bramka | Treść | Charakter | Gdy FAIL |
|---|---|---|---|
| **7** | spójność grafu kontrargumentów i siła linii wiodącej | Wysoka | retry ×3 → takeover (STAN 2) |
| **9** | synteza strategiczna — werdykt zbiorczy | — (synteza) | korekta syntezy |

Bramki **3** (prowenancja) i **8** (wierność) armaty wykonuje **orchestrator** w R10 ARMATA-SALWA przed PETL — patrz [`modules/danaco-mod-armata.md`](modules/danaco-mod-armata.md).

---

## 5. Izolacja linii (interfejs do sad)

`danaco-agent-sad` otrzymuje **WYŁĄCZNIE** `linia_wiodaca` (główna, nie ewentualna) + `armata`. **WYKLUCZONE:** `petitum ewentualne`, `argumentacja warunkowa`, `linie_zapasowe`. Cel: cios próbnego sądu trafia w **OŚ** pisma, nie w peryferia. Po FAIL w sad orchestrator ujawnia tezę → strategia wzmacnia linię → ponowna konfrontacja (max ×3).

---

## 6. Delegatura delta — różnice

Zapis do `danaco-agent-vault-delta`. Zadania (zawsze): weryfikacja macierzy, linii wiodącej, ponowne przeliczenie prognozy (+ R4). **Klasa C (niekorzystny wyrok):** NOWA linia per zaskarżenie (DODATKOWY) — kontrargumentacja = jak sąd II inst. broni wyroku, armata = najsilniejszy zarzut zaskarżenia, prognoza per środek. **Klasa D (wątek równoległy):** UTRZYMAJ główny + UZUPEŁNIJ/DODATKOWY ocena wątku. **Klasa E (stagnacja):** strategia per skarga na przewlekłość (ustawa 17.06.2004). Tryby wyniku: **UTRZYMAJ / KORYGUJ / UZUPEŁNIJ / DODATKOWY / WYCOFANIE (R5)**. Schemat delta: [`../../vault/agent-vault-schemas/av-delta.md`](../../vault/agent-vault-schemas/av-delta.md).

---

## 7. Powiązanie z TBD-06 (fragmenty JSON Schema)

```jsonc
"armata.sciezka":              { "enum": [1, 2] },
"linia_wiodaca":               { "minItems": 1, "maxItems": 2 },
"linia_wiodaca[].model_sily":  { "required": ["min_ogniwa","geom_EV","S"] },   // P8
"prognoza.scenariusze":        { "minItems": 3, "maxItems": 3 },               // Σp = 1.0
"prognoza.ryzyko_ogona":       { "required": ["max_strata","p_ruina","koszty_ogon"] }, // R4
"ugoda.widelki":               { "required": ["kotwica","rownowaga","prog_odejscia"] }
```

---

## 8. Reguły brzegowe i learning

1. **S liczona, nie zgadywana (P8).** `S = 0.4·min(ogniwa) + 0.6·geom-EV`. Najsłabsze ogniwo waży 40% — dyscyplina „łańcuch tak mocny jak najsłabsze ogniwo".
2. **Izolacja linii bezwzględna.** `linie_zapasowe` i `ewentualne` NIGDY nie trafiają do sad.
3. **3 scenariusze, Σp = 1.0.** Prognoza bez sumy 1.0 = błąd; ryzyko ogona obowiązkowe (R4).
4. **Armata celuje w punkt nośny, nie w najsłabsze.** Punkt nośny = ogniwo, którego upadek wali całość — niekoniecznie najsłabsze.
5. **Macierz 6w — N/D jawne.** Wymiar bez zastosowania oznacza się `N/D` z uzasadnieniem, nigdy milcząco.

> **Learning — strategia to zarządzanie ryzykiem, nie optymizm:** EV bez ryzyka ogona zwodzi (scenariusz katastroficzny przy art. 98 KPC może zrujnować klienta mimo dodatniego EV). Kontrprzykład: linia o S=0.8 z 25% szansy na ruinę — wysokie S nie zwalnia z analizy ogona. Wzorzec: prognoza pokazuje EV *i* max_stratę *i* p_ruina; ugoda oceniana przez BATNA, nie „na czucie".

---

## 9. Powiązania

- Master vault: [`../../vault/agent-vault-schemas/av-strategia.md`](../../vault/agent-vault-schemas/av-strategia.md) · [`../../vault/_vault-master-schema.md`](../../vault/_vault-master-schema.md) (`vault.strategia`)
- Kontrakt: [`../../contracts/danaco-contract-strategia.md`](../../contracts/danaco-contract-strategia.md) · Etap: [`SKILL.md`](SKILL.md) · Agent: [`agent.md`](agent.md)
- Ratio (wejście): [`../ratio/`](../ratio/) · Sad (odbiorca izolowanej linii): [`../sad/`](../sad/)
- Model siły: [`learning/model-sily-linii.md`](learning/model-sily-linii.md) · Delta: [`../../vault/agent-vault-schemas/av-delta.md`](../../vault/agent-vault-schemas/av-delta.md)
- TBD: [`../../tbd/`](../../tbd/) (TBD-06 — formalne JSON Schema)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
