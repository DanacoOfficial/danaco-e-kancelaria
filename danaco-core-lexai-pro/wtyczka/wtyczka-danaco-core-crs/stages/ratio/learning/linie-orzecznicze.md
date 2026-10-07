---
name: linie-orzecznicze
description: >-
  Dokument edukacyjny modułu M2 etapu ratio, wykładający budowę mostu argumentacyjnego (norma plus
  ratio decidendi autorytetu) oraz kontekstowy ranking orzecznictwa zależny od reżimu sprawy
  (R7): cywilny, administracyjno-sądowy, karny, konstytucyjny, konwencyjny. Omawia rangę uchwały
  wobec wyroku, postępowanie przy rozbieżnych liniach orzeczniczych, obowiązek sprawdzenia
  aktualności orzeczenia (R9), progi ilościowe (P2) oraz wzorce i kontrprzykłady doboru autorytetu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ⑤ — Linie orzecznicze (SN/SA/NSA/TK/ETPC, ranking, uchwały)

> **Dokument edukacyjny** · Etap: ratio — M2. Uczy dobierać i szeregować orzecznictwo
> *zależnie od reżimu sprawy* (R7) oraz budować most argumentacyjny (P5).

---

## 1. Most argumentacyjny — norma to dopiero połowa (P5)

Powołanie przepisu bez autorytetu jest słabe; powołanie autorytetu bez ratio decidendi
jest puste. Most łączy oba:

```
   WSKAZUJE NORMĘ:      przepis + art./§/pkt + tekst + wersja temporalna (z M1)
   POPIERA AUTORYTETEM: orzeczenie + jego RATIO DECIDENDI (myśl rozstrzygająca)
                        — NIE tylko sygnatura, lecz to, CO sąd orzekł i dlaczego
   Brak któregokolwiek kroku → most niekompletny → bramka 8 FAIL
```

> Sama sygnatura („jak w wyroku SN III CZP 12/20") nie przekonuje sądu. Przekonuje
> *przytoczona myśl* tego orzeczenia odniesiona do naszego stanu faktycznego.

---

## 2. Ranking siły jest KONTEKSTOWY — zależy od reżimu (R7)

Najgroźniejszy błąd: traktować SN jako uniwersalny najwyższy autorytet. W sprawie
sądowoadministracyjnej autorytetem jest **NSA**, nie SN.

```
   CYWILNY (KPC):        uchwały SN → wyroki SN → wyroki SA → wyroki SO
                         art. 390 KPC: SN rozstrzyga zagadnienie prawne (moc formalna)
   ADMIN./SĄDOWOADM.     uchwały NSA → wyroki NSA → wyroki WSA
   (KPA / PPSA):         NSA > WSA;  SN = POMOCNICZY
                         ⚠ SN jako GŁÓWNY autorytet w PPSA = BŁĄD AUTORYTETU
   KARNY (KPK):          uchwały SN → wyroki SN → wyroki SA → wyroki SO
                         Izba Karna/Wojskowa SN > Izba Cywilna SN (kwestie karne)
   KONSTYTUCYJNY:        TK → SN / NSA → SA
   KONWENCYJNY (EKPC):   ETPC → TK → SN / NSA
```

Pole per orzeczenie: `{orzeczenie, sygn., data, rezim, hierarchia_pozycja, czy_priorytetowe}`.
Bramka 7 weryfikuje poprawność `hierarchia_pozycja` per reżim.

---

## 3. Ranga orzeczenia — uchwała vs. wyrok

```
   UCHWAŁA (zwł. z mocą zasady prawnej) > WYROK > POSTANOWIENIE
   Uchwała SN z mocą zasady prawnej (art. 87 ustawy o SN) wiąże inne składy SN.
   Uchwała 7 sędziów / pełnego składu Izby > uchwała zwykła.
```

Uchwała rozstrzygająca rozbieżność (art. 390 KPC / art. 264 PPSA) jest najsilniejszym
autorytetem perswazyjnym — bo *celowo* ujednolica linię.

---

## 4. Rozbieżności orzecznicze (dwie linie kontra)

Gdy istnieją dwie linie:
1. Ujawnij **obie** (ukrycie przeciwnej = ryzyko obalenia na rozprawie).
2. Wskaż, która jest **aktualna/silniejsza** (np. zmieniona uchwałą — `czy_priorytetowe`).
3. Drugą zachowaj jako kontra (wejście dla strategii — DanacoContra/DanacoArmata).

---

## 5. Aktualność orzeczenia (R9)

Wyrok sprzed lat mógł zostać przełamany uchwałą lub zmianą linii. Per orzeczenie sprawdź,
czy nie zostało zmienione (R9 / `lex-aktualnosc`). Powołanie nieaktualnej tezy = błąd
analogiczny do cytowania uchylonej normy.

---

## 6. Progi (P2) i prowenancja

```
   ≥ 3 orzeczenia per kotwica subsumpcji
   ≥ 1 z poziomu SN / NSA / TK (zależnie od reżimu)
   pole decydujące[] (sygnatury kluczowe) — wymagane
   każde orzeczenie: prowenancja (bramka 3) + wierność cytatu 1:1 (bramka 8)
```

Prowenancja: patrz [`prowenancja-cytatu.md`](prowenancja-cytatu.md).

---

## 7. Wzorzec vs. kontrprzykład

| Wzorzec (dobrze) | Kontrprzykład (źle) |
|---|---|
| PPSA → uchwała NSA jako główny autorytet | PPSA → wyrok SN jako główny autorytet |
| przytoczone ratio decidendi + odniesienie do faktu | sama sygnatura „jak w III CZP 12/20" |
| obie linie ujawnione, wskazana aktualna | ukryta linia przeciwna |
| sprawdzona aktualność (nie zmienione uchwałą) | nieaktualna teza sprzed zmiany linii |

---

## Powiązania

- Moduł: [`../modules/danaco-mod-orzecznictwo-ratio.md`](../modules/danaco-mod-orzecznictwo-ratio.md)
- Learning: [`prowenancja-cytatu.md`](prowenancja-cytatu.md) · [`hierarchia-zrodel.md`](hierarchia-zrodel.md)
- Kontrakt: [`../../../contracts/danaco-contract-ratio.md`](../../../contracts/danaco-contract-ratio.md) (M2 · R7 · P5)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
