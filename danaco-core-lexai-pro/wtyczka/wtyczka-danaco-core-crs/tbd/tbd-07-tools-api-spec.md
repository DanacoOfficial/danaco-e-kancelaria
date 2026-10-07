---
name: tbd-07-tools-api-spec
description: >-
  Kontrakt decyzyjny priorytetu krytycznego wymagający formalnych specyfikacji API (parametry, typy, kody błędów, format odpowiedzi, kontrakt I/O: idempotentność, timeout, retry, efekty uboczne) dla narzędzi danaco-tool-*, blokujący ich implementację MCP. Wskazuje sprzężenie typów wyjścia ze schematami vault z TBD-06, wymienia osiem narzędzi blokujących produkcję (sprawa-init, sprawa-zapisz, gate-audyt, lex-szukaj) i warunek zamknięcia: pełne spec tych narzędzi zatwierdzone przez dewelopera MCP.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# TBD-07 — Specyfikacja API narzędzi `danaco-tool-*` (KRYTYCZNY)

> **Priorytet: KRYTYCZNY.** Warstwa `tools/`. **Blokuje implementację narzędzi
> MCP.** Katalog `tools/` opisuje cel i wywołanie narzędzi `danaco-tool-*`, ale nie
> zawiera formalnych specyfikacji API (parametry wejściowe, typy, kody błędów,
> format odpowiedzi) niezbędnych deweloperowi MCP. Dopóki ten TBD jest otwarty —
> narzędzia MCP nie idą na produkcję.

---

## Problem

Opis „co narzędzie robi" nie wystarcza do jego napisania. Deweloper MCP musi
wiedzieć: jakie parametry, jakich typów, co wymagane, co zwraca, jak sygnalizuje
błąd, czy jest idempotentne, jaki ma timeout i jakie efekty uboczne. Bez tego:

- Agent nie wie, jak zareagować na błąd (retry? eskalacja? POMINIĘTA?).
- Orchestrator nie wie, czy może bezpiecznie powtórzyć wywołanie (idempotentność).
- Integracja MCP rozjeżdża się z kontraktami etapów (typy nie pasują do vault).

> **Sprzężenie z TBD-06:** typy I/O narzędzi muszą **zgadzać się** ze schematami
> vault. Narzędzie `sprawa-zapisz` zapisujące do agent-vault musi przyjmować
> dokładnie te pola, które JSON Schema vault uznaje za `required`. Stąd TBD-07
> implementacyjnie zależy od TBD-06.

---

## Metodyka — narzędzie jako kontrakt, nie funkcja

W architekturze Danaco narzędzia są **granicami zaufania**: agent działa wyłącznie
przez narzędzia (self-edit repo = przez MCP, nie bash). Kontrakt I/O narzędzia to
odpowiednik wymogów formalnych czynności — precyzyjnie określa, co wchodzi, co
wychodzi i co się dzieje, gdy coś jest nie tak. Kod błędu nie jest detalem
technicznym; **determinuje zachowanie agenta** (np. `E_LEX_404` → cytat
niepotwierdzony → bramka 3 FAIL, nie cichy przebieg).

```
   AGENT ──wywołanie(params)──► [danaco-tool-X] ──► OUTPUT (schemat)
                                      │
                                      └── ERROR (kod) ──► zachowanie agenta:
                                                           retry / eskalacja /
                                                           POMINIĘTA / FAIL bramki
```

---

## Scope — format specyfikacji per narzędzie

Per każde narzędzie (**47** `tool-*`) — specyfikacja w formacie:

```
  NARZĘDZIE: danaco-tool-[nazwa]
  Alias: tool
  Etap(y): [lista etapów / agent / orchestrator]
  Typ: [LEX | SPRAWA | PDF | OCR | STUDIO | ORCHESTRATOR | HUB | SPECJALISTYCZNE]

  INPUT:
    parametry: [{ name, type, required, description, example }]
    format: JSON | string | binary | path

  OUTPUT:
    format: JSON | string | binary
    schemat: { fields + types }            ← MUSI zgadzać się z vault (TBD-06)
    przykład (sukces): { ... }

  KODY BŁĘDÓW:
    E_[NARZĘDZIE]_001: [opis] → [zachowanie agenta]
    E_[NARZĘDZIE]_002: [opis] → [zachowanie agenta]

  KONTRAKT I/O:
    idempotentność: TAK | NIE
    timeout: [ms]
    retry: [TAK | NIE; max; backoff]
    efekty uboczne: [lista]
```

### Przykład wypełnionej spec (ilustracyjny — `danaco-tool-lex-szukaj`)

```
  NARZĘDZIE: danaco-tool-lex-szukaj
  Alias: tool ; Etap(y): ratio, redakcja, sad ; Typ: LEX

  INPUT:
    parametry:
      - { name: zapytanie, type: string,  required: true,  example: "art. 118 KC przedawnienie" }
      - { name: akt,       type: string,  required: false, example: "KC" }
      - { name: limit,     type: number,  required: false, example: 5 }
    format: JSON

  OUTPUT:
    format: JSON
    schemat: { wyniki: [{ norma:string, tresc:string, pinpoint:string, aktualnosc:string }] }
    przykład (sukces): { "wyniki": [ { "norma":"art. 118 KC", "tresc":"...", "pinpoint":"§1", "aktualnosc":"obowiązuje 2025-01-01" } ] }

  KODY BŁĘDÓW:
    E_LEX_404: brak trafienia        → agent: NIE fabrykuje cytatu; bramka 3 = niepotwierdzona
    E_LEX_410: norma uchylona        → agent: oznacz nieaktualność (R1 SENTINEL-TEMPORALNY)
    E_LEX_503: baza niedostępna      → orchestrator: retry ×3, potem POMINIĘTA z adnotacją

  KONTRAKT I/O:
    idempotentność: TAK
    timeout: 8000 ms
    retry: TAK; max 3; backoff exp 0.5s
    efekty uboczne: brak (read-only)
```

---

## Priorytety implementacyjne

**BLOKUJĄCE produkcję** (spec wymagana pierwsza — 8 narzędzi krytycznych):

```
  danaco-tool-sprawa-init        (inicjacja repo sprawy)
  danaco-tool-sprawa-zapisz      (WRITE agent-vault)        ← typy ⇄ TBD-06
  danaco-tool-sprawa-projekcja   (READ vault — stan sprawy)
  danaco-tool-gate-audyt         (bramki jakości 0–9)
  danaco-tool-lex-szukaj         (normy z bazy)
  danaco-tool-lex-wiernosc       (prowenancja cytatu, bramka 3)
  danaco-tool-hub-outbox         (eksport KANAŁ 2)          ← typy ⇄ TBD-06
  danaco-tool-orchestrator-log   (wpis dziennika, nieusuwalny)
```

**WYSOKIE** (przed wdrożeniem etapu):

```
  danaco-tool-pdf-tekst / danaco-tool-ocr-pdf
  danaco-tool-studio-artefakt / danaco-tool-docx-pdf
  danaco-tool-sedzia-szkielet / danaco-tool-sedzia-werdykt
  danaco-tool-orchestrator-armata
```

**POZOSTAŁE:** spec przed wdrożeniem odpowiedniego etapu.

---

## Format docelowy

- Jeden plik JSON Schema / OpenAPI per narzędzie w `tools/[kategoria]/`.
- Summary index `tools/_index.md` (tabela: tool / etap / priorytet / status).
- Zgodność typów OUTPUT ze schematami vault (TBD-06).

---

## Lista kontrolna implementacji

- [ ] Spec dla 8 narzędzi BLOKUJĄCYCH kompletne.
- [ ] Każda spec: INPUT / OUTPUT / KODY BŁĘDÓW / KONTRAKT I/O.
- [ ] Każdy kod błędu ma przypisane **zachowanie agenta**.
- [ ] Typy OUTPUT zgodne ze schematami vault (TBD-06) — cross-check.
- [ ] Idempotentność i efekty uboczne jawnie określone (zwł. WRITE).
- [ ] `tools/_index.md` z kolumną status (OTWARTY/ZATWIERDZONY/WDROŻONY).
- [ ] Spec zatwierdzona przez dewelopera MCP.

---

## Pułapki

- **Kod błędu bez zachowania agenta** = agent improwizuje (fabrykuje cytat,
  cichy przebieg). Każdy błąd MUSI mapować na akcję.
- **WRITE bez deklaracji efektów ubocznych / idempotentności** — orchestrator nie
  wie, czy retry jest bezpieczny; ryzyko podwójnego zapisu do vault.
- **Typy OUTPUT rozjechane z vault** — narzędzie produkuje dane, których JSON
  Schema vault odrzuci na eksporcie (KANAŁ 2). Synchronizować z TBD-06.

---

## Warunek zamknięcia TBD

> Pełne specyfikacje API dla **8 narzędzi BLOKUJĄCYCH** (INPUT/OUTPUT/błędy/
> kontrakt I/O), typy zsynchronizowane z TBD-06, każdy błąd zmapowany na
> zachowanie agenta. Specyfikacje pozostałych 39 narzędzi per harmonogram
> wdrożenia etapów. **Każda spec zatwierdzona przez dewelopera MCP.**

---

## Powiązania

- Narzędzia: [`../tools/`](../tools/)
- Schematy vault (typy I/O): [`tbd-06-vault-json-schema.md`](tbd-06-vault-json-schema.md)
- Bramki: [`../learning/system-bramek-0-9.md`](../learning/system-bramek-0-9.md)
- Eksport KANAŁ 2: [`../vault/danaco-index-schema.md`](../vault/danaco-index-schema.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
