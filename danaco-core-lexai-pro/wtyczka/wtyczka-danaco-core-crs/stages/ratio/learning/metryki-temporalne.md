---
name: metryki-temporalne
description: >-
  Dokument edukacyjny modułów M0/M1/M4 etapu ratio, wykładający zasadę tempus regit actum: prawo
  ocenia się wg brzmienia obowiązującego w chwili zdarzenia, nie chwili orzekania. Definiuje pola
  obowiązkowe metryki temporalnej dla każdej normy, sprawdzenie blokujące bramkę 0 (TEMPORALNY FAIL),
  powód propagacji reguły R1 przed budową kotwic M4, sprzężenie z R9 i rekalkulacją w delcie oraz
  przykład intertemporalny wraz z wyjątkiem dla przepisów nowelizujących nakazujących nowe brzmienie.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ⑦ — Metryki temporalne (tempus regit actum, R1)

> **Dokument edukacyjny** · Etap: ratio — M0/M1/M4. Uczy najtwardszej reguły subsumpcji:
> **prawo ocenia się wg brzmienia z chwili zdarzenia, nie chwili orzekania.**

---

## 1. Zasada: tempus regit actum

```
   TEMPUS REGIT ACTUM — czas rządzi czynnością.
   Skutki zdarzenia ocenia się wg prawa OBOWIĄZUJĄCEGO W CHWILI ZDARZENIA,
   nie wg prawa obowiązującego w chwili orzekania.
   Podstawa intertemporalna: art. XXVI–XXVII Przepisów wprowadzających KC
   (oraz przepisy intertemporalne właściwej ustawy nowelizującej).
```

Norma, która nie obowiązywała w chwili zdarzenia, **nie może** być podstawą kotwicy —
sąd odrzuci argument jako oparty na nieobowiązującym brzmieniu. To nie technikalia: to
częsta przyczyna przegrania pozornie mocnej sprawy.

---

## 2. Metryka temporalna — pola obowiązkowe per norma

```
   norma.data_wejscia_w_zycie   — od kiedy obowiązuje
   norma.data_uchylenia         — do kiedy (null jeśli nadal obowiązuje)
   norma.nowelizacje[]          — daty + opis zmian brzmienia
   prawo_intertemporalne        — co obowiązywało w chwili zdarzenia (zdarzenie.data z case)
```

Metryka jest **per norma**, nie zbiorcza dla aktu — nowelizacje bywają punktowe (zmiana
jednego paragrafu przy niezmienionym akcie).

---

## 3. Sprawdzenie temporalne (twarda bramka 0 FAIL)

```
   IF norma.data_wejscia_w_zycie > zdarzenie.data → TEMPORALNY FAIL
   IF norma.data_uchylenia       < zdarzenie.data → TEMPORALNY FAIL
   TEMPORALNY FAIL → bramka 0 FAIL → STOP etapu → orchestrator-checkpoint
```

```
        oś czasu normy:
        |————— obowiązuje —————|
        ▲                      ▲
   data_wejscia           data_uchylenia
                 ▲ zdarzenie.data            → OK (w przedziale)
   ▲ zdarzenie.data (przed wejściem)        → TEMPORALNY FAIL
                              ▲ zdarzenie.data (po uchyleniu) → TEMPORALNY FAIL
```

---

## 4. Dlaczego R1 musi poprzedzać M4 (propagacja KEYSTONE)

Błąd temporalny w normie = błąd w ogniwie NORMA kotwicy 5-elementowej = **KEYSTONE FAIL**.
Gdyby R1 wykonać *po* M4, cała subsumpcja byłaby zbudowana na potencjalnie nieobowiązującej
normie. Dlatego:

```
   M1 — sentinel-temporalny per norma (przed budową kotwic)
   M4 — sentinel-temporalny POWTÓRZONY per kotwicę (norma w ogniwie NORMA)
        kotwica z TEMPORALNY FAIL NIE wchodzi do linii wiodącej
```

---

## 5. Sprzężenie z R9 (aktualność) i deltą

- **R9 (M0)** wykrywa, że *weryfikacja* normy jest starsza niż zapalnik → RECOVERY →
  jeśli norma zmieniona, przekazuje do R1.
- **Delta:** jeśli między wersją bazową a zapalnikiem norma została znowelizowana/uchylona,
  kotwica oparta na starym brzmieniu musi zostać **przeliczona** (R9 → R1). To typowy
  powód kwalifikacji `KORYGUJ`.

---

## 6. Przykład intertemporalny

```
   Zdarzenie: 10.03.2018 (zawarcie umowy).
   Norma X znowelizowana 1.01.2020 (zaostrzenie przesłanki).
   → subsumpcja idzie pod brzmienie SPRZED 1.01.2020 (z chwili zdarzenia)
   → użycie brzmienia po nowelizacji = błąd intertemporalny
   Wyjątek: gdy przepis intertemporalny ustawy nowelizującej każe stosować nowe
            brzmienie do stosunków istniejących — wtedy stosujemy nowe (i to odnotowujemy).
```

> **Reguła:** zawsze sprawdź *przepis intertemporalny* konkretnej nowelizacji — bywa, że
> ustawodawca świadomie nakazuje stosowanie nowego brzmienia. tempus regit actum to zasada,
> nie dogmat bez wyjątków.

---

## 7. Wzorzec vs. kontrprzykład

| Wzorzec (dobrze) | Kontrprzykład (źle) |
|---|---|
| metryka temporalna per norma + sprawdzenie | „norma obowiązuje dziś, więc OK" |
| subsumpcja pod brzmienie z chwili zdarzenia | subsumpcja pod aktualne brzmienie bez R1 |
| sprawdzony przepis intertemporalny nowelizacji | zignorowana nowelizacja między zdarzeniem a orzekaniem |
| norma uchylona → usunięta z puli | norma uchylona „obniżona wagą", ale użyta |

---

## Powiązania

- Moduły: [`../modules/danaco-mod-podstawy.md`](../modules/danaco-mod-podstawy.md) · [`../modules/danaco-mod-subsumpcja.md`](../modules/danaco-mod-subsumpcja.md) · [`../modules/danaco-mod-sentinel.md`](../modules/danaco-mod-sentinel.md)
- Learning: [`sentinel-i-lex-trace.md`](sentinel-i-lex-trace.md) · [`kotwica-5-elementowa.md`](kotwica-5-elementowa.md)
- Kontrakt: [`../../../contracts/danaco-contract-ratio.md`](../../../contracts/danaco-contract-ratio.md) (R1 · bramka 0)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
