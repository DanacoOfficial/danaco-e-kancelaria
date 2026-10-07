---
name: danaco-mod-zabezpieczenie
description: >-
  Warunkowy moduł M4 etapu redakcja (danaco-mod-zabezpieczenie): konstrukcja wniosku o zabezpieczenie roszczenia z art. 730[1] KPC — uprawdopodobnienie roszczenia i interes prawny oparty na faktach konkretnych, dobór sposobu z art. 747 KPC dopasowanego do sytuacji majątkowej dłużnika bez naruszenia zakazu zaspokojenia z art. 731 KPC, oraz kalkulacja opłaty z art. 69 UKSC. Zawiera worked example transformacji przesłanek vault w uzasadnienie wniosku. Aktywny warunkowo; bramki 1 i 2 krytyczne.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Zabezpieczenie roszczenia (danaco-mod-zabezpieczenie) [WARUNKOWY]

> Kontrakt: [`contracts/danaco-contract-redakcja.md`](../../../contracts/danaco-contract-redakcja.md) M4 · Learning: [`../learning/zabezpieczenie-roszczenia.md`](../learning/zabezpieczenie-roszczenia.md)

## Przynależność

Etap: `danaco-redakcja` | Sekwencja: **M4 z 6** | Bramki: **1, 2** (KRYTYCZNE) | **[WARUNKOWY]**

## Cel

Skonstruować wniosek o **zabezpieczenie roszczenia** (art. 730¹ KPC) — uprawdopodobnienie roszczenia
+ interes prawny + dobór sposobu nieprzekraczający zakazu zaspokojenia + kalkulacja opłaty.

## Warunek aktywacji

```
WARUNKOWY: okoliczności faktyczne i prawne uzasadniają wniosek o zabezpieczenie
JEŚLI NIEAKTYWNY → bramki 1, 2 (w zakresie M4) POMINIĘTE z adnotacją
```

## Metodyka — niższy standard, twarda granica

Zabezpieczenie jest narzędziem **tymczasowej ochrony** przyszłego wykonania orzeczenia. Ustawodawca
celowo obniżył standard dowodowy: roszczenie trzeba **uprawdopodobnić**, nie udowodnić — bo
zabezpieczenie ma działać szybko, zanim dłużnik wyprowadzi majątek. Jednocześnie ustawa stawia
**twardą granicę** (art. 731 KPC): zabezpieczenie NIE może zaspokoić roszczenia przed wyrokiem.
Cała sztuka M4 to **uprawdopodobnić dość, by sąd uwierzył, ale dobrać sposób, który nie przekracza
granicy zaspokojenia.**

## PRZESŁANKI (art. 730¹ KPC — OBIE łącznie)

```
1. UPRAWDOPODOBNIENIE ROSZCZENIA (niższy standard niż udowodnienie):
     "Roszczenie jest uprawdopodobnione, albowiem [fakty] wskazują na [norma + skutek]"
     — bez pełnej subsumpcji, lecz z podstawą (wiarygodny zarys, kluczowe dokumenty)
2. INTERES PRAWNY w zabezpieczeniu:
     ryzyko niewykonalności orzeczenia (majątek zagrożony) /
     ryzyko istotnego utrudnienia (dłużnik zbywa majątek)
     — fakty KONKRETNE, nie hipotetyczne obawy (np. wyciąg KRS, dane majątku, postanowienie)
```

## ZAKAZ ZASPOKOJENIA (art. 731 KPC) — granica konstytutywna

```
zabezpieczenie NIE może polegać na zaspokojeniu roszczenia
wyjątek: alimenty, renta (art. 753, 754 KPC)
weryfikacja OBLIGATORYJNA: czy wybrany sposób nie przekracza granicy
zdanie obowiązkowe w uzasadnieniu:
  "Wnioskodawca nie dąży przez zabezpieczenie do zaspokojenia roszczenia, lecz wyłącznie do
   zabezpieczenia możliwości jego wykonania."
  (bez tego zdania sąd może oddalić wniosek jako zmierzający do zaspokojenia)
```

## DOBÓR SPOSOBU (art. 747 KPC)

```
majątek pieniężny → zajęcie rachunków / wierzytelności
nieruchomości     → zakaz zbywania / hipoteka przymusowa
ruchomości        → zajęcie ruchomości / opis i oszacowanie
przedsiębiorstwo  → ustanowienie zarządcy
ZASADA: sposób dopasowany do sytuacji majątkowej dłużnika (sąd stosuje sposób odpowiedni)
```

## KALKULACJA OPŁATY (art. 69 UKSC)

```
1/4 opłaty stosunkowej od wartości roszczenia (min. 30 zł, max 2 000 zł)
wniosek razem z pozwem → brak osobnej opłaty
wniosek osobny        → per art. 69 UKSC
termin wygaśnięcia zabezpieczenia: art. 754¹ KPC (m.in. 2 tygodnie od uprawomocnienia wyroku)
```

## WORKED EXAMPLE — transformacja przesłanek z vault w uzasadnienie wniosku (przed/po)

Wniosek o zabezpieczenie również wymaga prozy: vault dostarcza fakty na uprawdopodobnienie i interes
prawny, redakcja rozpisuje je w **uzasadnienie wniosku** z obowiązkowym zdaniem art. 731 KPC. Dane
przykładowe.

### PRZED — przesłanki z vault (telegram)

```jsonc
vault.redakcja.zabezpieczenie = {
  uprawdopodobnienie: { fakty: "umowa + faktura + brak zapłaty", dowody: "umowa k.5, faktura k.14" },
  interes_prawny:    { ryzyko: "dłużnik zbywa nieruchomości", fakty_konkretne: "akt notarialny sprzedaży działki 12.06", dowody: "wydruk KW, k.22" },
  sposob:            "art. 747 pkt 2 — zakaz zbywania nieruchomości KW nr [...]",
  oplata:            { kwota: "100 zł", podstawa: "art. 69 UKSC" }
}
```

### PO — uzasadnienie wniosku o zabezpieczenie (poziom elitarny, z granicą art. 731)

> Roszczenie powoda zostało uprawdopodobnione. Z umowy łączącej strony (k. 5) oraz z faktury VAT
> nr 14/2025 (k. 14) wynika istnienie i wysokość wierzytelności, której pozwany dotychczas nie
> zaspokoił. Dla udzielenia zabezpieczenia ustawodawca nie wymaga udowodnienia roszczenia, lecz —
> stosownie do art. 730¹ § 1 k.p.c. — jedynie jego uprawdopodobnienia; przedłożone dokumenty czynią
> zadość temu, łagodniejszemu standardowi.
>
> Wnioskodawca legitymuje się również interesem prawnym w udzieleniu zabezpieczenia. Pozwany
> przystąpił do wyzbywania się składników majątku — w dniu 12 czerwca 2025 r. zbył nieruchomość
> stanowiącą działkę nr […], co wynika z odpisu księgi wieczystej (k. 22). Okoliczność ta wskazuje
> na realne ryzyko, że brak zabezpieczenia uniemożliwi lub poważnie utrudni wykonanie przyszłego
> orzeczenia, co w świetle art. 730¹ § 2 k.p.c. uzasadnia wniosek.
>
> Jako sposób zabezpieczenia wnioskodawca wskazuje zakaz zbywania i obciążania nieruchomości objętej
> księgą wieczystą nr […] (art. 747 pkt 2 k.p.c.), adekwatny do charakteru zagrożonego majątku.
> Wnioskodawca nie dąży przy tym przez zabezpieczenie do zaspokojenia roszczenia, lecz wyłącznie do
> zabezpieczenia możliwości jego przyszłego wykonania, co czyni zadość granicy z art. 731 k.p.c.

**Co zaszło:** „hipotetyczna obawa" zniknęła — interes prawny oparto na **fakcie konkretnym** (akt
sprzedaży z 12.06, pinpoint k. 22), bo sąd oddala wnioski oparte na ogólnym ryzyku. Zdanie art. 731
KPC (zakaz zaspokojenia) zostało **wpisane wprost** — jego brak to typowa przyczyna oddalenia.
Niższy standard (uprawdopodobnienie, nie udowodnienie) został nazwany i podparty przepisem, zamiast
budować pełną subsumpcję jak w roszczeniu głównym.

## Skille (bieg bazowy)

```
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

## Skille (delta) — weryfikacja per moduł

```
delta-M4: jeśli zapalnik wprowadza NOWE PRZESŁANKI zabezpieczenia (np. dłużnik zaczął zbywać
  majątek) → moduł AKTYWNY. W przeciwnym razie POMINIĘTY. Por. delta moduł warunkowy
  delta-zabezpieczenie: stages/delta/conditional-modules/danaco-mod-delta-zabezpieczenie.md
```

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-lex-szukaj` | READ | art. 730¹/731/747/753/754 KPC, art. 69 UKSC |
| `danaco-tool-lex-pakiet` | READ | orzecznictwo per sposób zabezpieczenia |
| `danaco-tool-lex-wiernosc` | READ | cytat 1:1 przepisów i orzeczeń |
| `danaco-tool-gate-audyt` | bramki 1, 2 | termin wniosku + pokrycie przesłanek |

## Dane wejściowe modułu

`vault.akta.mapa_dowodowa` (dowody na interes prawny + uprawdopodobnienie) ·
`vault.strategia` (wartość roszczenia dla opłaty) · `vault.case.terminy`.

## Dane wyjściowe modułu

```
vault.redakcja.zabezpieczenie = {
  aktywny: true,
  uprawdopodobnienie: {fakty, dowody, pinpointy},
  interes_prawny: {ryzyko, fakty_konkretne, dowody},
  sposob: "art. 747 — [wybrany]",
  granica_zaspokojenia_zachowana: true (zdanie art. 731),
  oplata: {kwota, podstawa: "art. 69 UKSC"}
}
```

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| **1** | Termin wniosku o zabezpieczenie zachowany | **POMINIĘTA** gdy M4 nieaktywny: „bramki 1,2 (M4) POMINIĘTE — brak wniosku o zabezpieczenie" |
| **2** | Uprawdopodobnienie + interes prawny mają pokrycie dowodowe + pinpoint | jw. |

## Uwagi implementacyjne

- **Zdanie art. 731 obowiązkowe** — jego brak = typowa przyczyna oddalenia wniosku.
- Sposób przekraczający granicę zaspokojenia (np. wypłata środków zamiast zajęcia) = wadliwy wniosek.
- Bramki 1, 2 w M4 dotyczą **wyłącznie wniosku o zabezpieczenie**; bramki 1, 2 całego pisma są w finale.
- Pułapka: „hipotetyczne obawy" (dłużnik *mógłby* zbyć) nie wystarczą — sąd wymaga faktów konkretnych.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
