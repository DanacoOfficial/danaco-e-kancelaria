---
name: danaco-mod-delta-zabezpieczenie
description: >-
  Specyfikacja modułu warunkowego delty przygotowującego wniosek o zabezpieczenie roszczenia, gdy
  zmiana okoliczności w sprawie tworzy nowe przesłanki z art. 730(1) KPC. Opisuje test przesłanek
  (uprawdopodobnienie roszczenia, interes prawny), dobór sposobu zabezpieczenia dla roszczeń pieniężnych
  i niepieniężnych, test proporcjonalności, kalkulację opłaty z u.k.s.c. i redakcję wniosku. Zawiera
  warunek aktywacji if/then, narzędzia (lex-pakiet, koszty-oplata-cywilna, studio-draft) oraz bramki 2 i 3.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — danaco-mod-delta-zabezpieczenie

> Powiązania: [`README.md`](README.md) · [`danaco-mod-delta-incydent.md`](danaco-mod-delta-incydent.md) · [`../SKILL.md`](../SKILL.md)

## Przynależność
Etap: danaco-delta (moduł warunkowy) | Kategoria: OSOBNA (nie część re-runu) | Sekwencja: niezależna

## Cel
Przygotowanie wniosku o udzielenie zabezpieczenia roszczenia, gdy zmiana okoliczności tworzy nowe
przesłanki — uprawdopodobnienie roszczenia oraz interesu prawnego w udzieleniu zabezpieczenia.

## Warunek aktywacji
```
IF zmiana_okolicznosci = TRUE
   AND nowe_przeslanki_zabezpieczenia = TRUE
THEN run danaco-mod-delta-zabezpieczenie
```
WARUNKOWY — punktowy if/then; biegnie niezależnie od re-runu.

## Skille (bieg bazowy)
— (moduł delta-only)

## Skille (delta) — czynności punktowe
```
1. Test PRZESŁANEK (art. 730¹ §1 KPC):
   (a) UPRAWDOPODOBNIENIE roszczenia (nie udowodnienie — niższy standard).
   (b) INTERES PRAWNY w udzieleniu zabezpieczenia (art. 730¹ §2 KPC — brak zabezpieczenia
       uniemożliwi/utrudni wykonanie orzeczenia lub osiągnięcie celu postępowania).
2. DOBÓR sposobu zabezpieczenia:
   roszczenia pieniężne (art. 747 KPC: zajęcie, zakaz zbywania, hipoteka przymusowa, zarząd) /
   roszczenia niepieniężne (art. 755 KPC: unormowanie praw, zakaz, wpis ostrzeżenia).
3. Test PROPORCJONALNOŚCI (art. 730¹ §3 KPC — nieobciążanie obowiązanego ponad potrzebę).
4. Kalkulacja OPŁATY (art. 69 u.k.s.c. — wniosek o zabezpieczenie).
5. Redakcja WNIOSKU + (gdy potrzeba) wniosek o zabezpieczenie przed wszczęciem (art. 730 §2 KPC, termin).
```

## Narzędzia
| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| danaco-tool-lex-pakiet | {akt:"KPC", art:"730,730¹,747,755"} | brzmienie 1:1 (bramka 3) |
| danaco-tool-koszty-oplata-cywilna | {typ:"zabezpieczenie", podstawa:"art.69 u.k.s.c."} | opłata |
| danaco-tool-studio-draft | {typ:"wniosek_zabezpieczenie"} | redakcja wniosku |

## Dane wejściowe modułu
```
vault.ratio (podstawa roszczenia) · vault.akta (dowody uprawdopodabniające) · nowe_okolicznosci
```

## Dane wyjściowe modułu
```
danaco-agent-vault-delta: sekcja delta-mod-zabezpieczenie
  { przeslanki: {uprawdopodobnienie, interes_prawny}, sposob: "art.747/755", proporcjonalnosc, oplata }
PDF (KANAŁ 1): wniosek o udzielenie zabezpieczenia
```

## Bramki per-modułowe
| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| 2 pokrycie | dowody uprawdopodabniające roszczenie obecne | nie do pominięcia |
| 3 prowenancja | art. 730¹ i n. KPC cytowane 1:1 z LEX | KRYTYCZNA |

## Uwagi implementacyjne
- Standard „uprawdopodobnienia" jest NIŻSZY niż udowodnienie — nie wymaga pełnego postępowania dowodowego.
- Zabezpieczenie udzielane bez wysłuchania obowiązanego (element zaskoczenia) — istotne przy zagrożeniu wyzbyciem majątku.
- Przy zabezpieczeniu przed wszczęciem (art. 730 §2 KPC) sąd wyznacza termin na wniesienie pozwu — rejestruj w danaco-mod-delta-terminy.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
