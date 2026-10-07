---
name: danaco-mod-inicjacja
description: >-
  Moduł wykonawczy M1 etapu case, otwierający sprawę: ewidencja stron (powód,
  pozwany, interwenient uboczny, organ, pełnomocnicy) z pełnymi danymi
  identyfikacyjnymi i oceną zdolności sądowej oraz procesowej (art. 64–65 KPC,
  art. 33¹ KC), przypisanie sygnatury i sądu, inicjacja plików prawdy
  vault/index/log z obligatoryjnymi metadanymi oraz nadanie sumy kontrolnej
  SHA-256 każdemu dokumentowi wejściowemu jako kotwicy integralności łańcucha
  dowodowego (R3).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Inicjacja sprawy i rejestru

## Przynależność

Etap: `danaco-case` | Sekwencja: **M1 z M4** | Bramka per-modułowa: — (brak — dane
wyjściowe dopiero powstają, nic do weryfikacji)

## Cel

Otwarcie sprawy: ewidencja stron z pełnymi danymi identyfikacyjnymi, przypisanie
sygnatury i sądu, oraz **inicjacja plików prawdy** (vault/index/log) z obligatoryjnymi
metadanymi. To fundament, do którego odnosi się każda kolejna operacja systemu.

## Warunek aktywacji

ZAWSZE (bieg bazowy). W delta: weryfikacja danych ewidencyjnych (KROK 0 → patrz sekcja delta).

---

## Metodyka (learning) — dlaczego ewidencja jest aktem prawnym, nie techniką

Prawidłowe oznaczenie stron nie jest formalnością. **Błąd w oznaczeniu strony** rodzi
skutki procesowe: brak zdolności sądowej (art. 64 KPC) lub procesowej (art. 65 KPC)
prowadzi do zawieszenia, a nieusunięcie braku — do odrzucenia pozwu. Oznaczenie
pozwanego niewłaściwie zindywidualizowanego uniemożliwia doręczenie i prowadzi do
zawieszenia z urzędu (art. 177 § 1 pkt 6 KPC).

Trzy kategorie podmiotów, które agent musi rozróżnić (art. 64 § 1¹ KPC, art. 33¹ KC):

```
  OSOBA FIZYCZNA      → pełne dane: imię, nazwisko, PESEL, adres
                        zdolność procesowa: pełna od 18 r.ż. (art. 65 §1 KPC);
                        ograniczona/brak → przedstawiciel ustawowy
  OSOBA PRAWNA        → nazwa, KRS, NIP, adres siedziby; reprezentacja wg KRS
  UŁOMNA OSOBA PRAWNA → jednostka organizacyjna bez osobowości, której ustawa
                        przyznaje zdolność prawną (art. 33¹ KC: spółki osobowe,
                        wspólnota mieszkaniowa) — ma zdolność sądową
```

**Interwenient uboczny** (art. 76 KPC): podmiot z interesem prawnym we wpadnięciu
jednej ze stron — agent ewidencjonuje go z podstawą interwencji.

**Po co hash dokumentów (R3 PINPOINT-ADWERSARYJNY):** każdy dokument wejściowy
otrzymuje sumę SHA-256 w `danaco-index`. To nie biurokracja — to **kotwica
integralności**: gdy ratio cytuje fakt z pinpointem „k. 14 umowy", system może
zweryfikować, że dokument źródłowy nie został podmieniony między etapami. Bez tego
łańcuch dowodowy jest niefalsyfikowalny.

---

## Skille (bieg bazowy)

1. **Identyfikacja stron** z pełnymi danymi: powód / pozwany / interwenient uboczny
   (art. 76 KPC) / organ / pełnomocnicy — nazwa + adres + NIP + KRS (osoby prawne) /
   PESEL (osoby fizyczne).
2. **Ocena zdolności sądowej i procesowej** każdej strony (art. 64–65 KPC) — flaga, gdy
   strona wymaga przedstawiciela ustawowego lub kuratora.
3. **Oznaczenie rodzaju i trybu** wstępnie (pełne ustalenie w M2): cywilny /
   administracyjny / karny / wyspecjalizowany.
4. **Przypisanie sygnatury** + sąd + data wszczęcia + instancja (I / II / kasacyjna /
   WSA / NSA) — o ile sprawa już zawisła; przy piśmie inicjującym sygnatura `null`.
5. **Inicjacja struktury vault/index/log** z metadanymi (timestamp, agent, hash).
6. **Ewidencja dokumentów wejściowych** w `danaco-index`: nazwa + data + typ + treść
   kluczowa + hash SHA-256 (każdy dokument = jeden wpis indeksu).

## Skille (delta) — weryfikacja per moduł

- Czy nowe okoliczności wymagają aktualizacji stron / reprezentacji / sygnatur /
  przedmiotu sporu? (np. zmiana pełnomocnika, przekształcenie podmiotu, następstwo
  procesowe — art. 174 i n. KPC).
- Czy doszły nowe dokumenty wejściowe? → nowe wpisy index z hashem.
- Wynik: `UTRZYMAJ` (bez zmian) / `KORYGUJ` (zmiana danych) / `UZUPEŁNIJ` (nowy dokument).

---

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-sprawa-init` | WRITE (jednorazowy, bieg bazowy) | Inicjacja repo i struktury plików prawdy (vault/index/log) |
| `danaco-tool-sprawa-zapisz` | WRITE | Zapis danych ewidencyjnych do `vault.case.strony` i `.sygnatura` |
| `danaco-tool-hash` | READ + weryfikacja | Sumy kontrolne SHA-256 dokumentów wejściowych |

## Dane wejściowe modułu

```
Z promptu orchestratora: dane stron · rodzaj sprawy · cel procesowy · akta wejściowe (ścieżki VPS)
Z VPS: vault/index/log puste (nowa sprawa) lub odczytywane (wznowienie)
```

## Dane wyjściowe modułu

```
vault.case.strony      [{rola, nazwa, adres, nip|pesel, krs, pełnomocnik, zdolnosc_procesowa}]
vault.case.sygnatura   {sąd, sygnatura, instancja, data_wszczecia}
vault.case.meta        {timestamp, agent, wywołanie, hash}
danaco-index           [{id_dokumentu, nazwa, data, typ, hash, status: nowy}]  (per dokument)
```

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| — | Brak bramki na M1 — dane dopiero powstają, weryfikacja w M2–M4 | nie dotyczy |

## Uwagi implementacyjne

- `danaco-tool-sprawa-init` wywoływany **wyłącznie raz** per sprawa (bieg bazowy). W delta
  pliki prawdy istnieją — NIE re-inicjować.
- Przy piśmie inicjującym (jeszcze niezawisłym) sygnatura = `null`; uzupełniana w delta
  klasy C po nadaniu sygnatury przez sąd.
- Pułapka: następstwo procesowe (śmierć strony, przekształcenie spółki) w delta to
  `KORYGUJ` strony, NIE nowa sprawa — chyba że powstaje równoległy byt (`DODATKOWY`).

---

## Powiązania

- Skill: [`../SKILL.md`](../SKILL.md) · Agent: [`../agent.md`](../agent.md)
- Następny moduł: [`danaco-mod-wlasciwosc.md`](danaco-mod-wlasciwosc.md)
- Learning: [`../learning/case-overview.md`](../learning/case-overview.md)
- Schemat: [`../vault-schema.md`](../vault-schema.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
