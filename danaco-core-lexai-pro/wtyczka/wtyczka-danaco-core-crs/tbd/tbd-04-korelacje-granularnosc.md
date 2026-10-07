---
name: tbd-04-korelacje-granularnosc
description: >-
  Kontrakt decyzyjny priorytetu średniego wybierający oś dopasowania korelacji portfolio dla silnika danaco-korelacje (case M4): wg klienta, wg sądu, wg strony czy cross-all. Wskazuje, że oś wg strony najlepiej służy poprawce P1 (obalanie wiarygodności przez sprzeczne oświadczenia w czasie), rekomenduje domyślnie oś wg strony i wg klienta z cross-all jako opt-in, wymaga klucza tożsamości opartego o identyfikator KRS/NIP/PESEL i determinuje typ pola powiązania w TBD-02 oraz vault.case w TBD-06.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# TBD-04 — Granularność portfolio-indeksu dla `danaco-korelacje`

> **Priorytet: ŚREDNI.** Element warstwy `case`, moduł M4. Decyzja o **osi
> dopasowania** korelacji: per-klient / per-sąd / per-strona / cross-all. Determinuje
> typ pola `powiązania[]` w portfolio-indeksie (TBD-02) i kształt pola `vault.case`
> (a więc JSON Schema w TBD-06). Bez tej decyzji TBD-02 i TBD-06 są zablokowane na
> definicji typu.

---

## Problem

`danaco-korelacje` (case M4) szuka powiązań bieżącej sprawy z innymi sprawami
portfolio. Pytanie: **według jakiej osi** mają biec korelacje. Różne osie dają
różne trafienia, różne ryzyka prywatności i różny koszt obliczeniowy:

| Oś | Pyta | Mocna strona | Ryzyko |
|---|---|---|---|
| **per-klient** | inne sprawy TEGO klienta | spójność linii klienta, konflikt interesów | wąsko — pomija sprzeczności przeciwnika |
| **per-sąd / sygnatura** | sprawy w tym sądzie/sygn. | właściwość, stan wokandy, sędzia | mało materiału do P1 |
| **per-strona** | sprawy z udziałem TEJ strony (zwł. przeciwnika) | **P1 — sprzeczność wiarygodności w czasie** | dopasowanie tożsamości (false-positive) |
| **cross-all** | wszystko ze wszystkim | maksymalne pokrycie | koszt + ryzyko wycieku cross-client |

---

## Metodyka — która oś służy P1

Poprawka **P1** (silnik obalania wiarygodności) żywi się przede wszystkim osią
**per-strona**: to sprzeczne oświadczenia tej samej strony w różnych sprawach dają
materiał do podważenia wiarygodności (art. 233 § 1 KPC / art. 7 KPK). Oś
per-klient służy raczej **higienie własnej linii** i wykrywaniu konfliktu
interesów (art. 26 zd. 2 ustawy o radcach prawnych / analogicznie adwokacka).
Oś per-sąd służy logistyce procesowej (właściwość, stagnacja wokandy).

```
   Cel modułu               Optymalna oś
   ─────────────────────────────────────────
   P1 obalanie wiarygodności  →  per-strona
   spójność linii klienta     →  per-klient
   właściwość / wokanda        →  per-sąd
   pełny skan portfolio        →  cross-all (drogie, ostrożnie)
```

> **Rekomendacja kierunkowa (do decyzji właściciela):** domyślnie **per-strona +
> per-klient**, z `cross-all` jako trybem opt-in pod kontrolą polityki danych.
> Decyzja ostateczna należy do właściciela — to TBD, nie ustalenie.

### Pułapka dopasowania tożsamości

Per-strona wymaga rozstrzygnięcia, **kiedy dwie nazwy to ten sam podmiot**.
„Jan Kowalski" ≠ unikalny; spółka po zmianie nazwy/KRS = ten sam podmiot mimo
różnej nazwy. Bez progu pewności dopasowania korelacja generuje false-positive,
które w skrajnym wypadku ujawniają dane niewłaściwej osoby (RODO).

```
   "Kowalski Sp. z o.o." (KRS 0000111)  ═══ ten sam ═══  "Kowalski Group Sp. z o.o."
                                                          (KRS 0000111, po zmianie firmy)
   "Jan Kowalski" (PESEL ...A)          ─── różny ───     "Jan Kowalski" (PESEL ...B)
```

Klucz dopasowania powinien być **identyfikatorem twardym** (KRS/NIP/PESEL), nie
nazwą tekstową; nazwa = tylko podpowiedź do potwierdzenia.

---

## Wymagania

- Wybór osi/osi domyślnych + tryb opt-in dla szerszych osi.
- Klucz dopasowania tożsamości: twardy identyfikator (KRS/NIP/PESEL) + próg
  pewności dla dopasowań miękkich.
- Typ pola `powiązania[]` (TBD-02) zgodny z wybraną granularnością.
- Polityka prywatności: które osie wolno przekraczać między klientami (RODO).
- Wpływ na `vault.case` (pole korelacji) → wejście do TBD-06.

---

## Scope

```
DECYZJA:  oś(e) dopasowania { per-klient | per-sąd | per-strona | cross-all }
KLUCZ:    twardy identyfikator + próg dla miękkiego
EFEKT:    typ powiązania[] (TBD-02) + pole vault.case (TBD-06)
POLITYKA: granice cross-client (RODO / tajemnica zawodowa)
POZA ZAKRESEM: sam mechanizm dostępu (TBD-02), formalny schemat (TBD-06)
```

---

## Format docelowy

- Decyzja zapisana jako enum osi + konfiguracja progu w schemacie indeksu.
- Pole `vault.case.korelacje.os` (string enum) + `powiązania[].klucz`.

---

## Lista kontrolna decyzji

- [ ] Wybrano osie domyślne i opt-in.
- [ ] Ustalono klucz tożsamości (twardy ID) + próg dopasowania miękkiego.
- [ ] Zdefiniowano granice cross-client (RODO/tajemnica).
- [ ] Typ `powiązania[]` przekazany do TBD-02.
- [ ] Pole `vault.case` przekazane do TBD-06.

---

## Warunek zamknięcia TBD

> Decyzja o granularności podjęta i zapisana; klucz dopasowania (twardy ID + próg)
> zdefiniowany; polityka cross-client zatwierdzona (RODO/tajemnica). Typ pola
> wprowadzony do TBD-02 i TBD-06. Test na żywym portfolio: brak false-positive
> ponad ustalony próg. Akceptacja: architekt + właściciel polityki danych (IOD).

---

## Powiązania

- Indeks: [`tbd-02-portfolio-indeks.md`](tbd-02-portfolio-indeks.md)
- Schemat vault.case: [`tbd-06-vault-json-schema.md`](tbd-06-vault-json-schema.md)
- Etap: [`../stages/case/learning/korelacje-i-res-iudicata.md`](../stages/case/learning/korelacje-i-res-iudicata.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
