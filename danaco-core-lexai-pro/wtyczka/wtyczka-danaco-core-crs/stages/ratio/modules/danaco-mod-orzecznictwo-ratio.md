---
name: danaco-mod-orzecznictwo-ratio
description: >-
  Moduł wykonawczy M2 etapu ratio opisujący budowę bazy orzeczniczej dla
  każdej kotwicy subsumpcji z rankingiem siły zależnym od reżimu procesowego
  (R7) oraz mostem argumentacyjnym P5 łączącym normę z ratio decidendi
  orzeczenia. Precyzuje hierarchię autorytetów wg reżimu (cywilny,
  administracyjny, karny, konstytucyjny, konwencyjny), progi ilościowe P2,
  sposób ujawniania rozbieżności orzeczniczych oraz narzędzia, dane
  wejściowe i wyjściowe, bramki 2, 3, 7, 8 i zasady weryfikacji delta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Orzecznictwo i linie orzecznicze (ranking siły · most argumentacyjny)

## Przynależność

Etap: `danaco-ratio` | Sekwencja: **M2 z 6** | Aktywacja: **ZAWSZE**

## Cel

Zbudować bazę orzeczniczą per kotwicę subsumpcji z **rankingiem siły zależnym od reżimu
procesowego** (R7) i z **mostem argumentacyjnym** (P5: WSKAZUJE NORMĘ + POPIERA
AUTORYTETEM). Wynik: `vault.ratio.orzecznictwo[]` z `hierarchia_pozycja` per orzeczenie.

## Warunek aktywacji

ZAWSZE (po M1 — wymaga norm-kandydatów).

## Metodyka prawnicza (learning)

**Powołanie normy to dopiero połowa.** Druga połowa to **poparcie autorytetem** —
konkretne orzeczenie potwierdzające wykładnię. Nie wystarczy podać sygnatury wyroku;
trzeba powołać jego **ratio decidendi** (myśl rozstrzygającą), bo to ona, nie numer,
przekonuje sąd. To jest **most argumentacyjny** (P5):

```
MOST ARGUMENTACYJNY (P5 — dwa kroki, oba weryfikowane NIEZALEŻNIE):
   WSKAZUJE NORMĘ:      przepis + art./§/pkt + tekst + wersja temporalna (z M1)
   POPIERA AUTORYTETEM: orzeczenie SN/SA/NSA/TK/ETPC + jego RATIO DECIDENDI
   Sprzężenie z bramką 8: brak któregokolwiek kroku = FAIL.
```

**Ranking siły jest KONTEKSTOWY (R7).** Hierarchia mocy orzeczniczej zależy od **reżimu**
sprawy (czytanego z `vault.case.rezim`). Najgroźniejszy błąd: powołać SN jako *główny*
autorytet w sprawie sądowoadministracyjnej, gdzie autorytetem jest NSA.

```
R7 — RANKING SIŁY KONTEKSTOWY (przełącznik reżimu):

  CYWILNY (KPC):        uchwały SN → wyroki SN → wyroki SA → wyroki SO
                        (certyfikacja SN z art. 390 KPC nadaje moc formalną)
  ADMIN./SĄDOWOADM.     uchwały NSA → wyroki NSA → wyroki WSA
  (KPA / PPSA):         NSA > WSA;  SN = POMOCNICZY, nie główny autorytet
                        ⚠ SN jako główny autorytet w PPSA = BŁĄD AUTORYTETU
  KARNY (KPK):          uchwały SN → wyroki SN → wyroki SA → wyroki SO
                        Izba Karna/Wojskowa SN > Izba Cywilna SN (kwestie karne)
  KONSTYTUCYJNY:        TK → SN / NSA → SA
  KONWENCYJNY (EKPC):   ETPC → TK → SN / NSA

  Pole per orzeczenie: {orzeczenie, sygn., data, rezim, hierarchia_pozycja, czy_priorytetowe}
  Bramka 7: sprawdza poprawność hierarchia_pozycja per reżim.
```

**Progi (P2):** ≥3 orzeczenia per kotwica subsumpcji, **co najmniej 1 z SN/NSA/TK**; pole
`decydujące[]` (sygnatury kluczowe) wymagane. Niespełnienie → bramka 2 FAIL.

**Rozbieżności orzecznicze.** Gdy istnieją dwie linie (kontra), trzeba je *obie* ujawnić
i wskazać, która jest aktualna/silniejsza (np. zmieniona uchwałą). Ukrycie linii
przeciwnej = ryzyko obalenia na rozprawie.

## Skille (bieg bazowy)

1. Per kotwica/teza → dobór orzeczeń (`danaco-tool-lex-szukaj`, `lex-wzmocnij`).
2. Per orzeczenie → ranking: siła (R7 per reżim) + aktualność + trafność wobec stanu
   faktycznego; ustal `hierarchia_pozycja`, `czy_priorytetowe`.
3. Per orzeczenie → **most**: `{WSKAZUJE_NORMĘ: N-x, POPIERA_AUTORYTETEM: ratio decidendi}`.
4. Cytat 1:1 z weryfikacją wierności — `danaco-tool-lex-wiernosc` (pinpoint: sygn./data/
   ustęp/teza); prowenancja — `danaco-tool-lex-prowenancja-orzeczenia` (bramka 3).
5. Identyfikuj rozbieżności (dwie linie) + zbadaj aktualność (czy nie zmienione uchwałą).
6. Sprawdzenie reżimu: ⚠ jeśli reżim = PPSA, a kandydat = SN jako główny → BŁĄD AUTORYTETU.

## Skille (delta) — weryfikacja per moduł

- Czy nowe dokumenty powołują orzeczenia wymagające **odpowiedzi** lub **nowej linii**?
- Czy powołane w biegu bazowym orzeczenie nie zostało zmienione uchwałą (R9/aktualność)?
- Nowa linia kontra → `KORYGUJ` lub `UZUPEŁNIJ`; zachowaj ranking R7 per reżim.

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-lex-szukaj` | per kotwica | dobór orzeczeń per stan faktyczny |
| `danaco-tool-lex-wzmocnij` | per linia | wzmocnienie linii autorytetem |
| `danaco-tool-lex-prowenancja-orzeczenia` | per orzeczenie | bramka 3 — prowenancja |
| `danaco-tool-lex-wiernosc` | per cytat | bramka 8 — wierność cytatu 1:1 |
| `danaco-tool-gate-audyt` | `ktore=[2,3,8]` | bramki 2 (progi), 3, 8 |

## Dane wejściowe modułu

`vault.ratio.podstawy_prawne[]` (M1) · `vault.case.rezim` (przełącznik R7) ·
kotwice-szkielety / tezy wiodące (z mapy faktów).

## Dane wyjściowe modułu

`vault.ratio.orzecznictwo[]` — orzeczenia z `rezim`, `hierarchia_pozycja`,
`czy_priorytetowe`, `most{}`, `prowenancja`, `wiernosc`, `kotwica_ref`. Pole
`decydujące[]` (sygnatury kluczowe).

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| 2 (progi P2) | ≥3 orzecz./kotwicę; ≥1 SN/NSA/TK | nie (krytyczna) |
| 3 (prowenancja) | każde orzeczenie = wywołanie LEX | nie (blokująca) |
| 8 (wierność) | most P5 kompletny (norma + autorytet) | nie (wysoka) |
| 7 (spójność) | hierarchia_pozycja poprawna per reżim | sprawdzana zbiorczo w M4 |

## Uwagi implementacyjne

- `hierarchia_pozycja` nie jest globalna — liczona **w obrębie reżimu** sprawy.
- Sam numer sygnatury bez ratio decidendi = most niekompletny = bramka 8 FAIL.
- Przy dwóch liniach: oznacz aktualną jako `czy_priorytetowe=true`, drugą zachowaj jako kontra.

## Powiązania

- Poprzedni: [`danaco-mod-podstawy.md`](danaco-mod-podstawy.md) · Następny: [`danaco-mod-zgodnosc.md`](danaco-mod-zgodnosc.md)
- Learning: [`../learning/linie-orzecznicze.md`](../learning/linie-orzecznicze.md) · [`../learning/prowenancja-cytatu.md`](../learning/prowenancja-cytatu.md)
- Kontrakt: [`../../../contracts/danaco-contract-ratio.md`](../../../contracts/danaco-contract-ratio.md) (M2)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
