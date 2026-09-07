---
name: danaco-proof-contract
description: >-
  Kontrakt wywołania komponentu danaco-proof — buduje mapę dowodową i rozkład
  ciężaru dowodu w module danaco-mod-mapa-dowodowa (M6) etapu danaco-akta oraz
  hostuje silnik hipotezy obalającej wiarygodność przeciwnika (P1, BLOK B modułu
  danaco-mod-dekompozycja M4) zasilany korelacją faktów, wymagający min. 2 dowodów
  z pinpointem na hipotezę i jawnego warunku obalenia (kod E_KORELACJE_002/003).
  Zasila bramki 2 (KRYTYCZNA) i 7. Agent wykonujący: danaco-agent-akta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — `danaco-proof`

> Kontrakt wywołania komponentu (alias `contract`). Pełna metodyka: [`SKILL.md`](SKILL.md).
> Kontrakt dualny agenta etapu: [`../../../contracts/danaco-contract-akta.md`](../../../contracts/danaco-contract-akta.md).

## Identyfikator kanonalny

`danaco-proof`

## Rola

Mapa tez i dowodów + rozkład ciężaru dowodu (art. 6 KC + lex specialis +
domniemania, M6). Host silnika hipotezy obalającej wiarygodność (P1, BLOK B M4 —
`danaco-tool-korelacje`).

## Etap i moduł

Etap: `danaco-akta` · Moduł główny: `danaco-mod-mapa-dowodowa` (M6).
Host silnika: `danaco-mod-dekompozycja` (M4, BLOK B).

## Warunek aktywacji (bieg bazowy / delta)

```
bazowy : ZAWSZE — M6 (mapa) + BLOK B M4 (silnik hipotezy).
delta  : ZAWSZE — domknięcie/otwarcie luki, przesunięcie ciężaru, rewizja hipotez
         (danaco-tool-korelacje); KLASA C: dowody pominięte przez sąd → luka do zarzutu.
```

## Kontrakt I/O

**Wejście:**
```
W2_mapa_faktow (danaco-diagnostic, M3) : tezy + dowody + pinpointy
dekompozycja_narracji (M4 BLOK A)      : materiał dla silnika P1
harmonogram (M5)                       : ryzyko prekluzji per luka
vault.case                             : reżim procesowy (reguła ciężaru)
luki[] (danaco-compas)                 : sygnał luk kompletności
```

**Wyjście:**
```
mapa_dowodowa = {rezim_ciezaru, teza_dowod[], luki[], domniemania[],
                 wnioski_dowodowe[], dopuszczalnosc[]}
hipotezy_niewiarygodnosci[] = {teza, dowody_pinpoint[], sila_dowodowa,
                               warunek_obalenia, wniosek_dowodowy?}   (BLOK B, P1)
sprzecznosci[] + wzorzec_systemowy (BLOK B)
```

## Narzędzia (kontrakt wywołania)

`danaco-tool-proof` (mapa M6) · `danaco-tool-korelacje` (silnik hipotezy P1 — zaimplementowany `korelacje_silnik`) ·
`danaco-tool-lex-szukaj` (reżim ciężaru) · `danaco-tool-gate-audyt` (bramki 2, 7).

## Bramki per-modułowe

| Bramka | Warunek | POMINIĘTA |
|---|---|---|
| 2 | Każda teza ma dowód lub jawną lukę z wnioskiem; silnik P1: ≥3 sprzeczności, per hipoteza ≥2 dowody z pinpointem | NIE (KRYTYCZNA) |
| 7 | Brak tez wiszących; każda hipoteza ma warunek obalenia (spójność grafu narracji) | Wysoka — adnotacja w `danaco-log` |

## Zależności

```
WCZEŚNIEJ: danaco-diagnostic (W2 + dekompozycja BLOK A) · danaco-compas (luki) ·
           danaco-mod-harmonogram (M5, ryzyko prekluzji)
PO        : danaco-ratio (kotwica 5-elem.) · danaco-strategia (armata, R10) ·
           danaco-redakcja (petitum, wnioski dowodowe, zarzuty R3)
```

## Błędy (kody i obsługa)

| Kod | Przyczyna | Obsługa |
|---|---|---|
| `E_PROOF_001` | Reżim nieokreślony | Odmowa rozkładu ciężaru → powrót do bramki 0 |
| `E_PROOF_002` | Teza bez przypisanej strony dowodzącej | Niemożność rozkładu → alert |
| `E_PROOF_003` | Dowód bez pinpointu | Status „sporne" wymuszony → bramka 2 |
| `E_KORELACJE_001` | < 3 sprzeczności | Bramka 2 FAIL (pokrycie hipotez) |
| `E_KORELACJE_002` | Hipoteza bez warunku obalenia | Odrzucenie → bramka 7 FAIL |
| `E_KORELACJE_003` | Hipoteza z < 2 dowodami z pinpointem | Niedopuszczalna do armaty/zarzutu |
| `E_KORELACJE_004` | Łączenie niezależnych wzorców w jedną hipotezę | Odrzucenie (1 wzorzec = 1 hipoteza) |

## Zasady specyficzne

- Reguła ciężaru reżimowo-zależna (NIE domyślnie art. 6 KC).
- Każda luka przy fakcie kluczowym → obowiązkowy wniosek dowodowy (art. 248 KPC).
- Dopuszczalność środków per reżim (art. 247 KPC) — adnotacja ryzyka.
- Silnik P1: JEDEN WZORZEC = JEDNA HIPOTEZA; każda hipoteza falsyfikowalna + R3.

## Zakazy

- Rozkład ciężaru bez ustalonego reżimu.
- Hipoteza niefalsyfikowalna lub bez ≥2 dowodów z pinpointem.
- Łączenie niezależnych wzorców.
- Linia na dowodzie niedopuszczalnym bez adnotacji ryzyka.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
