---
name: tbd-02-portfolio-indeks
description: >-
  Kontrakt decyzyjny priorytetu wysokiego dla portfolio-indeksu cross-case zasilającego silnik korelacji case M4 (poprawka P1 — hipoteza obalająca wiarygodność strony przez sprzeczne oświadczenia w różnych sprawach). Ustala, że dostęp biegnie wyłącznie ścieżką HUB→indeks→case, nigdy bezpośrednio przez agenta, opisuje pola indeksu (sprawa, strony, sygnatura, etap, wynik, powiązania, hash) i granicę wobec res iudicata, a także warunek zamknięcia: test bez fałszywych trafień i izolacja klientów.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# TBD-02 — `portfolio-indeks` dla `danaco-korelacje`

> **Priorytet: WYSOKI.** Element warstwy `case`, moduł M4. Indeks portfolio
> (cross-case / cross-client) **nie istnieje** — musi powstać PRZED włączeniem
> modułu korelacji. Dopóki nie istnieje, case M4 zwraca `POMINIĘTA` na bramce 7
> (jawna adnotacja, nigdy symulacja PASS).

---

## Problem

Moduł `case` M4 (`danaco-korelacje`) realizuje poprawkę **P1** — silnik hipotezy
obalającej WIARYGODNOŚĆ przeciwnika z korelacji faktów (top-priorytet audytu
repo-tree). Aby skorelować bieżącą sprawę z innymi (ten sam przeciwnik składał
sprzeczne oświadczenia w innej sprawie; ta sama sygnatura; powiązane strony),
potrzebny jest **indeks portfolio** — cross-case/cross-client katalog, z którego
case czyta sąsiednie sprawy. Taki indeks nie istnieje.

Krytyczna reguła dostępu: case **nie sięga** do innych spraw bezpośrednio przez
agenta (izolacja, bezpieczeństwo danych, brak wycieków między klientami). Dostęp
biegnie wyłącznie ścieżką **HUB → portfolio-indeks → case**. Hub jest właścicielem
agregatu; indeks jest projekcją; agent dostaje tylko to, co indeks wystawi.

---

## Metodyka prawnicza — po co korelować portfolio

Wiarygodność strony to **fakt podlegający dowodzeniu** (art. 233 § 1 KPC — swobodna
ocena dowodów; w KK — art. 7 KPK). Najsilniejszym narzędziem podważenia
wiarygodności jest **sprzeczność wewnętrzna w czasie**: ta sama osoba/podmiot
twierdzi A w sprawie X i ¬A w sprawie Y. Pojedyncza sprawa tego nie widzi —
widzi to dopiero korelacja portfolio.

```
   SPRAWA X (2023)                    SPRAWA Y (2025, bieżąca)
   pozwany: "nigdy nie     ◄──────►   pozwany: "umowa była tylko
   zawarłem umowy ustnej"   sprzeczność  ustna, pisemnej nie ma"
                                       │
                                       ▼
                          HIPOTEZA OBALAJĄCA WIARYGODNOŚĆ (P1)
                          → materiał do mostu argumentacyjnego
                          → wzmocnienie linii (model siły S, P8)
```

Granica prawna: korelacja **nie może** naruszać res iudicata ani wprowadzać
dowodu z innej sprawy w sposób niedopuszczalny procesowo. Indeks dostarcza
**trop**, nie gotowy dowód — agent musi go zweryfikować i dopuścić zgodnie z
regułami danego reżimu (np. dokument z innych akt jako dowód: art. 244–245 KPC).

> **Pułapka:** korelacja przez powierzchowne podobieństwo nazwisk/nazw =
> fałszywe trafienie i ryzyko ujawnienia niewłaściwych danych. Granularność
> dopasowania (kto = kto naprawdę) jest przedmiotem TBD-04.

---

## Wymagania

- Indeks: `id_sprawy` / `strony` / `sygnatura` / `etap` / `wynik` /
  `powiązania[]` / `hash`.
- Dostęp wyłącznie: **HUB → indeks → case** (NIE bezpośrednio przez agenta).
- Granularność dopasowania: **TBD-04** (per-klient / per-sąd / per-strona / cross-all).
- Aktualizacja: per zamknięcie sprawy / per eksport etapu (KANAŁ 2).
- Izolacja danych: indeks wystawia tylko pola dozwolone polityką dostępu klienta.

---

## Scope

```
ŹRÓDŁO:   danaco-index wszystkich spraw (agregat Hub)
PROJEKCJA: portfolio-indeks = wybrane pola (id/strony/sygn./etap/wynik/powiąz./hash)
KONSUMENT: case M4 (danaco-korelacje) via HUB
DOPASOWANIE: według granularności z TBD-04
WYJŚCIE:  lista kandydatów-korelacji → case → hipoteza P1
POZA ZAKRESEM: dopuszczenie dowodu (to ratio/redakcja), ocena res iudicata (case M-powiązania)
```

---

## Format docelowy

- Projekcja JSON zgodna ze schematem indeksu (formalizacja w TBD-06).
- Pole `powiązania[]` o granularności ustalonej w TBD-04.
- Aktualizacja transakcyjna przy `hub_outbox` (eksport etapu).

---

## Schemat dostępu (ASCII)

```
   [agent-case] ──żądanie korelacji──► [HUB] ──polityka dostępu──► [portfolio-indeks]
        ▲                                                                │
        │                                 projekcja dozwolonych pól      │
        └──────────────── kandydaci-korelacji ◄─────────────────────────┘

   AGENT NIGDY nie czyta cudzego danaco-vault. Tylko projekcja indeksu.
```

---

## Lista kontrolna implementacji

- [ ] Indeks ma wszystkie wymagane pola + `hash`.
- [ ] Dostęp wyłącznie przez Hub (agent nie ma bezpośredniej ścieżki).
- [ ] Polityka izolacji per-klient egzekwowana (brak wycieku cross-client bez zgody).
- [ ] Granularność dopasowania zgodna z decyzją TBD-04.
- [ ] Aktualizacja przy zamknięciu/eksporcie.
- [ ] case M4 z `POMINIĘTA` gdy indeks niedostępny (nie crash, nie fałszywy PASS).

---

## Warunek zamknięcia TBD

> HUB udostępnia portfolio-indeks **i** case M4 przetestowany na **żywych danych
> portfolio** (poprawne trafienia korelacji, brak fałszywych dopasowań ponad próg,
> izolacja danych potwierdzona). Granularność zgodna z zamkniętym TBD-04. Do czasu
> zamknięcia: case M4 uruchamiany z `POMINIĘTA` na bramce 7 gdy indeks niedostępny.
> Akceptacja: właściciel integracji Hub + właściciel polityki danych.

---

## Powiązania

- Etap: [`../stages/case/learning/korelacje-i-res-iudicata.md`](../stages/case/learning/korelacje-i-res-iudicata.md)
- Granularność: [`tbd-04-korelacje-granularnosc.md`](tbd-04-korelacje-granularnosc.md)
- Streszczenia (paliwo): [`tbd-01-streszczenia-impl.md`](tbd-01-streszczenia-impl.md)
- Schemat: [`tbd-06-vault-json-schema.md`](tbd-06-vault-json-schema.md), [`../vault/danaco-index-schema.md`](../vault/danaco-index-schema.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
