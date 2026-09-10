---
name: ekancelaria-kontrakt-generatora
description: >-
  Kontrakt wejścia dla generatora dokumentów e-kancelaria.app (opracowanie + pismo).
  Opisuje dokładny kształt danych wyniku analizy, które generator otrzymuje, oraz
  miejsce w kodzie, które dziś pobiera plik i które generator zastąpi. Generator
  i szablony przygotowuje Operator — to jest wyłącznie opis styku. Dokument obiegu wewnętrznego.
product: Danaco Core CRS
version: v0.1.0
date: 02.09.2026
mark: Danaco Core CRS
---

# Kontrakt wejścia — generator dokumentów e-kancelaria.app

Generator i szablony przygotowuje Operator. Ten dokument mówi tylko, **co generator dostaje na wejściu** i **gdzie się wpina**.

## 1. Kształt danych wyniku

Wynik analizy jest zapisany w D1 (`cases.result`, JSON) i wydawany klientowi przez Worker `GET /cases/:id`. Struktura (silnik `prompt-systemowy*.md`):

```json
{
  "findings": [
    { "number": "I", "legalBasis": "Art. 471 KC", "description": "…", "ruling": "sygnatura albo null" }
  ],
  "action": { "title": "…", "description": "…", "deadline": "termin albo null" },
  "layers": [
    { "name": "Formalności|Podstawa prawna|Orzecznictwo|Strategia|Ryzyka", "items": ["…"] }
  ],
  "rulings": [
    { "signature": "III CZP 29/16", "court": "Sąd Najwyższy", "date": "2016-06-29", "relevance": "…" }
  ],
  "pismo": {
    "rodzaj": "Sprzeciw od nakazu zapłaty",
    "petitum": "…",
    "uzasadnienie": "…",
    "podpis_section": "…"
  }
}
```

Uwagi:
- `pismo` jest `null` dla pakietów bez pisma (basic, standard, enterprise); obiektem dla `pro` i `pakiet-sprawy`.
- Pakiety z pełnym pismem: silnik używa `prompt-systemowy-pismo.md` (warstwy dodatkowe: „Pytania sędziego", „Taktyka na sali").
- **`_meta` jest zdejmowane przy wydaniu klientowi** (Worker `zaslonMeta`) — generator działający po stronie serwera może czytać pełny `_meta` z D1, ale nic z `_meta` (model, konto, silnik, sesja) NIE MOŻE trafić do finalnego dokumentu (czystość brandowa).

## 2. Uwaga o strukturze pisma (art. 126–128 KPC)

Dziś silnik zwraca `rodzaj / petitum / uzasadnienie / podpis_section` — **bez komparycji** (oznaczenie sądu, strony, sygnatura, wartość przedmiotu sporu). Jeśli generator ma składać pełne pismo procesowe A–G, potrzebne są te pola dodatkowo. Do ustalenia z Operatorem, czy komparycję dokłada:
- silnik (rozszerzenie promptu i schematu `--json-schema`), czy
- generator (z danych sprawy: `cases.category`, `cases.answers`, dane klienta).

Gotowość po mojej stronie: mogę rozszerzyć schemat wyjścia silnika o komparycję, gdy Operator potwierdzi kierunek.

## 3. Miejsce wpięcia (co generator zastępuje)

Dzisiejszy, tymczasowy sposób pobrania — do zastąpienia przez generator:
`src/app/wynik/[id]/page.tsx`, funkcja `PismoSection.downloadPismo` — składa zwykły `.txt` (blob) z petitum i uzasadnienia. To jest zaślepka; generator Operatora przejmuje produkcję DOCX/PDF.

Możliwe punkty wywołania generatora:
1. **Po stronie serwera, po ukończeniu analizy** — Worker/most po zapisaniu wyniku woła generator, który produkuje DOCX/PDF i zapisuje (R2/dysk), a strona wyniku podaje odsyłacz do pobrania. Zalecane dla ciężkich dokumentów.
2. **Na żądanie z przycisku** — strona woła endpoint generatora, ten zwraca plik. Prostsze, ale liczy dokument przy każdym pobraniu.

Wzorzec usługi (jeśli generator ma być osobną usługą na danaco-web/danaco-data): identyczny jak `ekancelaria-most-przepisy` / `ekancelaria-silnik` — usługa na adresie tunelu, wystawiona przez nginx `location`, z podpisem albo kluczem. Mogę postawić rusztowanie usługi i wpiąć nginx, gdy dostanę generator.

## 4. Marka i pliki wzoru

Znaki: `public/logo-poziomy.svg` i katalog `design/svg/` (komplet konfiguracji). Kolory marki: zieleń `#0F3D2E`, złoto `#AE8A38`. Czcionki: Cormorant Garamond (nagłówki), Plus Jakarta Sans (tekst). Szablony dokumentu dostarcza Operator.

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — Dariusz Naharnowicz*
