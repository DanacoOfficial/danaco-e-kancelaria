---
name: danaco-tool-sprawa-odczytaj
description: >-
  Specyfikacja API narzędzia MCP danaco-tool-sprawa-odczytaj (alias sprawa_odczytaj_
  sekcje), tryb RO, rodzina sprawa_. Zwraca zawartość pojedynczej, nazwanej sekcji z
  .danaco-index sprawy — precyzyjny odczyt punktowy artefaktu poprzedniego etapu (np.
  subsumpcje z ratio, linia_wiodaca ze strategii), w odróżnieniu od pełnej projekcji
  stanu. Wejście: katalog sprawy, sygnatura, nazwa sekcji. Brak lub pustka sekcji sygnalizuje
  lukę wymagającą uzupełnienia, nie treść zatwierdzoną.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-sprawa-odczytaj — specyfikacja API

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-sprawa-odczytaj` |
| **Alias engine** | `sprawa_odczytaj_sekcje` |
| **Rodzina** | SPRAWA (`sprawa_`) |
| **Tryb** | RO (read-only) |
| **Priorytet (TBD-07)** | WYSOKIE (odczyt sekcji — wejście etapów zależnych) |
| **Idempotentność** | TAK |

---

## 1. Cel i rola metodyczna

`danaco-tool-sprawa-odczytaj` zwraca **zawartość pojedynczej, nazwanej sekcji** z `.danaco-index`
sprawy. To **precyzyjny odczyt punktowy** — w odróżnieniu od `sprawa-projekcja`, która daje całą
mapę stanu. Używasz go, gdy etap potrzebuje **konkretnego artefaktu poprzednika** jako wejścia
(np. redakcja czyta `subsumpcje` z ratio; sad czyta `linia_wiodaca` ze strategii).

### Dlaczego punktowy odczyt jest osobnym narzędziem

Etapy są sprzężone przez **kontrakt sekcji**: wyjście jednego etapu jest wejściem następnego. Odczyt
celowany (zamiast pełnej projekcji) jest tańszy, jednoznaczny i ułatwia kontrolę **kompletności
wejścia** (bramka 7): „czy sekcja X istnieje i jest wypełniona?". Pozwala też wykryć **lukę**
(sekcja brak/pusta) zanim etap ruszy na wadliwym wejściu.

### Miejsce w workflow

- **Wszystkie etapy** — odczyt artefaktów poprzedników. **orchestrator** — przesianie sekcji do syntezy.

---

## 2. Parametry wejściowe

| Parametr | Typ | Wymagalność | Opis |
|---|---|---|---|
| `katalog_sprawy` | string | **wymagany** | Ścieżka repo sprawy. |
| `sygnatura` | string | **wymagany** | Sygnatura sprawy. |
| `nazwa` | string | **wymagany** | Nazwa (slug) sekcji do odczytu. |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta)

```json
{ "ok": true, "dane": { "sekcja": "subsumpcje", "dane": { /* zawartość sekcji */ } }, "wersja": "1.0" }
```

Sekcja nieistniejąca/pusta → `dane.dane = null` (lub `{}`). To **informacja o luce** — sprawdź, czy
poprzedni etap zapisał wynik; nie traktuj braku sekcji jak „treści pustej zatwierdzonej".

---

## 4. Błędy

| Kod | Znaczenie | Zachowanie agenta |
|---|---|---|
| `SEKCJA_NAZWA_PUSTA` | Brak `nazwa` | Uzupełnij slug sekcji. |
| `SPRAWA_NIEZNANA` | Repo niezainicjowane | Najpierw `sprawa-init`. |
| `BLAD_WEWNETRZNY` | Wyjątek silnika | Powtórz raz. |

---

## 5. Zależności

- **Repo:** odczyt z `.danaco-index`. **LEX/Hub:** brak.

---

## 6. Powiązany etap / komponent

- Etapy: **wszystkie**. Komponent: `infra-group/danaco-rejestr`. Bramka: **7** (kompletność wejścia).

---

## 7. Uwagi metodyczne (learning)

**Odczyt vs projekcja:** użyj `odczytaj`, gdy znasz nazwę potrzebnej sekcji (wejście etapu). Użyj
`projekcja`, gdy chcesz **mapę całości** (przegląd stanu, decyzja routingowa orchestratora).

**Kontrola wejścia (bramka 7):** przed startem etapu odczytaj **każdą wymaganą sekcję wejściową** i
potwierdź, że jest wypełniona. Pusta sekcja-wejście = etap startuje na luce → wynik będzie wadliwy.
Lepiej zatrzymać (FAIL bramki 7 lub powrót do poprzednika) niż produkować na pustce.

**Slug musi być kanoniczny:** odczyt po nazwie spoza kanonu zwróci `null` mimo że dane istnieją pod
inną nazwą. Trzymaj się słownika sekcji vault (sekcja 10 SPEC).

---

## 8. Powiązania

- [`danaco-tool-sprawa-zapisz`](danaco-tool-sprawa-zapisz.md) · [`danaco-tool-sprawa-projekcja`](danaco-tool-sprawa-projekcja.md)
- Indeks: [`../_index.md`](../_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
