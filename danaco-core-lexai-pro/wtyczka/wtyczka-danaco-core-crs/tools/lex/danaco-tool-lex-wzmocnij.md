---
name: danaco-tool-lex-wzmocnij
description: >-
  Kontrakt API narzędzia MCP lex_wzmocnij (RO, rodzina lex_) — pobranie orzeczeń powołujących dany przepis, wzmacniających linię argumentacyjną autorytetem judykatury i pozwalających ocenić jednolitość linii orzeczniczej. Wejście: wymagane akt i numer, opcjonalne limit (domyślnie 20) i paragraf (zawężenie); w trybie sprawy katalog_sprawy i sygnatura (LEX_TRACE, bramka 3). Wyjście: lista orzeczeń z sygnatura, sad, data, teza, powoluje; brak wyników daje marker _brak_orzecznictwa.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-lex-wzmocnij — specyfikacja API

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-lex-wzmocnij` |
| **Alias engine** | `lex_wzmocnij` |
| **Rodzina** | LEX (`lex_`) |
| **Tryb** | RO (read-only) |
| **Priorytet (TBD-07)** | POZOSTAŁE |
| **Idempotentność** | TAK |

---

## 1. Cel i rola metodyczna

`danaco-tool-lex-wzmocnij` zwraca **orzeczenia powołujące dany przepis** (cross-reference): od
normy do orzecznictwa, które ją interpretuje i stosuje. To narzędzie **wzmacniania linii** — gdy
podstawa jest ustalona, a chcesz **podeprzeć ją autorytetem** (filar mostu: POPIERA AUTORYTETEM)
albo ocenić, czy linia orzecznicza wokół przepisu jest jednolita, czy rozbieżna.

### Dlaczego osobne narzędzie obok pakietu

`lex-pakiet` daje przekrojowe dossier; `lex-wzmocnij` celuje **wąsko w orzecznictwo** i pozwala
zawęzić do konkretnego **paragrafu** przepisu (`paragraf`) — co jest kluczowe przy przepisach
wieloparagrafowych, gdzie orzecznictwo do § 1 i § 2 mówi o czym innym. Daje też kontrolę `limit`
do skanu szerokiego (rozpoznanie linii) lub wąskiego (3–5 najmocniejszych do pisma).

### Miejsce w workflow

- **ratio** (`danaco-orzecznictwo`) — budowa filaru autorytetu. **strategia/sad** — amunicja per kontrargument.
- **redakcja** — dobór orzeczeń do uzasadnienia.

---

## 2. Parametry wejściowe

| Parametr | Typ | Wymagalność | Opis |
|---|---|---|---|
| `akt` | string | **wymagany** | Skrót aktu. |
| `numer` | string | **wymagany** | Numer przepisu. |
| `limit` | int | opcjonalny | Maks. liczba orzeczeń (domyślnie `20`). |
| `paragraf` | string | opcjonalny | Zawężenie do orzeczeń powołujących konkretny § (audyt #50). |
| `katalog_sprawy` | string | warunkowo | Tryb sprawy — LEX_TRACE (Gate 3). |
| `sygnatura` | string | warunkowo | Sygnatura sprawy. |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta)

```json
{
  "ok": true,
  "dane": [
    { "sygnatura": "III CZP 12/19", "sad": "SN", "data": "2019-...", "teza": "...", "powoluje": "art. 405 KC" }
  ],
  "wersja": "1.0"
}
```

Wynik to **lista**. Brak orzecznictwa → lista z markerem `_brak_orzecznictwa: true` (poprawna
odpowiedź: baza nie ma orzeczeń do przepisu — nie wymyślaj sygnatur).

---

## 4. Błędy

| Kod | Znaczenie | Zachowanie agenta |
|---|---|---|
| `AKT_NIEZNANY` | Skrót aktu spoza kanonu | Zweryfikuj skrót. |
| `NUMER_PUSTY` | Brak numeru | Uzupełnij. |
| `BLAD_WEWNETRZNY` | Wyjątek silnika | Powtórz raz. |
| Marker `_brak_orzecznictwa` | Brak orzeczeń (NIE błąd) | Zrelacjonuj brak; oprzyj linię na normie+doktrynie. |

---

## 5. Zależności

- **LEX:** `lex.db` (relacja przepis↔orzecznictwo). **Repo:** LEX_TRACE → `.danaco-index`.

---

## 6. Powiązany etap / komponent

- Etapy: **ratio** (główny), **strategia**, **sad**, **redakcja**.
- Komponent: `ratio-group/danaco-orzecznictwo`. Bramki: **3**, **8**.

---

## 7. Uwagi metodyczne (learning)

**Ocena jednolitości linii:** pobierz szeroko (`limit` 20) → zgrupuj tezy. Jednolite, świeże,
wysokie (SN, uchwały) = linia mocna (wysoki wkład do formuły siły S = 0.4·min + 0.6·EV).
Rozbieżne = przygotuj kontrę na linię przeciwną w etapie sad.

**Zawężenie paragrafem:** przy art. wieloparagrafowych ZAWSZE podaj `paragraf` — inaczej zmieszasz
orzecznictwo do różnych norm w tym samym artykule (klasyczny błąd cytatu).

**Wzmocnij vs wiernosc:** `wzmocnij` **znajduje** orzeczenia do przepisu; `wiernosc` **sprawdza**,
czy wybrane orzeczenie wspiera Twoją konkretną tezę. Najpierw wzmocnij (kandydaci), potem wiernosc
(filtr bramki 8).

---

## 8. Powiązania

- [`danaco-tool-lex-pakiet`](danaco-tool-lex-pakiet.md) · [`danaco-tool-lex-wiernosc`](danaco-tool-lex-wiernosc.md) · [`danaco-tool-lex-komentarz`](danaco-tool-lex-komentarz.md)
- Indeks: [`../_index.md`](../_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
