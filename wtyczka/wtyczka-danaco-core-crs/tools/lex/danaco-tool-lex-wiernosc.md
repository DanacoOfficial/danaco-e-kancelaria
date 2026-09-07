---
name: danaco-tool-lex-wiernosc
description: >-
  Kontrakt API narzędzia MCP lex_wiernosc_cytatu (RO, rodzina lex_) — weryfikacja wierności cytatu orzeczniczego: porównuje tezę z pisma z tezą orzeczenia, zwraca podobieństwo LSA; strażnik bramki 8 przeciw cytatowi naciąganemu. Wejście: teza_pisma i sygnatura_orzeczenia (sygnatura orzeczenia, nie sprawy — alias: sygnatura); w trybie sprawy katalog_sprawy i sygnatura_sprawy. Wyjście: teza_orzeczenia, podobienstwo, ocena (WIERNY/DO_WERYFIKACJI/NACIAGANY), prog.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-lex-wiernosc — specyfikacja API

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-lex-wiernosc` |
| **Alias engine** | `lex_wiernosc_cytatu` |
| **Rodzina** | LEX (`lex_`) |
| **Tryb** | RO (read-only) |
| **Priorytet (TBD-07)** | **BLOKUJĄCE produkcję** (prowenancja cytatu) |
| **Idempotentność** | TAK |

---

## 1. Cel i rola metodyczna

`danaco-tool-lex-wiernosc` **weryfikuje wierność cytatu względem źródła**: porównuje tezę
sformułowaną w piśmie z autentyczną tezą powoływanego orzeczenia i zwraca miarę zgodności
(cosine w przestrzeni semantycznej LSA). To **strażnik bramki 8** — wykrywa **„cytat naciągany"**:
sytuację, w której agent powołuje orzeczenie, które brzmi efektownie, ale **nie wspiera tezy
pisma** (dotyczy innego problemu, mówi co innego, albo wręcz przeciwnie).

### Dlaczego to bramka, nie ozdoba

Naciągany cytat jest najgroźniejszym błędem pisma procesowego: przeciwnik **otworzy orzeczenie**
i wykaże, że mówi ono co innego — co dyskredytuje nie jeden argument, lecz **wiarygodność całego
pisma**. Danaco egzekwuje więc twardo: każda powołana teza orzecznicza musi mieć **pokrycie
semantyczne** w autentycznej tezie. To operacyjny filar inwariantu prowenancji.

### Miejsce w workflow

- **redakcja** (`danaco-styl`, `danaco-studio`) — kontrola każdego powołania przed renderem pisma. Bramka 8.
- **ratio / sad** — sanity-check dobranego orzecznictwa zanim wejdzie do argumentacji.

---

## 2. Parametry wejściowe

> ⚠ **Uwaga semantyczna (audyt #30):** w tym narzędziu `sygnatura` oznacza **sygnaturę ORZECZENIA**,
> nie sprawy — inaczej niż w pozostałych narzędziach LEX. LEX_TRACE wpina się przez
> `katalog_sprawy` + `sygnatura_sprawy`.

| Parametr | Typ | Wymagalność | Opis |
|---|---|---|---|
| `teza_pisma` | string | **wymagany** | Teza/twierdzenie z pisma, dla którego powołujemy orzeczenie. |
| `sygnatura_orzeczenia` | string | **wymagany** (alias wsteczny: `sygnatura`) | Sygnatura **orzeczenia**, którego wierność cytatu sprawdzamy. |
| `katalog_sprawy` | string | warunkowo | Tryb sprawy — LEX_TRACE. |
| `sygnatura_sprawy` | string | warunkowo | Sygnatura **sprawy** (nie orzeczenia) — LEX_TRACE. |

**Format wejścia:** JSON. Jeśli zabraknie `sygnatura_orzeczenia` (i aliasu `sygnatura`) → błąd
twardy: narzędzie nie domyśli się, które orzeczenie weryfikować.

---

## 3. Format wyjścia (koperta)

```json
{
  "ok": true,
  "dane": {
    "sygnatura_orzeczenia": "III CZP 12/19",
    "teza_orzeczenia": "...",
    "podobienstwo": 0.83,
    "ocena": "WIERNY | DO_WERYFIKACJI | NACIAGANY",
    "prog": 0.65
  },
  "wersja": "1.0"
}
```

Interpretacja `ocena`: wysokie `podobienstwo` (≥ próg) = cytat wierny (wspiera tezę); niskie =
**naciągany** (nie powołuj bez korekty tezy lub zmiany orzeczenia).

---

## 4. Błędy

| Kod | Znaczenie | Zachowanie agenta |
|---|---|---|
| `BRAK_SYGNATURY_ORZECZENIA` | Nie podano sygnatury orzeczenia | Uzupełnij `sygnatura_orzeczenia`. |
| `NIE_ZNALEZIONO` | Orzeczenie o tej sygnaturze nieobecne (np. podano sygnaturę SPRAWY) | Sprawdź, czy podajesz sygnaturę ORZECZENIA. |
| `BLAD_WEWNETRZNY` | Wyjątek silnika | Powtórz raz. |

---

## 5. Zależności

- **LEX:** model semantyczny LSA + baza orzeczeń. **Repo:** LEX_TRACE → `.danaco-index`.

---

## 6. Powiązany etap / komponent

- Etapy: **redakcja** (główny), **ratio**, **sad**.
- Komponenty: `redakcja-group/danaco-styl`, `ratio-group/danaco-orzecznictwo`. Bramka: **8**.

---

## 7. Uwagi metodyczne (learning)

**Próg to nie wyrok:** wynik tuż poniżej progu (`DO_WERYFIKACJI`) wymaga oceny człowieka/agenta —
czasem orzeczenie wspiera tezę pośrednio (a contrario, przez analogię). Wówczas **przeformułuj
powołanie** („per analogiam", „mutatis mutandis"), nie usuwaj cytatu mechanicznie.

**Kontrprzykład naciągania:** teza pisma „wierzyciel nie musi wykazać szkody" + orzeczenie o
ciężarze dowodu winy → niskie podobieństwo: to inny element konstrukcji odpowiedzialności.
Bramka 8 słusznie blokuje.

**Sprzężenie z prowenancją:** wierność (bramka 8) działa **po** prowenancji (bramka 3 — cytat
pochodzi z bazy). Najpierw cytat musi istnieć i być wierny tekstowo (3), potem musi **pasować
do tezy** (8). Oba warunki są konieczne.

---

## 8. Powiązania

- [`danaco-tool-lex-pakiet`](danaco-tool-lex-pakiet.md) · [`danaco-tool-lex-wzmocnij`](danaco-tool-lex-wzmocnij.md) · [`danaco-tool-lex-trace`](danaco-tool-lex-trace.md)
- Indeks: [`../_index.md`](../_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
