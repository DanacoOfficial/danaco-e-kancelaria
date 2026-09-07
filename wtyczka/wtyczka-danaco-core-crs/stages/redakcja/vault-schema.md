---
name: vault-schema
description: >-
  Schemat strukturalny sekcji vault.redakcja (etap finalny 6/6): format wpisu
  obejmujący brief 11-elementowy, most argumentacyjny i poziom mikroredakcji,
  warunkowe zarzuty i zabezpieczenie, artefakty pisma DOCX/PDF, wynik audytu
  bramek DanacoGate 0-9 z werdyktem zbiorczym, sekcję doręczeń oraz tryby delty
  (UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/WYCOFANIE). Określa też segregację
  zapisu między agentem a orchestratorem oraz zasadę czystości eksportowanego
  PDF.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Schemat danaco-agent-vault — Etap: redakcja (6/6)

> Kontrakt: [`contracts/danaco-contract-redakcja.md`](../../contracts/danaco-contract-redakcja.md) sekcja 5 · Audyt: [`audit-final.md`](audit-final.md)

> ⚠ **TBD-vault-redakcja:** Formalne JSON Schema (parse-ready) wymagane przed produkcją parsera
> Danaco HUB. Poniższy schemat jest źródłem prawdy strukturalnej dla sekcji `vault.redakcja`.

## Czym jest ta sekcja

Sekcja `vault.redakcja` jest wnoszona przez **danaco-agent-redakcja** — etap finalny (6/6). Składa
pismo z wyników poprzednich etapów (`vault.case/akta/ratio/strategia/sad`), przeprowadza audyt
finalny DanacoGate 0–9 i przygotowuje doręczenia. Jedyny etap uprawniony do narzędzi STUDIO. Zapis
do `danaco-vault` **wyłącznie przez orchestratora** (agent pisze do `danaco-agent-vault`); eksport
po `DOPUSZCZONE` finału.

## Segregacja zapisu (kanon)

```
danaco-agent-vault (redakcja)  → WRITE agent (bazowe)  — sekcje per moduł
danaco-agent-vault-delta       → WRITE agent (delta)   — sekcja redakcja per sesja
danaco-vault                   → WRITE WYŁĄCZNIE orchestrator (po DOPUSZCZONE)
danaco-index / danaco-log      → WRITE WYŁĄCZNIE orchestrator
```

## Schemat sekcji `vault.redakcja`

```json
{
  "meta": {
    "etap": "redakcja",
    "sygnatura": "string",
    "wersja": "N",
    "timestamp": "ISO-8601",
    "agent": "danaco-agent-redakcja",
    "wywolanie": "bazowe | delta",
    "hash": "SHA-256"
  },
  "brief": {
    "11_elementow": {
      "strona_wnoszaca": "string",
      "adresat": "string (pełna nazwa + adres)",
      "sygnatura": "string",
      "przedmiot_pisma": "string (1 zdanie)",
      "linia_wiodaca": "string (1 zdanie)",
      "najwazniejszy_dowod": "string + pinpoint",
      "termin_zlozenia": "ISO-8601 + sposób doręczenia",
      "rezim_i_wymagania": "string",
      "ograniczenia": "string",
      "elementy_fakultatywne": "string | null",
      "cel_strategiczny": "string"
    },
    "rodzaj_pisma": "pozew | apelacja | zażalenie | odpowiedź | wniosek | skarga kasacyjna | ...",
    "architektura": "pełna A–G | krótka A–D",
    "zatwierdzony": "bool (danaco-tool-hub-brief — operator)"
  },
  "jezyk": {
    "most_argumentacyjny": "bool (WSKAZUJE NORMĘ + POPIERA AUTORYTETEM per twierdzenie)",
    "poziom_mikroredakcji": "EKSPERT | ELITARNY",
    "hedging_count": "int (cel: 0)"
  },
  "zarzuty": {
    "aktywny": "bool",
    "rezim": "KPC | KPK | PPSA | null",
    "zarzuty": [
      { "norma_naruszona": "string",
        "sposob": "string",
        "cytat_zaskarzonego": { "verbatim": "string", "str": "int", "akapit": "int" },
        "wplyw": "string" }
    ],
    "hierarchia_zachowana": "bool"
  },
  "zabezpieczenie": {
    "aktywny": "bool",
    "uprawdopodobnienie": "object | null",
    "interes_prawny": "object | null",
    "sposob": "string (art. 747) | null",
    "granica_zaspokojenia_zachowana": "bool",
    "oplata": { "kwota": "number", "podstawa": "art. 69 UKSC" }
  },
  "pismo": {
    "typ": "A-G | A-D",
    "artefakty": [
      { "format": "DOCX | PDF",
        "sciezka": "string",
        "hash": "SHA-256",
        "papier_brandowy": "bool" }
    ],
    "most_argumentacyjny": "bool",
    "studio_wywolane": "M5"
  },
  "audyt_wynik": {
    "bramki": {
      "0": "PASS|FAIL", "1": "PASS|FAIL", "2": "PASS|FAIL", "3": "PASS|FAIL",
      "4": "PASS|FAIL", "5": "PASS|FAIL|POMINIĘTA", "6": "PASS|FAIL",
      "7": "PASS|FAIL", "8": "PASS|FAIL", "9": "—"
    },
    "werdykt_zbiorczy": "DOPUSZCZONE | DO_POPRAWY | ZABLOKOWANE",
    "error_log": "object | null (per bramka FAIL — do danaco-log, NIE do PDF)"
  },
  "doreczenia": {
    "kanal": "e-Doręczenia | Portal | EPU | tradycyjne | null",
    "data_wysylki": "ISO-8601 | null",
    "termin_potwierdzenia": "ISO-8601 | null",
    "zarejestrowane": "bool",
    "alert_brak_upo_14dni": "bool"
  },
  "wynik_delta": "UTRZYMAJ | KORYGUJ | UZUPEŁNIJ | DODATKOWY | WYCOFANIE | null",
  "wycofanie": {
    "_uwaga": "obecne wyłącznie gdy wynik_delta = WYCOFANIE (R5)",
    "podstawa": "art. 203 §1 | art. 203 §2 | art. 203 §3 KPC | null",
    "pismo_cofniecia": "string | null",
    "eskalacja_klienta": "OCZEKUJE_DECYZJI | ZGODA | ODMOWA | null",
    "pismo_wygenerowane": "bool"
  },
  "status": "DALEJ | ZAWRÓĆ | PENDING"
}
```

## Pola ewidencyjne (obowiązkowe per wywołanie)

| Pole | Opis | Moduł / Narzędzie |
|---|---|---|
| `brief` | Zatwierdzony brief (11 elem.) + rodzaj + architektura | M1 / `danaco-tool-hub-brief` |
| `jezyk` | Most argumentacyjny + poziom mikroredakcji + hedging | M2 / `danaco-tool-styl-*` |
| `zarzuty` | Zarzuty 3-elem. + cytat zaskarżonego + hierarchia [warunkowy] | M3 / `danaco-tool-lex-*` |
| `zabezpieczenie` | Przesłanki + sposób + opłata [warunkowy] | M4 / `danaco-tool-lex-*` |
| `pismo` | Typ A–G/A–D + artefakty DOCX/PDF + most | M5 / `danaco-tool-studio-*`, `danaco-tool-docx-pdf` |
| `audyt_wynik` | Bramki 0–9 + werdykt zbiorczy + error_log | finał / `danaco-tool-gate-audyt` |
| `doreczenia` | Kanał + data + termin potwierdzenia + rejestracja | M6 / `danaco-tool-doreczenia-*`, `danaco-tool-terminy-rejestr` |

## Pola poznawcze (dla kolejnej wersji / delty)

```
- uchybienia językowe wykryte przez styl_waliduj + sposób korekty (jezyk.korekty)
- bramki FAIL w audycie + opis naprawy (audyt_wynik.error_log)
- notatki redakcyjne dla kolejnej wersji pisma
```

## Bramki i eksport

```
FINAŁ DanacoGate 0–9 (audit-final.md) PO M5, PRZED eksportem.
Bramki 2/3/4/5/6 BLOKUJĄCE/KRYTYCZNE — FAIL blokuje PDF (paczka vault/index/log bez PDF + error_log).
Bramka 5 POMINIĘTA gdy pismo nie jest środkiem zaskarżenia.
werdykt_zbiorczy = DOPUSZCZONE → orchestrator: artefakty PDF + zapis sekcji + eksport wersji vault
                   + wpis danaco-log (hash_integ = SHA-256 vault + index + PDF).
ZASADA CZYSTOŚCI: PDF czysty ALBO nieobecny — NIGDY z błędami; error_log → danaco-log, nie PDF.
```

## Powiązania

- Audyt finalny: [`audit-final.md`](audit-final.md)
- Kontrakt (specyfikacja wyjścia, sekcja 5): [`contracts/danaco-contract-redakcja.md`](../../contracts/danaco-contract-redakcja.md)
- Master (pliki prawdy, eksport): [`contracts/danaco-contract-orchestrator.md`](../../contracts/danaco-contract-orchestrator.md)
- Moduły: [`modules/danaco-mod-brief.md`](modules/danaco-mod-brief.md) … [`modules/danaco-mod-doreczenia.md`](modules/danaco-mod-doreczenia.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
