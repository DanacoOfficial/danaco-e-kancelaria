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
<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->

# Kontrakt wejścia — generator dokumentów e-kancelaria.app

Generator i szablony przygotowuje Operator. Ten dokument mówi tylko, **co generator dostaje na wejściu** i **gdzie się wpina**.

## 1. Kształt danych wyniku

Wynik analizy jest zapisany w D1 (`cases.result`, JSON) i wydawany klientowi przez Worker `GET /cases/:id`. Struktura (engine `prompt-systemowy*.md`):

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
    "komparycja": "…",
    "petitum": "…",
    "uzasadnienie": "…",
    "podpis_section": "…"
  },
  "sprawa": {
    "sad": "Sąd Rejonowy Lublin-Zachód w Lublinie", "wydzial": "VI Wydział Cywilny",
    "adres_sadu": "ul. Boczna Lubomelskiej 13, 20-070 Lublin", "sygnatura": "VI Nc-e 1234567/26",
    "termin": "2026-10-19", "wartosc_sporu": "4 800,00 zł",
    "strona_klienta": { "rola": "pozwany", "nazwa": "…", "adres": "…" },
    "strona_przeciwna": { "rola": "powód", "nazwa": "…", "adres": "…" },
    "rodzaj_postepowania": "elektroniczne postępowanie upominawcze"
  }
}
```

Uwagi:
- `pismo` jest `null` dla pakietów bez pisma (basic, standard, enterprise); obiektem dla `pro` i `pakiet-sprawy`.
- Pakiety z pełnym pismem: engine używa `prompt-systemowy-pismo.md` (warstwy dodatkowe: „Pytania sędziego", „Taktyka na sali").
- `sprawa` (od 07.10.2026) jest w wyniku KAŻDEGO pakietu: dziewięć kluczy zawsze obecnych, wartość nieznana to `null`
  (engine odrzuca sygnaturę i kwotę spoza materiału klienta, opis zamiast nazwy strony i adres sądu bez zgodnego kodu
  pocztowego). Wyniki sprzed tej zmiany nie mają pola — generator czyta wtedy sąd, sygnaturę, wartość sporu i rolę klienta
  ostrożnie z treści analizy (`naglowek.z_tresci`).
- **`_meta` jest zdejmowane przy wydaniu klientowi** (Worker `zaslonMeta`) — generator działający po stronie serwera może czytać pełny `_meta` z D1, ale nic z `_meta` (model, konto, engine, sesja) NIE MOŻE trafić do finalnego dokumentu (czystość brandowa).

## 2. Komparycja i dane stron od klienta (od 07.10.2026)

Komparycję składa generator z trzech źródeł, od najpewniejszego: dane stron podane przez klienta (`dane_pisma`),
nagłówek sprawy z engine (`wynik.sprawa`) i komparycja napisana przez model w polu `pismo.komparycja` (albo na początku
`petitum`). Pole, którego żadne źródło nie zna, zostaje luką w nawiasach kwadratowych — generator niczego nie zgaduje.

Żądanie `POST /pismo` i `POST /raport` może zawierać `dane_pisma` (cały obiekt opcjonalny, jak w `cases.dane_pisma` w D1):

```json
{
  "klient": { "imie_nazwisko": "Jan Kowalski", "adres": "ul. Długa 5/7", "kod_pocztowy": "00-001", "miejscowosc": "Warszawa", "pesel": "44051401359" },
  "strona_przeciwna": { "nazwa": "Kredyt-Pol Sp. z o.o.", "adres": "ul. Prosta 1, 00-002 Warszawa" },
  "sygnatura": "VI Nc-e 1234567/26"
}
```

- Witryna dostaje `danePisma` z Workera razem z wynikiem (`GET /cases/:id`, tylko po tokenie sprawy albo sesji właściciela) i przekazuje je generatorowi.
- Wiersz „Miejscowość i data” składa generator: miejscowość z danych klienta (`klient.miejscowosc`, a gdy jej brak — z kodu
  pocztowego w adresie), data to ZAWSZE dzień wygenerowania dokumentu („Warszawa, dnia 7 października 2026 r.”). Bez miejscowości
  zostaje „[miejscowość], dnia 7 października 2026 r.”. Adres klienta w komparycji generator składa z pól `adres`, `kod_pocztowy`
  i `miejscowosc` (bez dublowania kodu).
- PESEL trafia wyłącznie do pisma (wiersz strony klienta); do raportu, do engine i do modelu nie idzie.
- Uzupełnienia w treści pisma („[sygnatura …]”, „[imię i nazwisko pozwanego]”, „[adres zamieszkania]”, „[numer PESEL]”, oznaczenie powoda)
  są podmieniane, gdy dane są znane; daty, miejscowość bez adresu klienta i podpis zostają w nawiasach.
- Klucz pamięci podręcznej PDF w witrynie obejmuje `danePisma`, więc zmiana danych daje nowy plik.

## 3. Miejsce wpięcia (co generator zastępuje)

Dzisiejszy, tymczasowy sposób pobrania — do zastąpienia przez generator:
`src/app/wynik/[id]/page.tsx`, funkcja `PismoSection.downloadPismo` — składa zwykły `.txt` (blob) z petitum i uzasadnienia. To jest zaślepka; generator Operatora przejmuje produkcję DOCX/PDF.

Możliwe punkty wywołania generatora:
1. **Po stronie serwera, po ukończeniu analizy** — Worker/proxy po zapisaniu wyniku woła generator, który produkuje DOCX/PDF i zapisuje (R2/dysk), a strona wyniku podaje odsyłacz do pobrania. Zalecane dla ciężkich dokumentów.
2. **Na żądanie z przycisku** — strona woła endpoint generatora, ten zwraca plik. Prostsze, ale liczy dokument przy każdym pobraniu.

Wzorzec usługi (jeśli generator ma być osobną usługą na danaco-web/danaco-data): identyczny jak `ekancelaria-przepisy-proxy` / `ekancelaria-analysis-service` — usługa na adresie tunelu, wystawiona przez nginx `location`, z podpisem albo kluczem. Mogę postawić rusztowanie usługi i wpiąć nginx, gdy dostanę generator.

## 4. Marka i pliki wzoru

Znaki: `public/logo-poziomy.svg` i katalog `design/svg/` (komplet konfiguracji). Kolory marki: zieleń `#0F3D2E`, złoto `#AE8A38`. Czcionki: Cormorant Garamond (nagłówki), Plus Jakarta Sans (tekst). Szablony dokumentu dostarcza Operator.

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — Dariusz Naharnowicz*
