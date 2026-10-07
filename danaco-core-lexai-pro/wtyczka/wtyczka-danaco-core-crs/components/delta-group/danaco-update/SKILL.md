---
name: danaco-update
user-invocable: false
description: >-
  Mózg addytywności delty i najczęściej aktywny komponent etapu delta w pipeline Danaco Core CRS. Na tle rzeczywistej delty stanu (sprawa-diff) i historii czynności (orchestrator-log) wyznacza dla każdego etapu re-runu (case → akta → ratio → strategia ⇄ sad → redakcja) jeden z pięciu trybów wyniku — UTRZYMAJ / KORYGUJ / UZUPEŁNIJ / DODATKOWY / WYCOFANIE — gwarantując, że sprawa w toku jest nadbudowywana, nigdy analizowana od zera. Rozpoznaje też stagnację procesową. Bramki 1, 9 i 3.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-update

> Etap: danaco-delta | Grupa: delta-group | Kanon: v1.4 + v3
> Powiązania: [`contract.md`](contract.md) · [`../../../stages/delta/zasada-delta.md`](../../../stages/delta/zasada-delta.md) · [`../../../stages/delta/stagnacja-procesowa.md`](../../../stages/delta/stagnacja-procesowa.md) · [`../../../stages/delta/conditional-modules/danaco-mod-delta-terminy.md`](../../../stages/delta/conditional-modules/danaco-mod-delta-terminy.md) · [`../danaco-event/SKILL.md`](../danaco-event/SKILL.md)

---

## Identyfikator kanonalny

`danaco-update`

---

## Rola

Komponent sterujący logiką wyniku delty: na podstawie rzeczywistej delty stanu i historii czynności wyznacza dla każdego etapu re-runu (case → akta → ratio → strategia ⇄ sad → redakcja) jeden z pięciu trybów wyniku oraz wykrywa stagnację procesową jako nieoczywisty zapalnik wymagający czynności równoległej.

To jest **mózg addytywności delty** — to on pilnuje, że sprawa w toku NIGDY nie jest analizowana od zera, lecz wyłącznie nadbudowywana o nowy materiał, z zachowaniem ciągłości i wersjonowania poprzednich wyników. Bez tego komponentu re-run delta zdegenerowałby się do ponownej pełnej analizy bazowej, co niszczyłoby historię sprawy i groziło utratą ustaleń egzekwowanych progami kodu (anty-regresja).

---

## Etap i moduł

Etap: `danaco-delta` | Moduł kierujący: re-run delta (rdzeń, NIE moduł warunkowy)
Sprzężenie z modułem warunkowym: `danaco-mod-delta-terminy` (monitoring terminów, test stagnacji).
Pliki etapu, które komponent realizuje operacyjnie: `stages/delta/zasada-delta.md`, `stages/delta/stagnacja-procesowa.md`, `stages/delta/twardy-warunek-akt.md`.

> Uwaga architektoniczna: `danaco-update` NIE jest pojedynczym modułem warunkowym if/then. Jest składową rdzenia delty — działa w KAŻDYM re-runie delta, parametryzując wynik każdego etapu. Moduły warunkowe (egzekucja, klauzula, terminy, ugoda, zabezpieczenie, incydent) są osobną kategorią i mogą biec OBOK re-runu, nigdy zamiast.

---

## Warunek aktywacji

**WARUNKOWY — aktywny wyłącznie na ścieżce DELTA.**

| Wywołanie | Status | Uzasadnienie |
|---|---|---|
| **bazowe** (nowa sprawa) | NIEAKTYWNY | Brak poprzedniego wyniku → nie ma delty do liczenia. Tryby wyniku nie mają zastosowania. |
| **delta** (sprawa w toku) | ZAWSZE AKTYWNY | Każdy re-run delta przechodzi przez logikę trybów wyniku per etap. |

Twardy warunek wejścia (koniunkcja):
```
vault sprawy ISTNIEJE
  AND min. 1 etap biegu bazowego UKOŃCZONY (jest co aktualizować)
  AND wywołanie nadane przez orchestratora = "delta"
  AND (opis_zapalnika != null  OR  wykryta_stagnacja = TRUE)
```

Jeśli warunek nie zachodzi → komponent się nie uruchamia (orchestrator kieruje do ścieżki bazowej przez `danaco-entry`).

---

## Wywołanie

Komponent wywoływany jest WYŁĄCZNIE przez orchestratora — agent nie inicjuje go samodzielnie (brama wejścia: najpierw `danaco-tool-orchestrator-router` → `danaco-tool-sprawa-projekcja` → delegacja).

```
orchestrator → danaco-agent-[etap] (wywołanie: delta)
  przekazuje:
    kontrakt:        danaco-contract-[etap] + delegatura: delta
    opis_zapalnika:  string (nowe okoliczności)
    sprawa_diff:     JSON (wynik danaco-tool-sprawa-diff)
  agent w delegaturze delta konsultuje danaco-update dla ustalenia trybu wyniku
```

Sekwencja narzędziowa rozpoznania delty:
```
1. danaco-tool-sprawa-projekcja   → odczyt aktualnego stanu vault
2. danaco-tool-sprawa-diff        → delta między wersjami vault (co realnie się zmieniło)
3. danaco-tool-orchestrator-log   → ostatnia czynność + data (analiza temporalna → stagnacja)
4. danaco-update: per etap ustal tryb ∈ {UTRZYMAJ, KORYGUJ, UZUPEŁNIJ, DODATKOWY, WYCOFANIE}
```

---

## Wejście / Wyjście

### Wejście
| Pole | Typ | Źródło |
|---|---|---|
| `opis_zapalnika` | string | orchestrator (z promptu operatora / Hub) |
| `sprawa_diff` | JSON | `danaco-tool-sprawa-diff` |
| `stan_vault` | JSON | `danaco-tool-sprawa-projekcja` |
| `historia_log` | lista wpisów | `danaco-tool-orchestrator-log` |
| `prog_stagnacji_N` | int (dni) | konfiguracja (np. 30/60/90 wg trybu postępowania) |

### Wyjście
Zapis do `danaco-agent-vault-delta` (agent pisze do swojego vaultu; orchestrator scala do `danaco-vault`):
```json
{
  "delta_update": {
    "tryb_per_etap": {
      "case": "UTRZYMAJ", "akta": "UZUPEŁNIJ", "ratio": "KORYGUJ",
      "strategia": "DODATKOWY", "sad": "DODATKOWY", "redakcja": "DODATKOWY"
    },
    "stagnacja": {"wykryta": true, "dni_bezczynnosci": 94, "podmiot": "sąd"},
    "rekomendacje_rownolegle": [
      {"czynnosc": "skarga na przewlekłość", "podstawa": "ust. z 17.06.2004", "termin": "..."}
    ],
    "wersjonowanie": {"sekcje_nadpisane": ["ratio.kotwica_3"], "sekcje_dopisane": ["akta.dok_07"]}
  }
}
```
Kanały wyjścia: KANAŁ 2 (vault+index+log dla Hub) zawsze; KANAŁ 1 (PDF dla operatora) tylko gdy tryb generuje nowy/zmieniony artefakt (KORYGUJ/UZUPEŁNIJ/DODATKOWY/WYCOFANIE).

### Zależności
- `danaco-tool-sprawa-diff`, `danaco-tool-sprawa-projekcja`, `danaco-tool-orchestrator-log`, `danaco-tool-sprawa-zapisz-sekcje`.
- Sprzężenie: `danaco-terminy` (obliczenie terminów rekomendacji), `danaco-mod-delta-terminy` (test stagnacji).
- Konsumenci wyniku: wszystkie etapy delta (każdy odczytuje swój tryb).

---

## Zasady specyficzne

### A. Pięć trybów wyniku — definicje operacyjne (zero marginesu)

| Tryb | Kiedy | Vault behavior |
|---|---|---|
| **UTRZYMAJ** | Wcześniejszy wynik zgodny z nowymi okolicznościami | Brak zapisu sekcji; tylko wpis do `danaco-log`: „zweryfikowano, brak delty" |
| **KORYGUJ** | Nowe okoliczności ZMIENIAJĄ konkretną tezę/ocenę | Nadpisanie sekcji (nowa wersja; archiwum poprzedniej — wersjonowanie) |
| **UZUPEŁNIJ** | Wynik trzyma się, materiał ROZSZERZONY | Append w tej samej sekcji/wątku (nowe podstawy/orzecznictwo/argumenty) |
| **DODATKOWY** | Otwarto wątek równoległy (poziomy/pionowy) | Oryginał NIENARUSZONY + nowa sekcja `delta_[etap]_dodatkowy` |
| **WYCOFANIE** (R5) | Kontynuacja gorsza niż zakończenie | UTRZYMAJ + nowa sekcja `wycofanie` + **eskalacja do operatora** |

### B. Tryb WYCOFANIE (R5 — piąty tryb, cięcie strat) — warunki kumulatywne
Wszystkie cztery muszą zajść łącznie:
- (a) prognoza EV < 0 po uwzględnieniu profilu ryzyka ogona (R4);
- (b) linia wiodąca nie przeszła PETL×3 i brak lepszych linii zapasowych;
- (c) ryzyko *res iudicata* przy wycofaniu = zarządzalne (art. 366 KPC);
- (d) operator ma prawo wycofania: art. 203 §1 KPC (cofnięcie pozwu) / §2 (po wdaniu się w spór → zgoda przeciwnika) / §3 (cofnięcie środka odwoławczego — bez ograniczeń).

WYCOFANIE **nigdy nie jest automatyczne** — orchestrator eskaluje przez `danaco-tool-orchestrator-checkpoint` → Danaco Chat → decyzja klienta. Produkt: pismo o cofnięcie (redakcja delta).

### C. Stagnacja jako zapalnik (klasa E — nieoczywisty)
Brak czynności sądu/organu lub strony przeciwnej przez nieuzasadniony czas = NOWA OKOLICZNOŚĆ. Re-run pod kątem:
- **case:** obliczenie czasu bezczynności, właściwy tryb skargi;
- **ratio:** ustawa z 17.06.2004 o skardze na przewlekłość / KPA art. 37 / PPSA art. 52
  (wyczerpanie środków zaskarżenia) i art. 149 (uwzględnienie skargi na bezczynność organów);
- **strategia:** skarga vs. wniosek vs. ponaglenie — co daje więcej (analiza celowościowa);
- **sad:** test linii skargi na przewlekłość przez `danaco-sedzia`;
- **redakcja:** skarga na przewlekłość / ponaglenie.
Tryb typowy: **DODATKOWY** (oryginał UTRZYMAJ, skarga jako wątek równoległy).

### D. Reguły brzegowe i pułapki
- **Nigdy nie analizuj od zera.** Delta = wyłącznie nowy materiał na tle wyniku. Re-run ≠ re-analiza.
- **Każda rekomendacja = termin (obliczony) + podstawa (z LEX).** Sugestia bez terminu/podstawy = FAIL.
- **Domysł zakazany.** Stagnacja liczona z `danaco-log` (analiza temporalna), nie z przeczucia „pewnie coś się dzieje".
- **Pułapka mieszania trybów:** KORYGUJ nadpisuje konkretną sekcję — NIE całość; DODATKOWY nigdy nie dotyka oryginału. Pomylenie = utrata historii (regresja).
- **Pełny re-run mimo punktowego zapalnika:** ZAWSZE case→redakcja. Klasy zapalników A–E to parametr fokusu, nie zawężenie etapów.

### E. Bramki
Bramka **1** (struktura wyniku/sekcji vault — zgodność z kontraktem etapu) i bramka **9** (walidacja procesowa, R9: dopuszczalność i terminowość rekomendacji). Bramka **3** (prowenancja) obowiązuje dla każdego przywołania podstawy. POMINIĘTA = jawna adnotacja, nie symuluje PASS.

---

## Metodyka (learning) — jak myśleć jak prawnik prowadzący sprawę w toku

**Wzorzec rozumowania.** Prawnik prowadzący sprawę nie zaczyna od białej kartki przy każdym nowym piśmie. Trzyma w głowie cały dotychczasowy stan i pyta wyłącznie: *co ta nowa okoliczność ZMIENIA?* To jest istota delty — różnicowy, nie całościowy tryb myślenia.

**Przykład (KORYGUJ vs DODATKOWY).** Przeciwnik składa replikę z nowym argumentem podważającym jedną z naszych tez subsumpcyjnych → **KORYGUJ** tej konkretnej kotwicy w ratio (reszta UTRZYMAJ). Natomiast zapada niekorzystny wyrok I instancji → to nie korekta istniejącej linii, lecz NOWY front: zaskarżenie vs. sąd → **DODATKOWY** (oryginał vs. przeciwnik UTRZYMANY bez zmian, bo wciąż jest aktualny na wypadek uchylenia).

**Kontrprzykład (czego NIE robić).** Nowe pismo przeciwnika → uruchomienie pełnej analizy bazowej od zera, nadpisanie całego vaultu. To błąd: niszczy wersjonowanie, gubi ustalenia, których nowy materiał wcale nie podważył, i marnuje pracę. Delta jest chirurgiczna.

**Dlaczego stagnacja to okoliczność.** Bezczynność wygląda jak „nic się nie dzieje", ale procesowo *jest zdarzeniem* — otwiera prawo do skargi na przewlekłość / ponaglenia i biegnie na niekorzyść strony, której zależy na czasie. Prawnik czujny traktuje ciszę jak sygnał, nie jak spokój.

**Dlaczego WYCOFANIE bywa najlepszym ruchem.** Najtrudniejsza decyzja to przyznać, że dalsza walka pogarsza pozycję klienta (koszty, ryzyko *res iudicata*, EV < 0). System nie podejmuje jej sam — przygotowuje twardą rekomendację z czterema warunkami i oddaje decyzję człowiekowi. To dyscyplina cięcia strat, nie kapitulacja.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
