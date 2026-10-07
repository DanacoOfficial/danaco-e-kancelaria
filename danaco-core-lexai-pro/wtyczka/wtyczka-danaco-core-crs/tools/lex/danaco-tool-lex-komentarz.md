---
name: danaco-tool-lex-komentarz
description: >-
  Kontrakt API narzędzia MCP lex_komentarz (RO, rodzina lex_) — pobranie komentarzy doktrynalnych do artykułu, wspierających wykładnię tam, gdzie tekst normy jest lakoniczny lub orzecznictwo rozbieżne. Wejście: wymagane akt i numer; w trybie sprawy dodatkowo katalog_sprawy i sygnatura (LEX_TRACE, bramka 3). Wyjście: lista obiektów autor, zrodlo, fragment, teza_doktrynalna; pusta lista to brak komentarzy w bazie — poprawna odpowiedź. Doktryna wspiera wykładnię, lecz nie wiąże sądu jak norma.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-lex-komentarz — specyfikacja API

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-lex-komentarz` |
| **Alias engine** | `lex_komentarz` |
| **Rodzina** | LEX (`lex_`) |
| **Tryb** | RO (read-only) |
| **Priorytet (TBD-07)** | POZOSTAŁE |
| **Idempotentność** | TAK |

---

## 1. Cel i rola metodyczna

`danaco-tool-lex-komentarz` zwraca **komentarze i omówienia doktrynalne** do wskazanego artykułu.
Doktryna (piśmiennictwo prawnicze) jest **pomocniczym, lecz silnym autorytetem** w argumentacji:
tam, gdzie tekst normy jest lakoniczny, a orzecznictwo rozbieżne, komentarz porządkuje wykładnię,
wskazuje sporne ujęcia i prowadzi do przeważającego stanowiska.

### Rola w moście argumentacyjnym

Filar „POPIERA AUTORYTETEM" mostu argumentacyjnego ma dwa źródła: **orzecznictwo** (`lex-wzmocnij`,
`lex-pakiet`) i **doktrynę** (`lex-komentarz`). Komentarz jest szczególnie cenny przy: pojęciach
nieostrych, wykładni celowościowej/systemowej, sporach interpretacyjnych, oraz przy budowie
kontrargumentacji (etap strategia/sad) — bo pokazuje, **jak myśli druga strona sporu doktrynalnego**.

### Miejsce w workflow

- **ratio** (`danaco-lex`) — wzbogacenie wykładni podstawy. **strategia/sad** — antycypacja stanowisk przeciwnych.
- **redakcja** — wsparcie uzasadnienia przy pojęciach nieostrych.

---

## 2. Parametry wejściowe

| Parametr | Typ | Wymagalność | Opis |
|---|---|---|---|
| `akt` | string | **wymagany** | Skrót aktu. |
| `numer` | string | **wymagany** | Numer artykułu. |
| `katalog_sprawy` | string | warunkowo | Tryb sprawy — LEX_TRACE (Gate 3). |
| `sygnatura` | string | warunkowo | Sygnatura sprawy. |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta)

```json
{
  "ok": true,
  "dane": [
    { "autor": "...", "zrodlo": "Komentarz do art. 405 KC", "fragment": "...", "teza_doktrynalna": "..." }
  ],
  "wersja": "1.0"
}
```

Wynik to **lista**. Pusta lista = brak komentarzy w bazie dla danego artykułu (poprawna odpowiedź —
nie wymyślaj doktryny). Jeśli lista zawiera wyłącznie znacznik ostrzeżenia koperty, warstwa LEX
oznaczy to jawnym markerem pustki.

---

## 4. Błędy

| Kod | Znaczenie | Zachowanie agenta |
|---|---|---|
| `AKT_NIEZNANY` | Skrót aktu spoza kanonu | Zweryfikuj skrót. |
| `NUMER_PUSTY` | Brak numeru | Uzupełnij. |
| `BLAD_WEWNETRZNY` | Wyjątek silnika | Powtórz raz. |

---

## 5. Zależności

- **LEX:** `lex.db` (warstwa komentarzy/doktryny). **Repo:** LEX_TRACE → `.danaco-index`.

---

## 6. Powiązany etap / komponent

- Etapy: **ratio** (główny), **strategia**, **sad**, **redakcja**.
- Komponent: `ratio-group/danaco-lex`. Bramki: **3** (prowenancja), **8** (pośrednio).

---

## 7. Uwagi metodyczne (learning)

**Hierarchia autorytetu:** w polskim porządku doktryna **nie wiąże** sądu (inaczej niż norma).
Powołuj ją jako **wsparcie wykładni**, nie jako samodzielną podstawę rozstrzygnięcia. Formuły:
„w doktrynie przyjmuje się…", „przeważające stanowisko piśmiennictwa…".

**Użycie adwersaryjne:** komentarz ujawniający spór doktrynalny to amunicja na **dwa fronty** —
wskazuje argument za Twoją tezą i ostrzega o argumencie przeciwnym. W etapie sad: zbuduj kontrę
na stanowisko mniejszościowe, zanim zrobi to przeciwnik.

**Pułapka aktualności:** komentarz bywa starszy niż nowsze orzecznictwo/zmiana ustawy. Skrzyżuj
z `lex-aktualnosc` (rodzina LEX) zanim oprzesz na nim kluczową tezę.

---

## 8. Powiązania

- [`danaco-tool-lex-pakiet`](danaco-tool-lex-pakiet.md) · [`danaco-tool-lex-wzmocnij`](danaco-tool-lex-wzmocnij.md) · [`danaco-tool-lex-artykul`](danaco-tool-lex-artykul.md)
- Indeks: [`../_index.md`](../_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
