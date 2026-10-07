---
name: vault-schema
description: >-
  Specyfikacja techniczna struktury sekcji case zapisywanej przez
  danaco-agent-case do danaco-agent-vault w delegaturze bazowej oraz sekcji
  delta-case w delegaturze delta. Definiuje pełne schematy JSON dla stron,
  reżimu procesowego, terminów wejściowych, kosztów, sygnatury i powiązań
  (res iudicata, litispendencja, art. 386 §6, cross-portfolio) wraz z blokiem
  meta i bramkami. Zawiera schemat wpisu do danaco-index oraz reguły
  integralności wiążące kompletność bramek krytycznych z eksportem danych.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Schemat sekcji `danaco-agent-vault` — etap CASE

> Definiuje strukturę sekcji `case` zapisywanej przez `danaco-agent-case` do
> `danaco-agent-vault` w delegaturze bazowej (CZĘŚĆ I) oraz sekcji `delta-case`
> w delegaturze delta. Master vault: [`../../vault/_vault-master-schema.md`](../../vault/_vault-master-schema.md).
> Lustro per-etap: [`../../vault/agent-vault-schemas/av-case.md`](../../vault/agent-vault-schemas/av-case.md).

---

## 1. Zasada zapisu

- Agent pisze do `danaco-agent-vault (case)` — **nie** do `danaco-vault` (głównego).
- Integracja agent-vault → vault główny = kompetencja **orchestratora** (jedyny zapis).
- Każda sekcja niesie blok `meta` (timestamp, agent, wywołanie, hash) — podstawa
  kontroli integralności i audytu nieusuwalnego dziennika.
- Delta NIE nadpisuje wyniku bazowego — pisze do `danaco-agent-vault-delta` (sekcja `delta-case`).

---

## 2. Schemat sekcji `case` (delegatura bazowa, CZĘŚĆ I)

```jsonc
{
  "case": {
    "strony": [
      {
        "rola": "powód|pozwany|interwenient_uboczny|organ|pełnomocnik",
        "nazwa": "string (pełna nazwa / imię i nazwisko)",
        "adres": "string",
        "nip": "string|null",        // osoby prawne
        "krs": "string|null",        // osoby prawne / rejestrowe
        "pesel": "string|null",      // osoby fizyczne
        "pełnomocnik": "string|null",
        "zdolnosc_procesowa": "pełna|ograniczona|brak (art. 64–65 KPC)",
        "podstawa_interwencji": "string|null"   // art. 76 KPC dla interwenienta
      }
    ],

    "rezim_procesowy": {
      "rezim": "cywilny|administracyjny|karny|gospodarczy|pracowniczy|rodzinny",
      "wlasciwosc_rzeczowa": {
        "sad": "SR|SO|WSA|NSA|sąd_szczególny",
        "podstawa_norm": "string (np. art. 16–17 KPC / art. 3 PPSA)"
      },
      "wlasciwosc_miejscowa": {
        "sad": "string",
        "typ": "ogólna|przemienna|wyłączna|umowna",
        "podstawa_norm": "string (art. 27–46 KPC)"
      },
      "tryb": "zwykły|nakazowy|upominawczy|EPU|nieprocesowy|administracyjny",
      "droga_sadowa": "DOPUSZCZALNA|NIEDOPUSZCZALNA",
      "podstawa_dopuszczalnosci": "string (art. 2 KPC / art. 199 §1 pkt 1)",
      "zdarzenie_data": "YYYY-MM-DD",     // R1 SENTINEL-TEMPORALNY — walidowane przez ratio
      "klasyfikacja_pisma": "pozew|wniosek|skarga|odwołanie",
      "instancja": "I|II|kasacyjna|WSA|NSA"
    },

    "terminy_wejsciowe": {
      "przedawnienie_typ": "string (np. ogólne 6 lat / okresowe 3 lata / art. 291 KP)",
      "data_uplywu": "YYYY-MM-DD",
      "zdarzenia_przerwane": [ {"zdarzenie": "string", "podstawa": "art. 123 KC", "data": "YYYY-MM-DD"} ],
      "zdarzenia_zawieszajace": [ {"zdarzenie": "string", "podstawa": "art. 121 KC"} ],
      "prekluzja": "bool",
      "harmonogram": [
        {
          "termin": "string (np. odpowiedź na pozew)",
          "data": "YYYY-MM-DD",
          "typ": "materialny|procesowy|prekluzyjny|zaskarżeniowy",
          "marza_bezpieczenstwa_dni": "int",
          "alert": "bool",
          "podstawa": "string"
        }
      ]
    },

    "koszty": {                          // READ przez danaco-prognoza (strategia) — JEDYNE źródło
      "wps": "number (PLN)",
      "wps_podstawa": "string (art. 19–24 KPC)",
      "oplata": "number (PLN)",
      "oplata_typ": "stała|stosunkowa_5%",
      "oplata_podstawa": "string (art. 13 UKSC)",
      "wynagrodzenie_pelnomocnika": "number (PLN)",
      "ryzyko_kosztowe": "number (PLN)",   // art. 98 KPC — zwrot przeciwnikowi
      "zwolnienie": "bool",                // art. 100–124 UKSC
      "zwolnienie_podstawa": "string|null"
    },

    "sygnatura": {
      "sad": "string",
      "sygnatura": "string|null",
      "instancja": "I|II|kasacyjna|WSA|NSA",
      "data_wszczecia": "YYYY-MM-DD"
    },

    "powiazania": {                      // M4 — OCENA strategiczna (P3), nie inwentaryzacja
      "res_iudicata": {
        "ocena": "BLOKUJE|NIE_BLOKUJE|OBEJSCIE",
        "test": {"strony": "bool", "zadanie": "bool", "podstawa": "bool"},  // trójelementowy
        "uzasadnienie": "string",
        "podstawa": "art. 366 KPC"
      },
      "litispendencja": {
        "ocena": "TAK|NIE",
        "sygn_sprawy": "string|null",
        "skutek": "string (odrzucenie — art. 199 §1 pkt 2 KPC)",
        "podstawa": "art. 192 pkt 1 KPC"
      },
      "art_386_6": {
        "ocena": "WIĄŻE|NIE_WIĄŻE",
        "zakres_zwiazania": "string|null",
        "podstawa": "art. 386 §6 KPC"
      },
      "historia_inst": [ {"instancja": "string", "sygnatura": "string", "rozstrzygniecie": "string"} ],
      "cross_portfolio": {
        "status": "OCENIONE|POMINIETE",        // POMINIETE jeśli brak portfolio-indeksu
        "wzmacniaja": [ {"sprawa": "string", "wniosek": "string"} ],
        "oslabiaja": [ {"sprawa": "string", "ryzyko": "string"} ],
        "sygnal_systemowy": "string|null"      // wzorzec sprzeczności powtarzalny u podmiotu
      }
    },

    "meta": {
      "timestamp": "ISO-8601",
      "agent": "danaco-agent-case",
      "wywolanie": "bazowe",
      "hash": "sha256",
      "bramki": {"0": "PASS|FAIL", "1": "PASS|FAIL", "7": "PASS|FAIL|POMINIETA"}
    }
  }
}
```

---

## 3. Wpis do `danaco-index` (inicjacja / uzupełnienie)

```jsonc
{
  "id_dokumentu": "string",
  "nazwa": "string",
  "data": "YYYY-MM-DD",
  "typ": "pozew|umowa|wezwanie|wyrok|skan|inne",
  "tresc_kluczowa": "string (skrót)",
  "hash": "sha256",
  "status": "nowy"
}
```

Reguła: każdy dokument wejściowy = jeden wpis indeksu (podstawa kontroli integralności,
R3 PINPOINT — później ratio cytuje z pinpointem do tych dokumentów).

---

## 4. Schemat sekcji `delta-case` (delegatura delta)

```jsonc
{
  "delta-case": {
    "zapalnik": {"opis": "string", "klasa": "A|B|C|D|E|otwarta", "cel": "PRZECIWNIK|SĄD|ORGAN"},
    "twardy_warunek_akt": {"wynik": "FALSE|UNCERTAIN|TRUE", "gradacja": "G1|G2|G3|null"},
    "kwalifikacja": "UTRZYMAJ|KORYGUJ|UZUPEŁNIJ|DODATKOWY|WYCOFANIE",
    "sekcje_zmienione": ["string"],     // które sekcje case dotknięte
    "wyjasnienie": "string",
    "nowe_terminy": [ {"termin": "string", "data": "YYYY-MM-DD", "podstawa": "string"} ],
    "wycofanie": {                      // tylko gdy kwalifikacja = WYCOFANIE (R5)
      "warunki_kumulatywne": "bool",
      "uzasadnienie": "string",
      "eskalacja": "STOP"
    },
    "meta": {"timestamp": "ISO-8601", "agent": "danaco-agent-case", "wywolanie": "delta", "hash": "sha256"}
  }
}
```

**Zasada R5 (WYCOFANIE):** sekcja `wycofanie` NIGDY nie kasuje oryginału — oryginał
pozostaje UTRZYMAJ, dopisywana jest tylko adnotacja o upadku linii + eskalacja STOP.

---

## 5. Reguły integralności

| Reguła | Treść |
|---|---|
| Kompletność bramek krytycznych | `meta.bramki["0"]` i `["1"]` muszą być `PASS` przed eksportem |
| POMINIĘTA jawna | `powiazania.cross_portfolio.status = POMINIETE` ⇒ `meta.bramki["7"] = POMINIETA` (nie PASS) |
| Spójność kosztów | `koszty` = jedyne źródło dla strategii — nie duplikować kalkulacji |
| R1 temporalny | `rezim_procesowy.zdarzenie_data` obligatoryjne przed przekazaniem do ratio |
| Hash dokumentów | każdy wpis index niesie `hash` SHA-256 |

---

## Powiązania

- Skill: [`SKILL.md`](SKILL.md) · Agent: [`agent.md`](agent.md)
- Kontrakt (specyfikacja wyjścia ④): [`../../contracts/danaco-contract-case.md`](../../contracts/danaco-contract-case.md)
- Master vault: [`../../vault/_vault-master-schema.md`](../../vault/_vault-master-schema.md)
- Index/Log: [`../../vault/danaco-index-schema.md`](../../vault/danaco-index-schema.md) · [`../../vault/danaco-log-schema.md`](../../vault/danaco-log-schema.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
