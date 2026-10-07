---
name: danaco-tool-styl-waliduj
description: >-
  Kontrakt API narzędzia styl_waliduj (RO), etap redakcja, bramka 6 w wersji binarnej. Skanuje tekst pod kątem zakazanych formuł wg katalogu zwroty_i_wzorce.json: hedging (BLOK), formuły kategoryczne/osłabiające, introduktorzy, puste konkluzje (OSTRZ), listy eskalacyjne (STYL) i inne. Każda kategoria ma JEDNĄ, stałą severity dla wszystkich swoich fraz. Zwraca naruszenia z polami severity/kategoria/fraza/zamiennik/pozycja/kod (kod = STYL_<KATEGORIA>). Frazy w cudzysłowie są maskowane przed skanem.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-styl-waliduj — specyfikacja API

---

## 1. Rola i cel

Narzędzie **walidacji standardu stylistycznego pisma** — skanuje tekst pod kątem
**zakazanych formuł** osłabiających przekaz prawniczy: hedgingu (asekuranctwo: „wydaje się",
„prawdopodobnie", „można by argumentować"), introduktorów słabych, pustych konkluzji bez
oparcia normatywnego. Zwraca listę naruszeń z severity (BLOK / OSTRZ / STYL), frazą,
zamiennikiem i kodem. To **bramka 6** standardu stylistycznego w wersji binarnej (jest /
nie ma naruszeń blokujących).

### Metodyka prawnicza

Pismo procesowe to akt perswazji o określonej sile illokucyjnej. Hedging **rozbraja**
twierdzenie: „Sąd prawdopodobnie powinien uznać" sygnalizuje sądowi niepewność własnej
strony co do zasadności — osłabia to wiarygodność całej linii. Standard Danaco (czerpiący z
języka uzasadnień SN) wymaga **twierdzeń stanowczych, opartych na normie**: nie „wydaje się,
że doszło do naruszenia", lecz „doszło do naruszenia art. X, ponieważ...". Walidator
egzekwuje tę dyscyplinę maszynowo, eliminując subiektywizm oceny stylu. Kluczowa subtelność:
fraza zakazana **wewnątrz cudzysłowu** (cytat z orzeczenia/przepisu) NIE jest postawą autora
— to przytoczenie, więc maskowanie cytatów chroni przed fałszywym alarmem (W-jezyk-6).

---

## 2. Pozycja w pipeline

| Etap / komponent | Bramka | Użycie |
|---|---|---|
| `redakcja` | **6** (standard stylistyczny) | walidacja drafta przed renderem |
| `studio` | — | kontrola każdej sekcji uzasadnienia |
| `sad` | — | pośrednio: stanowczość argumentacji w konfrontacji |

---

## 3. Wejście (input)

| Parametr | Typ | Wymag. | Opis |
|---|---|---|---|
| `tekst` | string | TAK | tekst pisma (sekcja uzasadnienia, akapit, petitum) |

Format wejścia: **string**.

```json
{ "tekst": "Wydaje się, że pozwany bezsprzecznie naruszył umowę." }
```

## 4. Wyjście (koperta)

Pole `dane`. Uwaga: `kategoria` **determinuje** `severity` — jedna kategoria ma zawsze jedną
stałą severity dla wszystkich swoich fraz (w tym przykładzie „wydaje się" i „bezsprzecznie"
należą do **różnych** kategorii, stąd różne severity):

```json
{
  "liczba": 2,
  "blok": 1,
  "ostrz": 1,
  "styl": 0,
  "naruszenia": [
    { "severity": "BLOK", "kategoria": "hedging", "fraza": "wydaje się", "zamiennik": "[teza stanowcza] / rezygnacja z argumentu", "pozycja": 0, "kod": "STYL_HEDGING" },
    { "severity": "OSTRZ", "kategoria": "formuly_kategoryczne", "fraza": "bezsprzecznie", "zamiennik": "[wykaż argumentem materialnym, nie zapewnieniem]", "pozycja": 23, "kod": "STYL_FORMULY_KATEGORYCZNE" }
  ],
  "status": "FAIL"
}
```

`blok > 0` → **bramka 6 FAIL** (naruszenie blokujące). `blok == 0` → PASS (OSTRZ/STYL nie
blokują, ale są raportowane). `kod` jest jeden na całą kategorię (`STYL_<KATEGORIA>`), nie
unikalny per fraza.

---

## 5. Błędy

Narzędzie nie ma dedykowanego kodu dla pustego tekstu — to normalne, udane zachowanie, nie
błąd koperty:

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| — (brak błędu) | brak/pusty `tekst` | zwraca pustą listę naruszeń (`liczba=0`, `status` PASS) — brak tekstu = brak naruszeń, nie błąd |
| `BLAD_WEWNETRZNY` | `zwroty_i_wzorce.json` nieczytelny/uszkodzony lub inny wyjątek silnika (brak dedykowanego kodu) | eskaluj problem środowiska, powtórz raz |

---

## 6. Kontrakt I/O

- Idempotentność: **TAK**.
- Timeout: 10 000 ms.
- Retry: NIE.
- Efekty uboczne: brak (RO).

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| SW-1 | Frazy w cudzysłowie są maskowane przed skanem — cytat orzeczenia nie jest karany (W-jezyk-6). |
| SW-2 | Tylko `severity=BLOK` blokuje bramkę 6; OSTRZ/STYL to sygnały do poprawy, nie veto. |
| SW-3 | Walidator jest binarny (jest/nie ma); pełną diagnostykę metryczną daje `danaco-tool-styl-diagnozuj`. |
| SW-4 | Pusty tekst = brak naruszeń (PASS pusty), NIE błąd. |
| SW-5 | Walidator NIE ocenia mostu argumentacyjnego — to zadanie `danaco-tool-styl-most`. |

---

## 8. Zależności

- **Engine:** `styl_api.waliduj` → `danaco_styl/styl.py` (`waliduj_styl_sn`).
- **Katalog:** `zwroty_i_wzorce.json` (frazy, severity, zamienniki).
- **Bramka:** Gate 6 (standard stylistyczny) — wynik konsumowany przez `gate-audyt`.
- **LEX/Hub:** brak bezpośredniej.

---

## 9. Treść learningowa

**Wzorzec „twierdź, nie sugeruj":** zamień każde „wydaje się / prawdopodobnie / można by"
na stanowcze twierdzenie oparte na normie. Sąd ufa stronie pewnej swojej racji. Hedging to
biała flaga — sygnał, że sam wątpisz.

**Pułapka „cytat ukarany":** gdy przytaczasz orzeczenie zawierające ostrożną frazę SN,
walidator jej NIE karze (maskowanie cudzysłowów). Jeśli mimo to widzisz alarm — sprawdź, czy
cytat ma poprawne cudzysłowy. Postawa autora ≠ przytoczenie.

**Wzorzec „BLOK vs OSTRZ":** BLOK musisz usunąć przed renderem (bramka 6). OSTRZ to dług
jakościowy — zostaw świadomie tylko z uzasadnieniem (np. „prawdopodobieństwo" poparte
rachunkiem dowodowym przestaje być hedgingiem, staje się tezą).

---

## 10. Powiązania

- `./danaco-tool-styl-diagnozuj.md` — pełna diagnostyka metryczna (rygor).
- `./danaco-tool-styl-most.md` — walidacja mostu argumentacyjnego.
- `../specjalistyczne/` / `../../components/` — Gate 6 (standard stylistyczny).
- `../../stages/redakcja/` — etap konsumujący walidację.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
