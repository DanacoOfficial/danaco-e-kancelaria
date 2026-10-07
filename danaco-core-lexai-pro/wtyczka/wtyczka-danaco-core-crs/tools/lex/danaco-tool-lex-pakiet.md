---
name: danaco-tool-lex-pakiet
description: >-
  Kontrakt API narzędzia MCP lex_pakiet (RO, rodzina lex_) — pobranie w jednym wywołaniu dossier przepisu: brzmienie normy, orzecznictwo powołujące, komentarze doktrynalne, linie orzecznicze z oceną wagi. Wejście: wymagane akt i numer; w trybie sprawy katalog_sprawy i sygnatura (LEX_TRACE, bramka 3). Wyjście: obiekt przepis, listy orzecznictwo i komentarze, lista linie, trace_id. Brak przepisu zwraca przepis:null z markerem _brak_przepisu. Łączy filary mostu: normę i autorytet.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-lex-pakiet — specyfikacja API

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-lex-pakiet` |
| **Alias engine** | `lex_pakiet` |
| **Rodzina** | LEX (`lex_`) |
| **Tryb** | RO (read-only) |
| **Priorytet (TBD-07)** | POZOSTAŁE (wymagane przed wdrożeniem ratio) |
| **Idempotentność** | TAK |

---

## 1. Cel i rola metodyczna

`danaco-tool-lex-pakiet` zwraca **kompletną wiedzę o znanym przepisie w jednym wywołaniu**:
brzmienie + orzecznictwo powołujące + komentarze doktrynalne + linie orzecznicze. To narzędzie
„pełnego dossier normy": używasz go, gdy podstawa jest już ustalona i chcesz zbudować wokół niej
**całą argumentację prawną** — nie tylko zacytować, ale wesprzeć autorytetem (orzecznictwo,
doktryna) i osadzić w liniach interpretacyjnych.

### Dlaczego pakiet, a nie pojedyncze zapytania

Most argumentacyjny w Danaco ma dwa filary: **WSKAZUJE NORMĘ + POPIERA AUTORYTETEM**. Pakiet
dostarcza oba naraz, spójnie skojarzone z tym samym przepisem — co eliminuje ryzyko „cytatu
naciąganego" (orzeczenie powołane do niewłaściwej normy) i daje agentowi materiał do oceny
**siły linii** (czy orzecznictwo jest jednolite, czy rozbieżne).

### Miejsce w workflow

- **ratio** (`danaco-lex`, `danaco-orzecznictwo`) — budowa pełnej argumentacji per podstawa.
- **redakcja** — materiał do uzasadnienia pisma (norma + autorytet w jednym).
- **sad** — amunicja do obrony tezy w konfrontacji (orzecznictwo wspierające).

---

## 2. Parametry wejściowe

| Parametr | Typ | Wymagalność | Opis |
|---|---|---|---|
| `akt` | string | **wymagany** | Skrót aktu (`KC`, `KK`…). |
| `numer` | string | **wymagany** | Numer przepisu. |
| `katalog_sprawy` | string | warunkowo | **WYMAGANE w trybie sprawy** (LEX_TRACE, Gate 3). |
| `sygnatura` | string | warunkowo | **WYMAGANE w trybie sprawy**. |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta)

```json
{
  "ok": true,
  "dane": {
    "przepis": { "akt": "KC", "numer": "405", "tekst": "...", "tytul": "..." },
    "orzecznictwo": [ { "sygnatura": "III CZP 12/19", "teza": "...", "sad": "SN" } ],
    "komentarze": [ { "autor": "...", "fragment": "...", "zrodlo": "..." } ],
    "linie": [ { "kierunek": "...", "waga": "dominujaca | mniejszosciowa" } ],
    "trace_id": "lex-trace-..."
  },
  "wersja": "1.0"
}
```

**Nieistniejący przepis** — `ok:true` z `dane.przepis = null` oraz markerem `_brak_przepisu: true`.
To **potwierdzony brak**, nie błąd: model nie traktuje pustego pakietu jak regulacji.

---

## 4. Błędy

| Kod | Znaczenie | Zachowanie agenta |
|---|---|---|
| `AKT_NIEZNANY` | Skrót aktu spoza kanonu | Zweryfikuj skrót. |
| `NUMER_PUSTY` | Brak numeru | Uzupełnij. |
| `BLAD_WEWNETRZNY` | Wyjątek silnika | Powtórz raz. |
| Marker `_brak_przepisu` | Przepis nieobecny (NIE błąd) | Zrelacjonuj brak; sprawdź akt/numer. |

---

## 5. Zależności

- **LEX:** `lex.db` (przepisy + orzecznictwo + komentarze + linie). **Repo:** LEX_TRACE → `.danaco-index`.

---

## 6. Powiązany etap / komponent

- Etapy: **ratio** (główny), **redakcja**, **sad**.
- Komponenty: `ratio-group/danaco-lex`, `ratio-group/danaco-orzecznictwo`. Bramki: **3**, **8**.

---

## 7. Uwagi metodyczne (learning)

**Kiedy pakiet, a kiedy artykuł:** jeśli potrzebujesz **tylko brzmienia** (np. cytat normy do
sentencji) → `lex-artykul` (taniej, węziej). Jeśli budujesz **uzasadnienie** wymagające normy +
autorytetu → `lex-pakiet`.

**Ocena siły linii z pakietu:** jednolite, świeże, sądowo wysokie orzecznictwo (SN, uchwała 7
sędziów) = linia mocna. Rozbieżne linie = sygnał do `lex-wzmocnij` (rozszerzenie) i do ostrożnego
formułowania tezy (przygotuj kontrę na linię mniejszościową w etapie sad).

**Pułapka „cytatu naciąganego":** orzeczenie z pakietu jest skojarzone z przepisem przez bazę —
ale zanim je powołasz, sprawdź `tezę`: czy faktycznie wspiera **Twoją** tezę pisma, nie tylko
dotyczy tego przepisu. Weryfikacja: `lex-wiernosc` (bramka 8).

---

## 8. Powiązania

- [`danaco-tool-lex-artykul`](danaco-tool-lex-artykul.md) · [`danaco-tool-lex-wzmocnij`](danaco-tool-lex-wzmocnij.md) · [`danaco-tool-lex-komentarz`](danaco-tool-lex-komentarz.md) · [`danaco-tool-lex-wiernosc`](danaco-tool-lex-wiernosc.md)
- Indeks: [`../_index.md`](../_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
