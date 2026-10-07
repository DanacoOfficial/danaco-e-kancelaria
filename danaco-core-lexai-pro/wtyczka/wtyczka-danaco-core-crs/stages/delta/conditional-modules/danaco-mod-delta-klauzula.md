---
name: danaco-mod-delta-klauzula
description: >-
  Warunkowy moduł delty służący uzyskaniu tytułu wykonawczego przez nadanie
  klauzuli wykonalności prawomocnemu lub natychmiast wykonalnemu orzeczeniu,
  jako warunek wszczęcia egzekucji. Obejmuje weryfikację prawomocności lub
  rygoru natychmiastowej wykonalności (art. 333 KPC), sporządzenie wniosku o
  klauzulę (art. 776, 781, 782 KPC), kalkulację opłaty stałej od wniosku oraz
  warunkowe rozszerzenie klauzuli przeciwko małżonkowi dłużnika lub jego
  następcy (art. 787, 788 KPC). Poprzedza moduł egzekucji.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — danaco-mod-delta-klauzula

> Powiązania: [`README.md`](README.md) · [`danaco-mod-delta-egzekucja.md`](danaco-mod-delta-egzekucja.md) · [`../SKILL.md`](../SKILL.md)

## Przynależność
Etap: danaco-delta (moduł warunkowy) | Kategoria: OSOBNA (nie część re-runu) | Sekwencja: poprzedza egzekucję

## Cel
Uzyskanie tytułu wykonawczego — nadanie klauzuli wykonalności prawomocnemu (lub natychmiast wykonalnemu)
orzeczeniu, jako warunek wszczęcia egzekucji.

## Warunek aktywacji
```
IF wyrok.prawomocny = TRUE        (lub: rygor natychmiastowej wykonalności — art. 333 KPC)
   AND tytul_wykonawczy.istnieje = FALSE
THEN run danaco-mod-delta-klauzula
```
WARUNKOWY — punktowy if/then; biegnie niezależnie od ewentualnego re-runu.

## Skille (bieg bazowy)
— (moduł delta-only)

## Skille (delta) — czynności punktowe
```
1. Weryfikacja PRAWOMOCNOŚCI orzeczenia (lub rygoru natychmiastowej wykonalności — art. 333 KPC).
2. Sporządzenie WNIOSKU o nadanie klauzuli wykonalności (art. 776, 781, 782 KPC).
3. Kalkulacja OPŁATY od wniosku o klauzulę: art. 71 pkt 1 u.k.s.c. (opłata stała).
4. Ustalenie TRYBU doręczenia tytułu wykonawczego wnioskodawcy.
5. (Warunkowo) klauzula przeciwko MAŁŻONKOWI dłużnika (art. 787 KPC) lub następcy (art. 788 KPC).
```

## Narzędzia
| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| danaco-tool-lex-pakiet | {akt:"KPC", art:"776,781,782,787,788,333"} | brzmienie 1:1 (bramka 3) |
| danaco-tool-koszty-oplata-cywilna | {typ:"klauzula", podstawa:"art.71 u.k.s.c."} | opłata od wniosku |
| danaco-tool-studio-draft | {typ:"wniosek_klauzula"} | redakcja wniosku |

## Dane wejściowe modułu
```
vault.case (sygn., sąd, strony) · vault.redakcja (orzeczenie) · status_prawomocnosci
```

## Dane wyjściowe modułu
```
danaco-agent-vault-delta: sekcja delta-mod-klauzula
  { wniosek_klauzula, oplata: {kwota:"art.71 u.k.s.c.", podstawa}, tryb_doreczenia, rozszerzenie_787_788? }
PDF (KANAŁ 1): wniosek o nadanie klauzuli wykonalności
```

## Bramki per-modułowe
| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| 0 reżim | właściwy sąd nadający klauzulę | nie do pominięcia |
| 3 prowenancja | art. 776 i n. KPC cytowane 1:1 z LEX | KRYTYCZNA |

## Uwagi implementacyjne
- Klauzula to **brama** do egzekucji — po jej uzyskaniu naturalna kontynuacja: `danaco-mod-delta-egzekucja`.
- Prawomocność weryfikuj z akt (data uprawomocnienia, brak środków zaskarżenia) — nie z domysłu.
- Rygor natychmiastowej wykonalności (art. 333 KPC) umożliwia klauzulę przed prawomocnością — sprawdź podstawę.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
