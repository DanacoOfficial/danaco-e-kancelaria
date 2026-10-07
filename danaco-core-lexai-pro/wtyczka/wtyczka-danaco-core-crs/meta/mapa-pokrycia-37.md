---
name: mapa-pokrycia-37
description: >-
  Mapa pokrycia 37 komponentów domenowych Danaco Core CRS w 8 grupach (case,
  akta, ratio, strategia, sad, redakcja, delta, infra) z przypisaniem do
  etapów, statusem dojrzałości (istniejący, zmiana nazwy, warunkowy, nowy,
  nieaktywny) i adnotacjami TBD dla danaco-korelacje i danaco-streszczenia.
  Zawiera pełną tabelę 37 pozycji, opisy grup z funkcjami i bramkami, legendę
  statusów, macierz etap×komponenty dowodzącą zupełności (0 sierot) i
  rozliczalności sumy 37.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Mapa Pokrycia — 37 Komponentów Danaco Core CRS

> Pełna mapa komponentów domenowych systemu, pogrupowanych w **8 grup**, z
> przypisaniem do etapów, statusem dojrzałości i adnotacjami TBD. Mapa dowodzi
> **zupełności** (0 sierot — każdy komponent przypisany do etapu lub infrastruktury)
> i **rozliczalności** (suma 37 = 34 istniejące + 2 nowe + reszta nieaktywna/warunkowa).

---

## 0. Po co mapa pokrycia

Architektura agentowa dzieli pracę na etapy, ale **realną robotę domenową**
wykonują komponenty — wyspecjalizowane skille przypisane do etapów. Mapa pokrycia
odpowiada na trzy pytania kontrolne:

1. **Zupełność** — czy każdy komponent ma swój etap? (0 sierot)
2. **Rozliczalność** — czy suma się zgadza? (37 = oczekiwana liczba)
3. **Dojrzałość** — które komponenty są gotowe, nowe, warunkowe lub nieaktywne?

Mapa jest **kontraktem kompletności**: jeśli pojawia się 38. komponent albo znika
któryś z 37, architektura wymaga rewizji.

---

## 1. Tabela pełna — 37 komponentów

| # | Etap | Komponent | Slug kanoniczny | Status | TBD |
|---|---|---|---|---|---|
| 1 | case | danaco-wszczecie | `danaco-wszczecie` | ✓ (zmiana nazwy) | — |
| 2 | case | danaco-forum | `danaco-forum` | ✓ istniejący | — |
| 3 | case | danaco-terminy | `danaco-terminy` | ✓ istniejący | — |
| 4 | case | danaco-koszty | `danaco-koszty` | ✓ istniejący | — |
| 5 | case | danaco-korelacje | `danaco-korelacje` | 🆕 NOWY | ⚠ portfolio-indeks |
| 6 | akta | danaco-tools | `danaco-tools` | ✓ istniejący | — |
| 7 | akta | danaco-compas | `danaco-compas` | ✓ istniejący | — |
| 8 | akta | danaco-diagnostic | `danaco-diagnostic` | ✓ istniejący | — |
| 9 | akta | danaco-proof | `danaco-proof` | ✓ istniejący | — |
| 10 | akta | danaco-streszczenia | `danaco-streszczenia` | 🆕 NOWY | ⚠ narzędzie per-dok |
| 11 | ratio | danaco-sentinel | `danaco-sentinel` | ✓ istniejący | — |
| 12 | ratio | danaco-lex | `danaco-lex` | ✓ istniejący | — |
| 13 | ratio | danaco-orzecznictwo | `danaco-orzecznictwo` | ✓ istniejący | — |
| 14 | ratio | danaco-zgodnosc | `danaco-zgodnosc` | ✓ warunkowy | — |
| 15 | ratio | danaco-subsumpcja | `danaco-subsumpcja` | ✓ (zmiana nazwy) | — |
| 16 | ratio | danaco-flow | `danaco-flow` | ✓ istniejący | — |
| 17 | strategia | danaco-contra | `danaco-contra` | ✓ istniejący | — |
| 18 | strategia | danaco-armata | `danaco-armata` | ✓ istniejący | — |
| 19 | strategia | danaco-trigger | `danaco-trigger` | ✓ istniejący | — |
| 20 | strategia | danaco-prognoza | `danaco-prognoza` | ✓ istniejący | — |
| 21 | strategia | danaco-ugoda | `danaco-ugoda` | ✓ istniejący | — |
| 22 | sad | danaco-sedzia | `danaco-sedzia` | ✓ istniejący | — |
| 23 | redakcja | danaco-styl | `danaco-styl` | ✓ istniejący | — |
| 24 | redakcja | danaco-zarzuty | `danaco-zarzuty` | ✓ warunkowy | — |
| 25 | redakcja | danaco-zabezpieczenie | `danaco-zabezpieczenie` | ✓ warunkowy | — |
| 26 | redakcja | danaco-studio | `danaco-studio` | ✓ istniejący | — |
| 27 | redakcja | danaco-doreczenia | `danaco-doreczenia` | ✓ istniejący | — |
| 28 | delta | danaco-update | `danaco-update` | ✓ istniejący | — |
| 29 | delta | danaco-event | `danaco-event` | ✓ istniejący | — |
| 30 | delta | danaco-egzekucja | `danaco-egzekucja` | ✓ istniejący | — |
| 31 | delta | danaco-reach | `danaco-reach` | ✓ istniejący | — |
| 32 | infra | danaco-orchestrator | `danaco-orchestrator` | ✓ istniejący | — |
| 33 | infra | danaco-rejestr | `danaco-rejestr` | ✓ istniejący | — |
| 34 | infra | danaco-gate | `danaco-gate` | ✓ istniejący | — |
| 35 | infra | danaco-most | `danaco-most` | ✓ istniejący | — |
| 36 | infra | danaco-entry ¹ | — | nieaktywny | — |
| 37 | infra | danaco-dissect ¹ | — | nieaktywny | — |

```
SUMA: 34 istniejące (w tym sentinel + compas) + 2 NOWE = 37 komponentów
      0 sierot
¹ logika przeniesiona do SKILL-a głównego (zawarta w SKILL.md — jedynym punkcie wejścia)
```

---

## 2. Grupy komponentów (8 grup)

### Grupa 1 — case-group (5 komponentów)

Komponenty wszczęcia i dopuszczalności. Odpowiadają na pytanie: *czy wolno
działać i przed kim?*

| Komponent | Funkcja | Bramki etapu |
|---|---|---|
| `danaco-wszczecie` | Inicjacja sprawy i rejestru (dawniej `danaco-case`) | 0·1·7 |
| `danaco-forum` | Właściwość rzeczowa/miejscowa, tryby postępowania | 0·1·7 |
| `danaco-terminy` | Terminy materialne: przedawnienie, zawieszenie, przerwanie | 0·1·7 |
| `danaco-koszty` | WPS, opłaty, ryzyko kosztowe | 0·1·7 |
| `danaco-korelacje` 🆕 | Res iudicata, litispendencja, portfolio sprawy [TBD portfolio-indeks] | 0·1·7 |

### Grupa 2 — akta-group (5 komponentów)

Komponenty rekonstrukcji akt i faktów. Odpowiadają: *co się wydarzyło i czym to udowodnimy?*

| Komponent | Funkcja | Bramki etapu |
|---|---|---|
| `danaco-tools` | Narzędziownia techniczna (PDF/OCR/diff/hash) | 1·2·7 |
| `danaco-compas` | Silnik COVERAGE (wczytanie techniczne) | 1·2·7 |
| `danaco-diagnostic` | Deep analysis — 6-wymiarowa dekompozycja | 1·2·7 |
| `danaco-proof` | Mapa dowodowa, ciężar dowodu (art. 6 KC) | 1·2·7 |
| `danaco-streszczenia` 🆕 | Streszczenia per-dokument [TBD narzędzie per-dok] | 1·2·7 |

### Grupa 3 — ratio-group (6 komponentów)

Komponenty pracy normatywnej. Odpowiadają: *jaka norma, jak aktualna, jak poparta?*

| Komponent | Funkcja | Status |
|---|---|---|
| `danaco-sentinel` | Sonda LEX_TRACE (go/no-go) przed pracą normatywną (R1) | ✓ |
| `danaco-lex` | Baza normatywna, prowenancja cytatu (bramka 3) | ✓ |
| `danaco-orzecznictwo` | Linie orzecznicze, ranking siły kontekstowy (R7) | ✓ |
| `danaco-zgodnosc` | Kontrola konstytucyjna | warunkowy |
| `danaco-subsumpcja` | Kotwica 5-elementowa (dawniej `danaco-ratio`) | ✓ |
| `danaco-flow` | Przepływ i synteza warstwy prawnej | ✓ |

### Grupa 4 — strategia-group (5 komponentów)

Komponenty strategii i prognozy. Odpowiadają: *jak przeciwnik uderzy i jak silna jest linia?*

| Komponent | Funkcja |
|---|---|
| `danaco-contra` | Kontrargumentacja (macierz 6 wymiarów, pary adwersaryjne v7) |
| `danaco-armata` | Ofensywne podważenie najsilniejszego kontrargumentu (R10) |
| `danaco-trigger` | Synteza i wybór linii wiodącej |
| `danaco-prognoza` | 3 scenariusze, ryzyko ogona (R4) |
| `danaco-ugoda` | Widełki, BATNA, PRZYJMIJ/NEGOCJUJ/ODRZUĆ |

### Grupa 5 — sad-group (1 komponent)

| Komponent | Funkcja |
|---|---|
| `danaco-sedzia` | Sąd próbny — teza obalająca, izolacja linii, pętla PETL×3 |

### Grupa 6 — redakcja-group (5 komponentów)

Komponenty redakcji pisma. Odpowiadają: *jak złożyć pismo, którego każde zdanie pełni funkcję?*

| Komponent | Funkcja | Status |
|---|---|---|
| `danaco-styl` | Warstwa językowa, most argumentacyjny, mikroredakcja 5 poziomów | ✓ |
| `danaco-zarzuty` | Zarzuty zaskarżeniowe (format 3-elementowy) | warunkowy |
| `danaco-zabezpieczenie` | Zabezpieczenie roszczenia (art. 730–757 KPC) | warunkowy |
| `danaco-studio` | Generator pisma A–G (WYŁĄCZNIE redakcja M5) | ✓ |
| `danaco-doreczenia` | Doręczenia, e-składanie, EPU, Portal | ✓ |

### Grupa 7 — delta-group (4 komponenty)

Komponenty re-runu i zdarzeń. Odpowiadają: *co się zmieniło i jak zareagować?*

| Komponent | Funkcja |
|---|---|
| `danaco-update` | Aktualizacja stanu sprawy z zapalnika |
| `danaco-event` | Rejestracja i klasyfikacja zdarzeń procesowych |
| `danaco-egzekucja` | Egzekucja: tytuł wykonawczy, opłata komornicza |
| `danaco-reach` | Zasięg i doręczenia w toku |

### Grupa 8 — infra-group (6 komponentów)

Komponenty infrastruktury sterowania.

| Komponent | Funkcja | Status |
|---|---|---|
| `danaco-orchestrator` | Senior counsel AI — routing, bramki, takeover, eksport | ✓ |
| `danaco-rejestr` | Właściciel `danaco-index`, wersjonowanie | ✓ |
| `danaco-gate` | System bramek DanacoGate 0–9 | ✓ |
| `danaco-most` | Infrastruktura HUB↔silnik (NIE transport między etapami) | ✓ |
| `danaco-entry` ¹ | Rozpoznanie stanu wejścia | nieaktywny — logika w SKILL-u głównym |
| `danaco-dissect` ¹ | Pełny pipeline nowej sprawy | nieaktywny — logika w SKILL-u głównym |

---

## 3. Statusy dojrzałości — legenda

| Status | Znaczenie | Działanie przed produkcją |
|---|---|---|
| ✓ istniejący | Komponent dojrzały, gotowy do adaptacji do nowej struktury | Zweryfikować spójność z kanonem |
| ✓ (zmiana nazwy) | Istniejący, ze zmienioną nazwą (kolizja v1.4) | Sprawdzić wszystkie odwołania |
| ✓ warunkowy | Uruchamiany if/then (nie zawsze w pipeline) | Udokumentować warunek wyzwolenia |
| 🆕 NOWY | Nowy komponent — wymaga implementacji | Zob. TBD (sekcja 4) |
| nieaktywny ¹ | Logika przeniesiona do SKILL-a głównego — brak osobnego pliku | Nie tworzyć osobnego skilla |

**Komponenty warunkowe** (`danaco-zgodnosc`, `danaco-zarzuty`,
`danaco-zabezpieczenie`) uruchamiają się tylko, gdy spełniony jest warunek
(np. zgodność — gdy pojawia się zarzut niekonstytucyjności; zarzuty — gdy
redagujemy środek zaskarżenia; zabezpieczenie — gdy są przesłanki art. 730 KPC).
Nie są częścią domyślnej sekwencji bazowej.

---

## 4. Komponenty nowe i ich TBD

| Komponent | TBD | Priorytet | Plik decyzji |
|---|---|---|---|
| `danaco-korelacje` | Wymagany portfolio-indeks → case (mechanizm korelacji cross-sprawa) | WYSOKI | `tbd/tbd-02-portfolio-indeks.md` |
| `danaco-streszczenia` | Narzędzie streszczeń per-dokument (implementacja) | WYSOKI | `tbd/tbd-01-streszczenia-impl.md` |

Oba komponenty są **architektonicznie zdefiniowane**, ale wymagają decyzji
implementacyjnej przed pełną produkcją. Do czasu rozstrzygnięcia ich katalogi
zawierają `TBD.md` jako świadomy znacznik (nie placeholder treści docelowej).

---

## 5. Macierz etap × komponenty (przegląd zupełności)

```
case      ████████  5 komponentów   (wszczecie · forum · terminy · koszty · korelacje🆕)
akta      ████████  5 komponentów   (tools · compas · diagnostic · proof · streszczenia🆕)
ratio     ██████████ 6 komponentów  (sentinel · lex · orzecznictwo · zgodnosc° · subsumpcja · flow)
strategia ████████  5 komponentów   (contra · armata · trigger · prognoza · ugoda)
sad       ██        1 komponent     (sedzia)
redakcja  ████████  5 komponentów   (styl · zarzuty° · zabezpieczenie° · studio · doreczenia)
delta     ██████    4 komponenty    (update · event · egzekucja · reach)
infra     ██████    6 komponentów   (orchestrator · rejestr · gate · most · entry¹ · dissect¹)
                    ───────────────
                    37 komponentów · 0 sierot
° warunkowy   🆕 nowy   ¹ nieaktywny (logika w SKILL-u głównym)
```

---

## 6. Powiązania

- Registry komponentów (źródło operacyjne) → `../components/registry.md`
- Kanon nazw (zasady kolizji v1.4) → [`kanon-nazewnictwa-v1.4.md`](kanon-nazewnictwa-v1.4.md)
- Dekompozycja etapów (bramki per etap) → [`dekompozycja-etapow-v7.md`](dekompozycja-etapow-v7.md)
- Słownik → [`glossary.md`](glossary.md)
- TBD → `../tbd/README.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
