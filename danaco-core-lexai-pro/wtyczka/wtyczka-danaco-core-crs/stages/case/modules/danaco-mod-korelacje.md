---
name: danaco-mod-korelacje
description: >-
  Moduł wykonawczy M4 etapu case, dokonujący strategicznej oceny powiązań
  sprawy, nie ich inwentaryzacji. Obligatoryjnie bada blokady formalne: res
  iudicata testem trójelementowym (art. 366 KPC), litispendencję (art. 192
  pkt 1 KPC) oraz związanie oceną prawną sądu II instancji (art. 386 §6 KPC).
  Warunkowo, gdy dostępny portfolio-indeks, ocenia powiązania cross-portfolio
  jako sygnał systemowy wzmacniający lub osłabiający linię wiodącą, z jawnym
  pominięciem bramki 7 przy jego braku.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Kontekst i powiązania [P3 — OCENA, nie inwentaryzacja]

`[NOWY ⚠ TBD-02: portfolio-indeks wymagany przed pełnym uruchomieniem]`

## Przynależność

Etap: `danaco-case` | Sekwencja: **M4 z M4** | Bramka: **7 (spójność powiązań — Wysoka;
POMINIĘTA jeśli brak portfolio-indeksu)**

## Cel (P3)

Mapowanie powiązań **OCENIANE strategicznie** — nie inwentaryzacja, lecz *osąd
procesowy*. Agent nie ma „wyliczyć powiązań", lecz odpowiedzieć: **które wzmacniają, a
które osłabiają linię wiodącą i z jakim skutkiem.** Osobna kategoria: blokady formalne
(res iudicata, litispendencja) — ważniejsze niż jakakolwiek analiza merytoryczna.

## Warunek aktywacji

ZAWSZE w zakresie powiązań formalnych (res iudicata + litispendencja + 386§6).
WARUNKOWY w zakresie cross-portfolio: aktywny tylko, gdy portfolio-indeks dostępny.

---

## Metodyka (learning) — P3: dlaczego ocena, nie spis

Inwentaryzacja odpowiada na pytanie „jakie są powiązania?". Ocena (P3) odpowiada na
pytanie **„co te powiązania robią mojej linii?"**. Różnica jest fundamentalna:

```
  INWENTARYZACJA (źle):  „Sprawa X i sprawa Y dotyczą tego samego podmiotu."
  OCENA (P3, dobrze):    „W sprawie X sąd przyjął, że oświadczenie podmiotu z 2019 r.
                          było nieważne — TEN SAM wzorzec nieważności WZMACNIA naszą
                          linię, bo przeciwnik nie może twierdzić przeciwnie bez
                          popadnięcia w sprzeczność (sygnał systemowy)."
```

### A. Blokady formalne — kategoria nadrzędna

Pismo najwyższej jakości złożone w sprawie objętej powagą rzeczy osądzonej jest
**bezużyteczne** — sąd je odrzuci. Dlatego res iudicata i litispendencja badane są
OBLIGATORYJNIE, niezależnie od dostępności portfolio-indeksu.

```
RES IUDICATA (art. 366 KPC) — powaga rzeczy osądzonej
   pytanie: czy przedmiot sporu był już prawomocnie rozstrzygnięty?
   TEST TRÓJELEMENTOWY (koniunkcja):
        identyczne STRONY  ∧  identyczne ŻĄDANIE  ∧  identyczna PODSTAWA
   ocena: BLOKUJE / NIE_BLOKUJE / MOŻLIWA PRÓBA OBEJŚCIA
   eksport: {res_iudicata: {ocena, test:{strony,zadanie,podstawa}, uzasadnienie}}

LITISPENDENCJA (art. 192 pkt 1 KPC) — zawisłość sprawy
   pytanie: czy toczy się już postępowanie o to samo?
   skutek: zarzut procesowy → odrzucenie pozwu (art. 199 §1 pkt 2 KPC)
   eksport: {litispendencja: {ocena: TAK|NIE, sygn_sprawy}}

ART. 386 §6 KPC — związanie oceną prawną sądu II instancji
   pytanie: czy sąd jest związany wcześniejszą oceną prawną i wskazaniami?
   znaczenie: ogranicza pole argumentacji ratio (ogniwa już rozstrzygnięte)
   eksport: {art_386_6: {ocena, zakres_zwiazania}}
```

### B. Powiązania instancyjne

- Historia instancyjna (I / II / kasacja / WSA / NSA).
- Orzeczenia wiążące sąd (art. 386 § 6 KPC).
- Wniosek strategiczny: **które ogniwa linii wiodącej są już rozstrzygnięte lub wstępnie
  ocenione** → przekazywane do ratio jako kontekst kotwic (5-elementowych).

### C. Cross-portfolio [⚠ TBD-02] — sygnał systemowy

```
  Warunek: IF portfolio-indeks NIE JEST dostępny:
      → sekcja POMINIĘTA (bramka 7 — jawna adnotacja; NIE udaje PASS)
      → nie blokuje pipeline

  Gdy portfolio-indeks dostępny:
      → wzorce precedensów wewnętrznych (inne sprawy tego samego podmiotu)
      → powiązanie z hipotezą obalającą z akta M4: czy wzorzec sprzeczności w narracji
        przeciwnika POWTARZA się w innych sprawach podmiotu? (sygnał systemowy, P1)
      → OCENA STRATEGICZNA (nie inwentaryzacja):
          które korelacje WZMACNIAJĄ linię wiodącą — konkretne wnioski
          które OSŁABIAJĄ — ryzyko do uwzględnienia w strategii (EV)
```

Kontrprzykład (czego NIE robić): wypisać 12 spraw podmiotu bez oceny. To inwentaryzacja
— FAIL metodyki P3. Poprawnie: wskazać 2 sprawy, które tworzą wzorzec sprzeczności
użyteczny w cross-fact (P1, `danaco-tool-korelacje`), i 1, która rodzi ryzyko.

---

## Skille (bieg bazowy)

1. **Res iudicata** (art. 366 KPC) — test trójelementowy, ocena BLOKUJE/NIE_BLOKUJE/OBEJSCIE.
2. **Litispendencja** (art. 192 pkt 1 KPC) — ocena TAK/NIE + sygnatura sprawy zawisłej.
3. **Art. 386 § 6 KPC** — ocena związania oceną prawną + zakres.
4. **Historia instancyjna** — które ogniwa rozstrzygnięte/wstępnie ocenione (→ ratio).
5. **Cross-portfolio [warunkowy]** — OCENA strategiczna wzorców (wzmacnia/osłabia),
   sygnał systemowy do P1.

## Skille (delta) — weryfikacja per moduł

- Czy zapalnik tworzy nowe powiązanie (równoległa sprawa → litispendencja)? → `KORYGUJ`/`DODATKOWY`.
- Czy nowe rozstrzygnięcie (klasa C) uruchamia art. 386 § 6 (związanie na ponowne rozpoznanie)? → `KORYGUJ`.
- Czy zapalnik aktualizuje historię instancyjną? → `UZUPEŁNIJ`.

---

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-lex-szukaj` | READ | Sprawdzenie sygnatury / rejestru / norm 366·192·386 |
| `danaco-tool-sprawa-podgraf` | READ + WRITE | Węzeł grafu sprawy (powiązania) |
| `danaco-tool-korelacje` | READ [⚠ TBD-02] | Cross-fact / portfolio-indeks (gdy dostępny) |
| `danaco-tool-gate-audyt` | weryfikacja | Bramka **7** (POMINIĘTA jeśli brak portfolio-ind.) |

## Dane wejściowe modułu

```
vault.case.strony (z M1 — identyczność stron dla testu res iudicata)
vault.case.rezim_procesowy (z M2 — przedmiot/podstawa dla testu trójelementowego)
portfolio-indeks (zewnętrzny — ⚠ TBD-02, opcjonalny)
```

## Dane wyjściowe modułu

```
vault.case.powiazania {res_iudicata, litispendencja, art_386_6, historia_inst[],
                       cross_portfolio:{status, wzmacniaja[], oslabiaja[], sygnal_systemowy}}
```

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| **7** | Spójność powiązań; res iudicata + litispendencja sprawdzone obligatoryjnie | **POMINIĘTA** (jawna adnotacja) jeśli brak portfolio-indeksu — dotyczy WYŁĄCZNIE części cross-portfolio; res iudicata/litispendencja zawsze badane |

## Uwagi implementacyjne

- **⚠ TBD-02:** pełne M4 wymaga portfolio-indeksu. Bez niego część cross-portfolio =
  POMINIĘTA z jawną adnotacją (NIE symuluje PASS). Szczegóły: `../../../tbd/tbd-02-portfolio-indeks.md`.
- Ocena `BLOKUJE` res iudicata wstrzymuje kontynuację do decyzji prowadzącego.
- P1: sygnał systemowy z cross-portfolio łączy się z hipotezą obalającą wiarygodność
  przeciwnika (akta M4 → `danaco-tool-korelacje`).
- Pułapka P3: nie raportuj listy spraw — raportuj OSĄD (wzmacnia/osłabia + skutek).

---

## Powiązania

- Skill: [`../SKILL.md`](../SKILL.md) · Agent: [`../agent.md`](../agent.md)
- Poprzedni: [`danaco-mod-terminy-koszty.md`](danaco-mod-terminy-koszty.md)
- Learning: [`../learning/korelacje-i-res-iudicata.md`](../learning/korelacje-i-res-iudicata.md)
- Komponent: `../../../components/case-group/danaco-korelacje/` (TBD)
- TBD: [`../../../tbd/tbd-02-portfolio-indeks.md`](../../../tbd/tbd-02-portfolio-indeks.md) · `tbd-04-korelacje-granularnosc.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
