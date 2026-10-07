---
name: danaco-zabezpieczenie
user-invocable: false
description: >-
  Warunkowy komponent warstwy redakcyjnej (moduł M4 z 6) etapu redakcji w pipeline Danaco Core CRS, aktywny gdy okoliczności uzasadniają wniosek o zabezpieczenie roszczenia. Konstruuje wniosek z art. 730¹ KPC łącząc obie przesłanki — uprawdopodobnienie roszczenia (niższy standard niż udowodnienie) i interes prawny oparty na faktach konkretnych — dobiera sposób z art. 747 KPC nieprzekraczający zakazu zaspokojenia (art. 731 KPC) i kalkuluje opłatę. Bramki 1 i 2 (KRYTYCZNE); wynik wchodzi do M5.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-zabezpieczenie [WARUNKOWY]

> Etap: [`danaco-redakcja`](../../../stages/redakcja/SKILL.md) · Moduł: [`danaco-mod-zabezpieczenie` (M4)](../../../stages/redakcja/modules/danaco-mod-zabezpieczenie.md) · Kontrakt wywołania: [`contract.md`](./contract.md)
> Art. **730¹ KPC** (obie przesłanki) · zakaz zaspokojenia art. **731 KPC** · bramki **1, 2**.

---

## Identyfikator kanonalny

`danaco-zabezpieczenie`

Alias kanonu: `skill`. Komponent **WARUNKOWY** warstwy redakcyjnej — aktywny, gdy okoliczności
faktyczne i prawne uzasadniają wniosek o zabezpieczenie roszczenia.

---

## Rola

`danaco-zabezpieczenie` konstruuje wniosek o **zabezpieczenie roszczenia** (art. 730¹ KPC):
uprawdopodobnienie roszczenia + interes prawny + dobór sposobu nieprzekraczający zakazu zaspokojenia
+ kalkulacja opłaty.

### Rozwinięcie roli i celu (metodyka)

Zabezpieczenie jest narzędziem **tymczasowej ochrony** przyszłego wykonania orzeczenia. Ustawodawca
**celowo obniżył standard dowodowy**: roszczenie trzeba **uprawdopodobnić**, nie udowodnić — bo
zabezpieczenie ma działać szybko, zanim dłużnik wyprowadzi majątek. Jednocześnie ustawa stawia
**twardą granicę** (art. 731 KPC): zabezpieczenie NIE może zaspokoić roszczenia przed wyrokiem. Cała
sztuka M4 to **uprawdopodobnić dość, by sąd uwierzył, ale dobrać sposób, który nie przekracza granicy
zaspokojenia**.

Komponent działa więc w napięciu dwóch sił: **niższy standard** (ułatwienie dla wnioskodawcy) i
**twarda granica** (ochrona dłużnika przed przedwczesnym zaspokojeniem). Praktyczny błąd jednej ze
stron tego napięcia jest typową przyczyną oddalenia: zbyt słabe uprawdopodobnienie albo sposób
zabezpieczenia, który de facto zaspokaja roszczenie.

> **Dlaczego WARUNKOWY.** Większość pism nie zawiera wniosku o zabezpieczenie. Gdy komponent
> nieaktywny, bramki 1 i 2 **w zakresie M4** są POMINIĘTE z adnotacją (nie symulują PASS). Bramki 1
> i 2 całego pisma pozostają aktywne w finale — to dwa różne zakresy.

---

## Etap i moduł

Etap: `danaco-redakcja` | Moduł: `danaco-mod-zabezpieczenie` (**M4 z 6**) | Bramki modułowe: **1, 2**
(KRYTYCZNE, w zakresie wniosku o zabezpieczenie).

---

## Warunek aktywacji

```
WARUNKOWY: okoliczności faktyczne i prawne uzasadniają wniosek o zabezpieczenie
JEŚLI NIEAKTYWNY → bramki 1, 2 (w zakresie M4) POMINIĘTE z adnotacją
                  ("bramki 1,2 (M4) POMINIĘTE — brak wniosku o zabezpieczenie")
```

| Ścieżka | Aktywacja |
|---|---|
| **BIEG BAZOWY** | AKTYWNY, gdy uprawdopodobnienie roszczenia + interes prawny mają oparcie w faktach konkretnych |
| **DELTA** | AKTYWNY, gdy zapalnik wprowadza NOWE PRZESŁANKI (np. dłużnik zaczął zbywać majątek); por. `stages/delta/conditional-modules/danaco-mod-delta-zabezpieczenie.md` |

---

## Wywołanie

```
# Sekwencja bazowa (M4 — zabezpieczenie):
1. OCEŃ przesłanki: uprawdopodobnienie roszczenia + interes prawny (fakty konkretne)
2. danaco-tool-lex-szukaj(READ)     → art. 730¹/731/747/753/754 KPC + art. 69 UKSC
3. danaco-tool-lex-pakiet(READ)     → orzecznictwo per wybrany sposób zabezpieczenia
4. DOBIERZ sposób (art. 747) → WERYFIKUJ granicę zaspokojenia (art. 731) — zdanie obowiązkowe
5. KALKULUJ opłatę (art. 69 UKSC)
6. danaco-tool-lex-wiernosc(READ)   → cytaty 1:1 przepisów i orzeczeń
7. danaco-tool-gate-audyt(bramki 1, 2):
     bramka 1 — termin wniosku (deadline zabezpieczenia)
     bramka 2 — pokrycie: uprawdopodobnienie + interes prawny mają dowód + pinpoint
```

```
# Sekwencja delta (delta-M4):
- zapalnik wprowadza NOWE PRZESŁANKI zabezpieczenia → AKTYWNY (pełna konstrukcja)
- brak nowych przesłanek → POMINIĘTY (adnotacja)
```

---

## Wejście / Wyjście

### Wejście

| Źródło | Zawartość |
|---|---|
| `vault.akta.mapa_dowodowa` | dowody na interes prawny + uprawdopodobnienie |
| `vault.strategia` | wartość roszczenia (kalkulacja opłaty) |
| `vault.case.terminy` | deadline (bramka 1) |

### Wyjście

```
vault.redakcja.zabezpieczenie = {
  aktywny: true,
  uprawdopodobnienie: { fakty, dowody, pinpointy },
  interes_prawny: { ryzyko, fakty_konkretne, dowody },
  sposob: "art. 747 — [wybrany]",
  granica_zaspokojenia_zachowana: true,   // zdanie art. 731
  oplata: { kwota, podstawa: "art. 69 UKSC" }
}
```

### Zależności

- **Wejściowe:** `vault.akta.mapa_dowodowa`, `vault.strategia`, `vault.case.terminy`.
- **Wyjściowe:** M5 `danaco-studio` (wniosek wchodzi do petitum/uzasadnienia), bramki 1 i 2.
- **Narzędzia:** `danaco-tool-lex-szukaj`, `danaco-tool-lex-pakiet`, `danaco-tool-lex-wiernosc`,
  `danaco-tool-gate-audyt`.

---

## Przesłanki (art. 730¹ KPC — OBIE łącznie)

```
1. UPRAWDOPODOBNIENIE ROSZCZENIA (niższy standard niż udowodnienie):
     "Roszczenie jest uprawdopodobnione, albowiem [fakty] wskazują na [norma + skutek]"
     — bez pełnej subsumpcji, lecz z podstawą (wiarygodny zarys, kluczowe dokumenty)
2. INTERES PRAWNY w zabezpieczeniu:
     ryzyko niewykonalności orzeczenia (majątek zagrożony) /
     ryzyko istotnego utrudnienia (dłużnik zbywa majątek)
     — fakty KONKRETNE, nie hipotetyczne obawy (np. wyciąg KRS, dane majątku, postanowienie)
```

## Zakaz zaspokojenia (art. 731 KPC) — granica konstytutywna

```
zabezpieczenie NIE może polegać na zaspokojeniu roszczenia
wyjątek: alimenty, renta (art. 753, 754 KPC)
weryfikacja OBLIGATORYJNA: czy wybrany sposób nie przekracza granicy
zdanie obowiązkowe w uzasadnieniu:
  "Wnioskodawca nie dąży przez zabezpieczenie do zaspokojenia roszczenia, lecz wyłącznie do
   zabezpieczenia możliwości jego wykonania."
  (bez tego zdania sąd może oddalić wniosek jako zmierzający do zaspokojenia)
```

## Dobór sposobu (art. 747 KPC)

```
majątek pieniężny → zajęcie rachunków / wierzytelności
nieruchomości     → zakaz zbywania / hipoteka przymusowa
ruchomości        → zajęcie ruchomości / opis i oszacowanie
przedsiębiorstwo  → ustanowienie zarządcy
ZASADA: sposób dopasowany do sytuacji majątkowej dłużnika (sąd stosuje sposób odpowiedni)
```

## Kalkulacja opłaty (art. 69 UKSC)

```
1/4 opłaty stosunkowej od wartości roszczenia (min. 30 zł, max 2 000 zł)
wniosek razem z pozwem → brak osobnej opłaty
wniosek osobny        → per art. 69 UKSC
termin wygaśnięcia zabezpieczenia: art. 754¹ KPC (m.in. 2 tygodnie od uprawomocnienia wyroku)
```

---

## Metodyka (learning) — jak myśleć jak autor wniosku o zabezpieczenie

### Wzorzec rozumowania (uprawdopodobnić + nie zaspokoić)

```
cel:    zabezpieczyć 200 000 zł roszczenia, dłużnik zbywa nieruchomości
        ↓
1. UPRAWDOPODOBNIENIE: "Roszczenie uprawdopodobnione — faktura k.14 + uznanie długu k.21
   wskazują na istnienie wymagalnej wierzytelności (art. 471 KC)."
2. INTERES PRAWNY:     "Dłużnik w ostatnim miesiącu zbył dwie nieruchomości (KW nr [...]) —
   istnieje realne ryzyko niewykonalności wyroku." (fakt konkretny, nie obawa)
3. SPOSÓB (art. 747):  "zakaz zbywania i obciążania nieruchomości KW nr [...]"
4. GRANICA (art. 731): "Wnioskodawca nie dąży do zaspokojenia, lecz do zabezpieczenia możliwości
   wykonania." — sposób (zakaz zbywania) NIE zaspokaja, tylko zachowuje stan.
5. OPŁATA (art. 69 UKSC): 1/4 opłaty stosunkowej, max 2 000 zł.
```

### Kontrprzykład (czego NIE robić)

> Sposób: „nakazanie dłużnikowi wypłaty 200 000 zł na rachunek wnioskodawcy". — **to zaspokojenie, nie
> zabezpieczenie**: przekracza granicę art. 731 KPC. Wniosek zostanie oddalony jako zmierzający do
> zaspokojenia. Poprawny sposób zachowuje majątek (zajęcie/zakaz zbywania), nie przekazuje go
> wnioskodawcy.

### Pułapki

- **Hipotetyczne obawy** („dłużnik *mógłby* zbyć majątek") nie wystarczą — sąd wymaga faktów
  konkretnych (wyciąg KRS, dane majątku, postanowienie).
- **Brak zdania art. 731** — typowa przyczyna oddalenia; zdanie jest obligatoryjne.
- **Sposób przekraczający granicę zaspokojenia** (wypłata zamiast zajęcia) = wadliwy wniosek.

---

## Zasady specyficzne

1. **Obie przesłanki łącznie** (art. 730¹) — uprawdopodobnienie ORAZ interes prawny; brak jednej =
   wniosek niezasadny.
2. **Zdanie art. 731 obowiązkowe** — jego brak to typowa przyczyna oddalenia.
3. **Bramki 1, 2 w M4 dotyczą wyłącznie wniosku o zabezpieczenie**; bramki 1, 2 całego pisma są w
   finale — dwa różne zakresy.
4. **Niższy standard** (uprawdopodobnienie ≠ udowodnienie) — nie wymagać pełnej subsumpcji, lecz
   wiarygodnego zarysu z kluczowymi dokumentami.
5. **Fakty konkretne na interes prawny** — nie hipotetyczne obawy.

---

## Powiązania

- Moduł: [`../../../stages/redakcja/modules/danaco-mod-zabezpieczenie.md`](../../../stages/redakcja/modules/danaco-mod-zabezpieczenie.md)
- Etap: [`../../../stages/redakcja/SKILL.md`](../../../stages/redakcja/SKILL.md)
- Kontrakt etapu: [`../../../contracts/danaco-contract-redakcja.md`](../../../contracts/danaco-contract-redakcja.md) (M4)
- Wariant delta: [`../../../stages/delta/conditional-modules/danaco-mod-delta-zabezpieczenie.md`](../../../stages/delta/conditional-modules/danaco-mod-delta-zabezpieczenie.md)
- Komponent scalający: [`../danaco-studio/SKILL.md`](../danaco-studio/SKILL.md)
- Kontrakt wywołania: [`contract.md`](./contract.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
