---
name: vault-schema
description: >-
  Schemat sekcji vault etapu ratio wnoszonej przez danaco-agent-ratio,
  obejmujący podstawy normatywne z metryką temporalną, linie orzecznicze z
  rankingiem siły wg reżimu, warunkową zgodność konstytucyjną, subsumpcję
  jako kotwice pięcioelementowe z wariantami A/B/C i argumentację
  nieoczywistą. Definiuje strukturę JSON sekcji bazowej i delta, pola
  ewidencyjne dla każdego modułu i bramki, zasadę prowenancji każdego
  cytatu z bazy LEX oraz przejście do etapu strategia przez kandydatów
  linii wiodącej.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Schemat `danaco-agent-vault` — Etap: ratio (3/6)

> Sekcja vault wnoszona przez **`danaco-agent-ratio`**. Buduje warstwę prawną:
> podstawy normatywne (z metryką temporalną), linie orzecznicze (z rankingiem siły
> per reżim), zgodność konstytucyjną [warunkowo], subsumpcję (kotwice 5-elementowe)
> oraz argumentację nieoczywistą. **Każdy cytat = wywołanie bazy LEX** (prowenancja —
> bramka 3 i 8). Zapis wyłącznie przez agenta do `danaco-agent-vault (ratio)`; eksport
> i zapis do `danaco-vault` głównego — wyłącznie orchestrator.

> ⚠ **TBD-06:** Formalne JSON Schema (parse-ready) wymagane przed produkcją parsera
> Danaco Hub. Tu: schemat opisowy (wystarczający do fazy projektowania). Schemat
> per-agentowy (kanon): `../../vault/agent-vault-schemas/av-ratio.md`.

---

## 1. Sekcja `vault.ratio` (delegatura BAZOWA)

```json
{
  "meta": {
    "etap": "ratio",
    "komponent_kanon": "danaco-subsumpcja",
    "sygnatura": "string (sygn. akt sprawy)",
    "wersja": "N",
    "timestamp": "ISO-8601",
    "agent": "danaco-agent-ratio",
    "wywolanie": "bazowe | delta",
    "hash": "sha256 treści sekcji"
  },

  "podstawy_prawne": [
    {
      "id": "N-1",
      "akt": "Kodeks cywilny",
      "artykul": "art. 471",
      "jednostka": "§ / pkt (pinpoint)",
      "tresc": "cytat 1:1 z bazy LEX",
      "lex_ref": "id pakietu LEX (prowenancja — bramka 3)",
      "temporalnosc": {
        "data_wejscia_w_zycie": "ISO-8601",
        "data_uchylenia": "ISO-8601 | null",
        "nowelizacje": ["ISO-8601 + opis"],
        "prawo_intertemporalne": "brzmienie obowiązujące w chwili zdarzenia",
        "sentinel_temporalny": "OK | TEMPORALNY_FAIL"   /* R1 */
      },
      "komentarz": "teza doktrynalna + źródło | null",
      "klasa": "decydujaca | rezerwa_uzasadnienie",       /* P2 */
      "relacja": "lex_specialis | lex_generalis | norma_ukryta | null"
    }
  ],

  "orzecznictwo": [
    {
      "id": "O-1",
      "sygnatura": "III CZP 12/20",
      "organ": "SN | SA | SO | NSA | WSA | TK | ETPC",
      "ranga": "uchwała | wyrok | postanowienie",
      "data": "ISO-8601",
      "rezim": "cywilny | administracyjny | karny | konstytucyjny | konwencyjny",
      "hierarchia_pozycja": "int (1 = najwyższa moc w reżimie)",  /* R7 */
      "czy_priorytetowe": "bool",
      "teza": "ratio decidendi (cytat 1:1)",
      "pinpoint": "sygn./data/ustęp/teza",
      "prowenancja": "lex_prowenancja_orzeczenia ref (bramka 3)",
      "wiernosc": "OK | FAIL (lex_wiernosc — bramka 8)",
      "most": { "WSKAZUJE_NORME": "N-x", "POPIERA_AUTORYTETEM": "ratio decidendi" }, /* P5 */
      "kotwica_ref": "K-x (do której kotwicy przypisane)"
    }
  ],

  "zgodnosc_konst": {                                       /* M3 — WARUNKOWY */
    "aktywny": "bool",
    "status_bramki_7": "PASS | POMINIĘTA (jawna adnotacja)",
    "wzorce": ["art. 32 Konstytucji", "art. 45", "art. 64", "art. 77", "art. 6 EKPC"],
    "test_proporcjonalnosci": { "cel": "...", "koniecznosc": "...", "proporcjonalnosc_sensu_stricto": "..." },
    "sciezka_proceduralna": "sąd | TK | ETPC | Komitet ONZ",
    "ocena": "string", "ryzyko": "string | null"
  },

  "subsumpcja": [                                           /* M4 — KEYSTONE */
    {
      "teza_id": "T-1",
      "teza": "string (teza prawna wiodąca)",
      "kotwice_5el": [
        {
          "id": "K-1",
          "norma": "N-x (ref do podstawy_prawne)",
          "sentinel_temporalny": "OK | TEMPORALNY_FAIL",   /* R1 per kotwicę */
          "prog": ["przesłanka (a)", "przesłanka (b)", "..."],
          "fakt": ["F-x z W2 (pinpoint mapy faktów)"],
          "dowod": ["D-x:str:pkt (pinpoint mapy dowodowej)"],
          "skutek": "dyspozycja → żądanie / zarzut / skutek prawny",
          "ogniwo_najslabsze": "norma|prog|fakt|dowod|skutek",  /* model min → P8 */
          "sila_ogniw": "0..1 per ogniwo",
          "status": "KOMPLETNA | NIEKOMPLETNA | SPORNA"
        }
      ],
      "warianty_ABC": [
        { "wariant": "A | B | C", "opis": "...", "ryzyko": "niskie|średnie|wysokie", "pulap": "..." }
      ],
      "kontrargumenty": [ { "co_powie_przeciwnik": "...", "riposta": "..." } ]
    }
  ],

  "argumentacja_niezbo": [                                  /* M5 */
    {
      "id": "A-1",
      "typ": "klauzula_generalna | lex_specialis_ukryta | synteza_miedzygaleziowa | wykladnia_prokonst | wykladnia_proeuro | a_contrario | a_maiori_ad_minus | a_fortiori",
      "tresc": "string",
      "oparcie": ["N-x / O-x (most: norma + autorytet)"],
      "podatnosc_na_kontr": "niska | średnia | wysoka"
    }
  ],

  "kandydaci_linia": [                                      /* → danaco-strategia */
    {
      "id": "L-1",
      "teza_wiodaca": "string",
      "ogniwa": ["K-x", "A-x"],
      "sila_wstepna": "0..1 (min(ogniwa) — wstęp do formuły S, P8)",
      "klasa": "decydujaca | rezerwa_uzasadnienie",
      "uzasadnienie_wyboru": "string"
    }
  ],

  "status": "DALEJ | ZAWRÓĆ | PENDING"
}
```

---

## 2. Sekcja `vault.ratio_delta` (delegatura DELTA)

```json
{
  "meta": { "etap": "ratio", "wywolanie": "delta", "sesja": "ISO-8601", "agent": "danaco-agent-ratio" },
  "zapalnik": "opis nowych okoliczności (string)",
  "kwalifikacja": "UTRZYMAJ | KORYGUJ | UZUPEŁNIJ | DODATKOWY | WYCOFANIE",
  "sentinel_delta": "GO | NO-GO",
  "twardy_warunek_akt": "tak | nie | warunkowo",            /* R6 */
  "sekcje_zmienione": {
    "podstawy_prawne": "[delta opis] | brak",
    "orzecznictwo": "[delta opis] | brak",
    "subsumpcja": "[delta opis] | brak",
    "argumentacja_niezbo": "[delta opis] | brak"
  },
  "ratio_dodatkowy": "nowy byt (np. kotwica skargi na przewlekłość) | null",  /* DODATKOWY */
  "wycofanie": { "kotwica_id": "K-x", "uzasadnienie_kumulatywne": "...", "eskalacja": "STOP" } /* R5 — null jeśli brak */
}
```

> **WYCOFANIE (R5):** oryginał bazowy pozostaje UTRZYMANY; delta dopisuje akt wycofania
> konkretnej kotwicy/linii + STOP + eskalacja do orchestratora. NIE kasuje wyniku bazowego.

---

## 3. Pola ewidencyjne (obowiązkowe per wywołanie bazowe)

| Pole | Opis | Moduł / narzędzie | Bramka |
|---|---|---|---|
| `podstawy_prawne[]` | normy + metryka temporalna (R1) + klasa P2 | M1 / `lex-szukaj`, `lex-pakiet`, `lex-aktualnosc` | 0, 2, 3 |
| `orzecznictwo[]` | linie + hierarchia_pozycja per reżim (R7) + most (P5) | M2 / `lex-szukaj`, `lex-prowenancja-orzeczenia`, `lex-wiernosc` | 2, 3, 8 |
| `zgodnosc_konst` | test proporcjonalności + wzorce (warunkowo) | M3 / `lex-szukaj`, `lex-pakiet` | 7 (POMINIĘTA) |
| `subsumpcja[]` | kotwice 5-el. + warianty A/B/C + kontrargumenty | M4 / `lex-wiernosc`, `sprawa-podgraf` | 0, 2, 7, 8 |
| `argumentacja_niezbo[]` | klauzule generalne, lex specialis, synteza | M5 / `lex-wzmocnij`, `lex-komentarz` | 7, 8 |
| `kandydaci_linia[]` | kandydaci na linię wiodącą (siła wstępna) → strategia | synteza po M5 | — |

---

## 4. Bramki i przejście

Walidacja: `danaco-tool-etap-waliduj` + bramka **3** (prowenancja LEX — BLOKUJĄCA) i
bramka **8** (wierność cytatu) przez `danaco-tool-gate-audyt` / `danaco-tool-lex-wiernosc`.
Bramka **0** (temporalna R1) sprawdzana w M0/M1/M4 — TEMPORALNY FAIL = STOP etapu. Bramka
**7** (spójność grafu, w tym hierarchia orzecznictwa R7). Każdy cytat musi pochodzić z
wywołania bazy (`lex-*`), inaczej FAIL. `kandydaci_linia[]` zasila etap `danaco-strategia`
(formuła S, P8). `status = DALEJ` → orchestrator zapisuje do `danaco-vault` i przechodzi
do strategia.

---

## Powiązania

- Skill: [`SKILL.md`](SKILL.md) · Agent: [`agent.md`](agent.md) · Kontrakt: [`../../contracts/danaco-contract-ratio.md`](../../contracts/danaco-contract-ratio.md)
- Schemat per-agentowy: `../../vault/agent-vault-schemas/av-ratio.md`
- Konsument: `../strategia/vault-schema.md` (`kandydaci_linia` → formuła S)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
