---
name: danaco-tool-lex-artykul
description: >-
  Kontrakt API narzędzia MCP lex_artykul (RO, rodzina lex_) — pobranie dosłownego brzmienia jednostki redakcyjnej (artykułu/paragrafu) z bazy Danaco LEX, gdy znany jest numer normy. Wejście: wymagane akt i numer; w trybie sprawy dodatkowo katalog_sprawy i sygnatura (zapis LEX_TRACE, bramka 3). Wyjście: tytuł, pełny tekst, rozbicie na jednostki, wersja_od, trace_id. Brak jednostki zwraca ok:true z markerem _brak. Żaden agent nie cytuje przepisu z pamięci.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-lex-artykul — specyfikacja API

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-lex-artykul` |
| **Alias engine** | `lex_artykul` |
| **Rodzina** | LEX (`lex_`) |
| **Tryb** | RO (read-only) |
| **Priorytet (TBD-07)** | POZOSTAŁE (wymagane przed wdrożeniem etapu ratio) |
| **Idempotentność** | TAK |

---

## 1. Cel i rola metodyczna

`danaco-tool-lex-artykul` zwraca **dosłowne, kanoniczne brzmienie pojedynczej jednostki
redakcyjnej aktu prawnego** (artykuł / paragraf) z bazy Danaco LEX. To narzędzie
„precyzyjnego sięgnięcia": używasz go, gdy **znasz adres normy po numerze** (np. art. 286
KK, art. 415 KC) i potrzebujesz jej autentycznego tekstu — nie parafrazy, nie streszczenia,
lecz tekstu, który wolno **wkleić do pisma w cudzysłowie**.

### Dlaczego to jest fundament wierności prawniczej

W rozumowaniu prawniczym norma jest **przesłanką większą sylogizmu** (subsumpcja: norma →
fakt → skutek). Jeśli przesłanka większa jest zacytowana niewiernie — choćby o jeden wyraz,
choćby przez pominięcie znamienia („w celu osiągnięcia korzyści majątkowej") — cała linia
upada przy pierwszej kontroli przeciwnika lub sądu. Dlatego **żaden agent nie cytuje przepisu
z pamięci**: każdy cytat normy musi pochodzić z wywołania `lex-artykul` albo `lex-pakiet`.
To jest operacyjna realizacja inwariantu **prowenancji cytatu** (DanacoGate 3): każdy cytat =
wywołanie bazy LEX, wierność 1:1 z pinpointem.

### Miejsce w workflow

- **ratio** (`danaco-agent-ratio`, komponent `danaco-lex`) — pozyskanie brzmienia podstaw
  prawnych po ich ustaleniu; karmi kotwicę subsumpcji (element „norma").
- **case** (`danaco-agent-case`) — brzmienie norm właściwości rzeczowej/miejscowej i reżimu.
- **redakcja** (`danaco-agent-redakcja`) — wstawienie autentycznego tekstu normy do pisma.

---

## 2. Parametry wejściowe

| Parametr | Typ | Wymagalność | Opis |
|---|---|---|---|
| `akt` | string | **wymagany** | Skrót aktu w kanonie bazy: `KC`, `KPC`, `KK`, `KPK`, `KPA`, `KSH`, `Konstytucja` itd. |
| `numer` | string | **wymagany** | Numer jednostki, np. `286`, `415`, `233`. Dopuszczalny zapis z literą/§ wg konwencji bazy. |
| `katalog_sprawy` | string (ścieżka) | warunkowo | Ścieżka repo sprawy. **WYMAGANE w trybie sprawy** — wpina LEX_TRACE do `.danaco-index` (Gate 3). |
| `sygnatura` | string | warunkowo | Sygnatura sprawy. **WYMAGANE w trybie sprawy** (razem z `katalog_sprawy`). |

**Reguła brzegowa (trace):** w trybie sprawy `katalog_sprawy` + `sygnatura` są obowiązkowe.
Bez nich ślad LEX_TRACE żyje wyłącznie w pamięci procesu i **nie pokrywa cytatu** — bramka 3
nie znajdzie prowenancji. Zapytanie samodzielne (poza aktywną sprawą, np. szybkie sprawdzenie)
wywołuje się bez tych pól.

**Format wejścia:** JSON (argumenty nazwane).

---

## 3. Format wyjścia (koperta)

Wszystkie narzędzia zwracają jednolitą **kopertę**:

```json
{
  "ok": true,
  "dane": {
    "akt": "KK",
    "numer": "286",
    "tytul": "Oszustwo",
    "tekst": "§ 1. Kto, w celu osiągnięcia korzyści majątkowej, doprowadza inną osobę...",
    "jednostki": [{ "oznaczenie": "§ 1", "tekst": "..." }, { "oznaczenie": "§ 2", "tekst": "..." }],
    "wersja_od": "2024-01-01",
    "trace_id": "lex-trace-..."
  },
  "wersja": "1.0",
  "ostrzezenia": []
}
```

**Brak jednostki w bazie** — narzędzie zwraca `ok:true` z markerem pustki (nie błąd):

```json
{ "ok": true, "dane": { "_brak": true, "akt": "KK", "numer": "9999" }, "wersja": "1.0" }
```

`_brak: true` to **poprawna informacja**: „tej jednostki w bazie nie ma" ≠ „nic nie zwrócono".
Zrelacjonuj wprost (sprawdź numer/akt), nie wszczynaj diagnostyki bazy.

**Koperta błędu:**
```json
{ "ok": false, "blad": { "kod": "...", "opis": "...", "szczegoly": {} }, "wersja": "1.0" }
```

---

## 4. Błędy

| Kod | Znaczenie | Zachowanie agenta |
|---|---|---|
| `AKT_NIEZNANY` | Skrót aktu spoza kanonu bazy | Zweryfikuj skrót (KC/KPC/KK…); nie zgaduj wariantów. |
| `NUMER_PUSTY` | Brak numeru jednostki | Uzupełnij `numer`. |
| `BLAD_WEWNETRZNY` | Wyjątek silnika (szczegóły w logu serwera) | Powtórz raz to samo wywołanie; nie „naprawiaj" komendami systemu. |
| Marker `_brak` | Jednostka nieobecna (NIE błąd) | Zrelacjonuj brak; rozważ inny akt/numer. |

---

## 5. Zależności

- **LEX:** baza `lex.db` (rozpakowywana z `lex.db.xz` przy starcie silnika — `_zapewnij_lex_db`).
- **Repo:** zapis śladu do `.danaco-index` przez warstwę `lex_ze_sladem` (gdy podano `katalog_sprawy`+`sygnatura`).
- **Hub:** brak bezpośredniej.

---

## 6. Powiązany etap / komponent

- Etapy: **ratio** (główny), **case**, **redakcja**.
- Komponent: `components/ratio-group/danaco-lex`.
- Bramki: **DanacoGate 3** (prowenancja cytatu), **DanacoGate 8** (zgodność cytatu — pośrednio).

---

## 7. Uwagi metodyczne (learning)

**Kiedy `lex-artykul`, a kiedy inne narzędzie LEX:**

| Sytuacja | Narzędzie |
|---|---|
| Znam numer, chcę samo brzmienie | **`lex-artykul`** |
| Znam numer, chcę brzmienie + orzecznictwo + komentarze + linie | `lex-pakiet` |
| Nie znam numeru, mam opis zagadnienia | `lex-szukaj` |
| Chcę orzeczenia powołujące dany przepis | `lex-wzmocnij` |

**Pułapka cytatu znamion:** przy przepisach karnych cytuj **cały komplet znamion** danego
paragrafu — pominięcie znamienia („w celu", „bezprawnie") to nie skrót redakcyjny, lecz zmiana
treści normy. Subsumpcja musi adresować każde znamię osobno (kotwica 5-elementowa).

**Wzorzec rozumowania:** ustal podstawę (przez `lex-szukaj`/doktrynę) → pobierz brzmienie
(`lex-artykul`) → rozłóż na znamiona → zmapuj fakt sprawy do każdego znamienia → wskaż dowód →
wyprowadź skutek. Dopiero tak zbudowana subsumpcja przechodzi bramki ratio (3·7·8).

---

## 8. Powiązania

- [`danaco-tool-lex-pakiet`](danaco-tool-lex-pakiet.md) · [`danaco-tool-lex-szukaj`](danaco-tool-lex-szukaj.md) · [`danaco-tool-lex-wzmocnij`](danaco-tool-lex-wzmocnij.md)
- [`danaco-tool-lex-wiernosc`](danaco-tool-lex-wiernosc.md) · [`danaco-tool-lex-trace`](danaco-tool-lex-trace.md)
- Indeks: [`../_index.md`](../_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
