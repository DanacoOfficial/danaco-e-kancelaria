---
name: stagnacja-procesowa
description: >-
  Dokument edukacyjny tłumaczący stagnację procesową jako zapalnik nieoczywisty: brak ruchu w sprawie
  sam w sobie jest zdarzeniem wymagającym reakcji, mierzonym czasem od ostatniej czynności wobec progu
  uzasadnionego oczekiwania. Rozróżnia zwłokę uzasadnioną (zawieszenie, opinia biegłego) od
  nieuzasadnionej, przedstawia dobór środka wedle trybu postępowania (skarga na przewlekłość,
  ponaglenie KPA, skarga do WSA) oraz sekwencję re-runu delta z fokusem stagnacji. Zamyka
  kontrprzykładem błędu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# LEARNING ⑥ — Stagnacja Procesowa: skarga na przewlekłość i ścieżki pokrewne

> Powiązania: [`../stagnacja-procesowa.md`](../stagnacja-procesowa.md) · [`../conditional-modules/danaco-mod-delta-terminy.md`](../conditional-modules/danaco-mod-delta-terminy.md) · [`sad-jako-adwersarz.md`](sad-jako-adwersarz.md) · [`zapalnik-otwarty.md`](zapalnik-otwarty.md)

---

## 1. Brak ruchu to też zdarzenie

Najtrudniejszy zapalnik: **nic się nie dzieje**. Nowicjusz czeka biernie; doświadczony prawnik
**mierzy czas** od ostatniej czynności i pyta, czy zwłoka jest uzasadniona. Bierność może oznaczać
utratę szansy na przyspieszenie — a niekiedy zarzut niewykorzystania dostępnego środka.

> Dlatego orchestrator testuje stagnację **proaktywnie** przy każdym wejściu w deltę: log → ostatnia
> czynność i data → porównanie z progiem uzasadnionego oczekiwania. „Cisza" = klasa E.

---

## 2. Test kluczowy: zwłoka UZASADNIONA czy NIE

```
zwłoka UZASADNIONA (NIE skarga):                zwłoka NIEUZASADNIONA (skarga zasadna):
  → zawieszenie postępowania (art. 174-177 KPC)   → sąd "zapomniał" o sprawie
  → oczekiwanie na opinię biegłego                → brak wyznaczenia rozprawy mimo gotowości
  → prejudykat (zawisłość sprawy zależnej)        → przewlekłe odraczanie bez powodu
```

> Etap **akta** sprawdza, czy w aktach nie ma czynności „ukrytej" (np. zawieszenie) usprawiedliwiającej
> zwłokę. Etap **sad** testuje, czy bezczynność jest „nieuzasadniona" w rozumieniu ustawy — skarga
> oczywiście bezzasadna naraża na koszty i osłabia pozycję.

---

## 3. Dobór środka wg trybu postępowania

| Tryb | Podstawa | Środek | Uwaga |
|---|---|---|---|
| Sądowy (cyw./karny) | Ustawa z 17.06.2004 | skarga na przewlekłość | do sądu przełożonego nad rozpoznającym |
| Administracyjny | KPA art. 37 | ponaglenie | do organu wyższego stopnia |
| Sądowoadministracyjny | PPSA art. 55 (+ art. 3 §2 pkt 8) | skarga na bezczynność/przewlekłość do WSA | często po ponagleniu |

> **Sekwencja administracyjna:** ponaglenie (KPA art. 37) bywa **warunkiem** skargi na bezczynność do
> WSA. Przy więcej niż jednym dopuszczalnym środku → eskalacja `orchestrator-checkpoint` (wybór =
> decyzja klienta).

---

## 4. Re-run delta z fokusem stagnacji (per etap)

```
case:      oblicz czas bezczynności (daty z log); ustal właściwy tryb skargi
akta:      sprawdź "ukrytą" czynność (zawieszenie?) — czy zwłoka usprawiedliwiona
ratio:     dobierz podstawę (2004 / KPA 37 / PPSA 55); test "nieuzasadnionej zwłoki"
strategia: skarga vs. ponaglenie vs. wniosek — co daje więcej i jest dopuszczalne
sad:       test linii skargi — ryzyko oddalenia (zwłoka uzasadniona?)
redakcja:  skarga na przewlekłość / ponaglenie / skarga na bezczynność
```

> Tryb wyniku: DODATKOWY (nowy wątek — skarga), oryginał UTRZYMAJ. Stagnacja uruchamia PEŁNY re-run;
> osobno działa `danaco-mod-delta-terminy` (monitoring terminu wniesienia skargi).

---

## 5. Cytaty z bazy, nie z pamięci

> Wszystkie podstawy (ustawa 2004, KPA art. 37, PPSA art. 55) pobieraj przez `danaco-tool-lex-pakiet` —
> brzmienie 1:1 z pinpointem (bramka 3, prowenancja). Przepisy o przewlekłości bywają nowelizowane;
> pamięć modelu nie jest źródłem prawa.

---

## 6. Kontrprzykłady

> **„Nic nie przyszło, więc nic nie robię."** BŁĄD — klasyczna stagnacja; bierność = utrata szansy na
> przyspieszenie i ryzyko zarzutu zaniechania.

> **„Bezczynność → od razu skarga na przewlekłość."** UWAGA — najpierw test: czy zwłoka nieuzasadniona
> (sad) i czy nie zachodzi zawieszenie (akta). Skarga bezzasadna kosztuje i osłabia.

> **„W postępowaniu administracyjnym od razu skarga do WSA."** BŁĄD — zwykle wymagane wcześniejsze
> ponaglenie (KPA art. 37) jako warunek dopuszczalności skargi na bezczynność.

> **„Skarga = osobna sprawa, nie ruszam głównej analizy."** BŁĄD — stagnacja to pełny re-run delta;
> skarga jest jego produktem (tryb DODATKOWY), nie zamiennikiem re-runu.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
