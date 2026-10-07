---
name: av-strategia
description: >-
  Roboczy schemat JSON vaulta agenta etapu strategia (av-strategia), z bramkami 7 i 9, integrowany po PASS do vault.strategia; sekcje linia_wiodaca i armata są odczytywane przez agenta sądu z zachowaniem izolacji linii. Definiuje pola: macierz kontrargumentacji w sześciu wymiarach, armatę z punktem nośnym i siłą kalkulowaną, linię wiodącą z ogniwami i modelem siły S wg wzoru P8, linie zapasowe, prognozę z trzema scenariuszami i ryzykiem ogona R4 oraz ugodę z widełkami i BATNA.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Schemat danaco-agent-vault (strategia) — etap DANACO STRATEGIA

> Roboczy vault agenta etapu STRATEGIA. Bramki 7·9. Po PASS orchestrator przesiewa i integruje
> do [`vault.strategia`](../_vault-master-schema.md). Sekcje `linia_wiodaca` i `armata` są
> READ przez `danaco-agent-sad` (izolacja linii).

---

## 1. ROLA SEKCJI

Etap STRATEGIA przekształca kandydatów na linie (z ratio) w **decyzję strategiczną**:
kontrargumentację (macierz 6-wymiarowa), armatę (ofensywne podważenie linii przeciwnika
przez punkt nośny), linię wiodącą + zapasowe, prognozę ilościową (3 scenariusze + ryzyko
ogona) i ocenę ugodową (BATNA, widełki).

### Metodyka prawnicza

- **Macierz 6 wymiarów kontrargumentacji** — faktyczny / prawny / dowodowy / procesowy /
  konstytucyjny / strategiczny: przewidywanie ripost przeciwnika na każdym froncie.
- **Model siły linii (P8):** `S = 0.4·min(ogniwa) + 0.6·EV` (geom-EV) — siła = najsłabsze
  ogniwo (łańcuch jest tak mocny jak najsłabsze) zważone z wartością oczekiwaną.
- **Armata (R10 ARMATA-SALWA):** najsilniejszy cios w **punkt nośny** linii przeciwnika
  (ogniwo, którego upadek wali całość). `armata` jest READ przez agent_sad.
- **Ryzyko ogona (R4 RYZYKO-OGONA):** {max_strata, p_ruina, koszty_ogon} — nie tylko EV, ale
  scenariusze katastroficzne (art. 98 KPC — koszty przy przegranej).
- **BATNA / ugoda:** Best Alternative To Negotiated Agreement — próg, poniżej którego ugoda
  gorsza niż proces.

---

## 2. WŁASNOŚĆ I PRAWA

```
WRITE:  danaco-agent-strategia → danaco-agent-vault (strategia)
READ:   vault.ratio (kandydaci_linia, subsumpcja, orzecznictwo), vault.akta (mapa, hipotezy), vault.case (koszty)
IZOLACJA: linia_wiodaca + armata → READ przez danaco-agent-sad (NIE linie_zapasowe)
PĘTLA:  strategia ⇄ sad (max ×3, zarządzana przez orchestratora)
```

---

## 3. SCHEMAT (delegatura bazowa)

```json
{
  "agent_vault_strategia": {
    "wywolanie": "bazowe",
    "kontrargumentacja": {
      "macierz_6w": {
        "faktyczny":     { "atak_przeciwnika": "zwłoka zawiniona", "riposta": "siła wyższa — DOC-006", "ryzyko": "średnie" },
        "prawny":        { "atak_przeciwnika": "kara umowna należna w całości", "riposta": "miarkowanie 484 §2 KC", "ryzyko": "niskie" },
        "dowodowy":      { "atak_przeciwnika": "brak protokołu = niewykonanie", "riposta": "protokół częściowy DOC-004", "ryzyko": "średnie" },
        "procesowy":     { "atak_przeciwnika": "prekluzja dowodowa", "riposta": "art. 205¹² KPC — w terminie", "ryzyko": "niskie" },
        "konstytucyjny": { "atak_przeciwnika": "—", "riposta": "—", "ryzyko": "brak" },
        "strategiczny":  { "atak_przeciwnika": "presja czasowa", "riposta": "gotowość ugodowa", "ryzyko": "niskie" }
      },
      "mapowanie": "każda riposta → kotwica w vault.ratio (S1-A …)"
    },
    "armata": {
      "punkt_nosny_przeciwnika": "twierdzenie o pełnym niewykonaniu zobowiązania",
      "cios": "wykazanie wykonania w 90% (DOC-004) → upada podstawa pełnej kary",
      "sila_kalkulowana": 0.81, "_komentarz": "READ przez agent_sad"
    },
    "linia_wiodaca": [
      { "id": "L1", "teza": "miarkowanie kary (484 §2) + częściowe wykonanie",
        "ogniwa": [ {"o":"norma 484 §2 KC","sila":0.9}, {"o":"dowód 90% wykonania","sila":0.7}, {"o":"orzecznictwo SN","sila":0.85} ],
        "model_sily": { "min_ogniwa": 0.7, "EV": 0.74, "S": 0.4*0.7 + 0.6*0.74 },
        "uzasadnienie": "najsłabsze ogniwo (dowód 0.7) akceptowalne; EV korzystne" }
    ],
    "linie_zapasowe": [ { "id": "L2", "teza": "nadużycie prawa (art. 5 KC)", "S": 0.61, "_uwaga": "NIE przekazywane do agent_sad" } ],
    "prognoza": {
      "scenariusze": [
        { "nazwa": "wygrana częściowa (miarkowanie)", "p": 0.55, "wynik_pln": -24000 },
        { "nazwa": "wygrana pełna (oddalenie)", "p": 0.20, "wynik_pln": 0 },
        { "nazwa": "przegrana", "p": 0.25, "wynik_pln": -125400 }
      ],
      "EV": -32910, "prog_ugodowy": 40000,
      "ryzyko_ogona": { "max_strata": -125400, "p_ruina": 0.25, "koszty_ogon": -11400 }
    },
    "ugoda": { "widelki": { "min": 30000, "max": 50000 }, "BATNA": "proces: EV -32910 zł", "ocena_oferty": "oferta 35000 zł → PRZYJMIJ (powyżej EV)" },
    "bramki": { "7": "PASS", "9": "PASS" }
  }
}
```

### Pola — typy, semantyka, walidacja

| Pole | Typ | Semantyka | Walidacja |
|---|---|---|---|
| `kontrargumentacja.macierz_6w` | object | 6 wymiarów ripost | wszystkie 6 wymiarów obecne |
| `armata.punkt_nosny_przeciwnika` | string | ogniwo nośne linii przeciwnika | niepuste; READ przez sad |
| `armata.sila_kalkulowana` | number | siła ciosu | ∈ [0,1] |
| `linia_wiodaca[]` | array (1–2) | linie główne z modelem siły | 1–2 elementy; każdy z `ogniwa[]` i `model_sily` |
| `linia_wiodaca[].model_sily.S` | number | siła linii (P8) | `S = 0.4·min(ogniwa) + 0.6·EV` |
| `linie_zapasowe[]` | array | alternatywy na 3×FAIL | **NIE** przekazywane do agent_sad (izolacja) |
| `prognoza.scenariusze` | array (3) | 3 scenariusze | Σp = 1.0; każdy `{p, wynik_pln}` |
| `prognoza.ryzyko_ogona` | object | R4 | `{max_strata, p_ruina, koszty_ogon}` |
| `ugoda` | object | widełki + BATNA + ocena | `prog_ugodowy` spójny z EV |
| `bramki` | object | 7·9 | 9 = synteza zbiorcza |

---

## 4. BRAMKI FINALNE (bieg bazowy)

| Bramka | Treść | Charakter |
|---|---|---|
| **7** | spójność i siła linii wiodącej | Wysoka |
| **9** | synteza strategiczna — werdykt zbiorczy | — (synteza) |

---

## 5. IZOLACJA LINII (interfejs do sad)

Agent_sad otrzymuje **WYŁĄCZNIE** `linia_wiodaca` (główna, nie ewentualna) + `armata`.
WYKLUCZONE: petitum ewentualne, argumentacja warunkowa, `linie_zapasowe`. Cel izolacji: cios
sądu próbnego ma trafiać w **OŚ** pisma, nie w peryferia. Po FAIL w sad orchestrator ujawnia
tezę → strategia wzmacnia linię → ponowna konfrontacja (max ×3).

---

## 6. DELEGATURA DELTA — różnice

Zapis do `danaco-agent-vault-delta`. Zadania (zawsze): weryfikacja macierzy, linii wiodącej,
recalculate prognozy. **Niekorzystne rozstrzygnięcie:** NOWA linia per zaskarżenie (additive)
— kontrargumentacja = jak sąd II inst. obroni wyrok, armata = najsilniejszy zarzut zaskarżenia,
prognoza per zaskarżenie. **Wątek równoległy:** UTRZYMAJ główny + UZUPEŁNIJ/DODATKOWY ocena
wątku. **Stagnacja:** strategia per skarga na przewlekłość (szansa + odszkodowanie art. 12
ustawy 17.06.2004). Schemat: [`av-delta.md`](av-delta.md).

---

## 7. POWIĄZANIE Z TBD-06

```jsonc
"linia_wiodaca[].model_sily": { "required": ["min_ogniwa","EV","S"] },   // P8
"prognoza.scenariusze": { "minItems": 3, "maxItems": 3 },                // Σp=1.0
"prognoza.ryzyko_ogona": { "required": ["max_strata","p_ruina","koszty_ogon"] }  // R4
```

---

## 8. REGUŁY BRZEGOWE I LEARNING

1. **S liczona, nie zgadywana (P8).** `S = 0.4·min(ogniwa) + 0.6·EV`. Najsłabsze ogniwo
   determinuje 40% — to dyscyplina „łańcuch tak mocny jak najsłabsze ogniwo".
2. **Izolacja linii bezwzględna.** `linie_zapasowe` NIGDY nie trafiają do agent_sad.
3. **3 scenariusze, Σp = 1.0.** Prognoza bez sumy 1.0 = błąd; ryzyko ogona obowiązkowe (R4).
4. **Armata celuje w punkt nośny, nie w najsłabsze.** Punkt nośny = ogniwo, którego upadek
   wali całość — niekoniecznie najsłabsze.

> **Learning — strategia to zarządzanie ryzykiem, nie optymizm:** EV bez ryzyka ogona zwodzi
> (scenariusz katastroficzny przy art. 98 KPC może zrujnować klienta mimo dodatniego EV).
> Kontrprzykład: linia o S=0.8 z 25% szansy na ruinę — wysokie S nie zwalnia z analizy ogona.
> Wzorzec: prognoza pokazuje EV *i* max_stratę *i* p_ruina; ugoda oceniana przez BATNA, nie „na czucie".

---

## 9. POWIĄZANIA

- Master vault: [`../_vault-master-schema.md`](../_vault-master-schema.md) (`vault.strategia`)
- Kontrakt: `../../contracts/danaco-contract-strategia.md` · Etap: `../../stages/strategia/`
- Ratio (wejście): [`av-ratio.md`](av-ratio.md) · Sad (odbiorca izolowanej linii): [`av-sad.md`](av-sad.md)
- Model siły: `../../stages/strategia/learning/model-sily-linii.md` · Delta: [`av-delta.md`](av-delta.md)
- TBD: `../../tbd/tbd-06-vault-json-schema.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
