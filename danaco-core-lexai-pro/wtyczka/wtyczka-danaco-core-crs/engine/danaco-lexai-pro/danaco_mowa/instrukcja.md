---
name: danaco-mowa-instrukcja
description: >-
  Instrukcja modułu DanacoMowa — plan przesłuchań, mowa końcowa, anti-cross i
  bank ripost, scalone przez `memorandum_na_sale` w artefakt „Memorandum /
  dossier na rozprawę". Jedyna żywa ścieżka: narzędzie MCP
  `studio_memorandum_rozprawa` (preset HUB `wokanda`) wołające wprost
  `danaco_mowa.mowa.memorandum_na_sale`. Ostrzega, że CLI modułu jest
  archiwalne i dziś kończyłoby się błędem (odwołanie do DanacoBrief i
  niewłaściwe argumenty wywołania).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# DanacoMowa — instrukcja modułu

**Rola:** przygotowanie materiałów na rozprawę — plan przesłuchań świadków, mowa końcowa, przygotowanie własnego świadka do pytań krzyżowych (anti-cross), bank ripost na linię przeciwnika. Aktywowany na etapie `sad` pipeline'u 7-etapowego (case→akta→ratio→strategia⇄sad→redakcja→delta).

> **Kluczowe połączenie — orchestrator i artefakt „Memorandum".** Moduł NIE jest
> wołany bezpośrednio przez orchestrator ani przez żaden CLI produkcyjny.
> Jedyna żywa ścieżka: narzędzie MCP **`studio_memorandum_rozprawa`**
> (`danaco_server/tools/studio.py`) → `danaco_mowa.mowa.memorandum_na_sale(...)`.
> To narzędzie realizuje preset skrzynki HUB **`wokanda`** (zob.
> `danaco_most/SKRZYNKA.md`) i produkuje artefakt **„Memorandum / dossier na
> rozprawę"** opisany w `danaco_studio/specyfikacje/SPEC_memorandum.md`.
> Model wykonujący etap `sad` powinien wołać `studio_memorandum_rozprawa`
> **raz, z pełnym kompletem argumentów** — nie składać dokumentu ręcznie z
> osobnych funkcji modułu.

## Funkcja produkcyjna — `memorandum_na_sale`

```python
from danaco_mowa import memorandum_na_sale   # albo: narzędzie MCP studio_memorandum_rozprawa

wynik = memorandum_na_sale(
    rezim="cywilny",
    rola_strony="powod",
    teza_glowna="Pozwany nie wykonał zobowiązania mimo wymagalności.",
    zarzuty_glowne=[{"norma_prawna": "art. 471 KC", "argumentacja": "..."}],
    dowody_kluczowe=[{"doc_id": "D-02", "fakt": "brak zapłaty FV/07/2025"}],
    petitum=["zasądzenie 87 500 zł z odsetkami ustawowymi"],
    swiadkowie=[{"imie_nazwisko": "Jan Kowalski", "powolany_przez": "powod",
                 "cel": "POTWIERDZENIE_FAKTU", "fakty_kluczowe": ["..."]}],
    linia_przeciwnika=["pozwany twierdzi, że termin nie minął"],
    sila_zarzutow={0: {"sila": 0.8}},
)
```

Zwraca `dict` scalający:
- **`mowa_koncowa`** — z `generuj_mowe_koncowa` (struktura 5-sekcyjna: rama, stan faktyczny, subsumpcja posortowana wg siły zarzutu, rozprawa z przeciwnikiem, konkluzja dopasowana do reżimu/roli);
- **`plan_przesluchan`** — z `generuj_plan_przesluchan`, tylko gdy podano `swiadkowie` (osobne pytania dla świadków własnych vs. przeciwnika);
- **`bank_ripost`** — z `bank_ripost(linia_przeciwnika)`, każda pozycja ze statusem `gotowa` (riposta podana) lub `do_uzupelnienia` (szkielet do dopracowania przed rozprawą);
- **`mapa_dowodow`** i **`przepisy_pod_reka`** — szybki podgląd na sali; przepisy do doczytania pełnym brzmieniem/orzecznictwem przez `lex_pakiet`;
- **`statystyki`** — liczniki ripost/świadków/dowodów/przepisów, w tym `ripost_do_uzupelnienia` jako sygnał, ile pracy jeszcze zostało przed rozprawą.

Materiał jest **roboczy** — moduł nie wprowadza nowej wiedzy prawnej, tylko kompozycję istniejących generatorów; decyzje merytoryczne (które riposty uzupełnić, kogo wezwać) należą do prowadzącego.

## Funkcje składowe (budulec `memorandum_na_sale`)

| Funkcja | Rola |
|---|---|
| `generuj_plan_przesluchan(swiadkowie, rola_strony)` | Pytania prowadzące dla świadków własnych; pytania kontrolne/krzyżowe dla świadków przeciwnika; wniosek o uznanie zeznań za niewiarygodne przy sprzeczności |
| `generuj_mowe_koncowa(rezim, rola_strony, teza_glowna, zarzuty_glowne, dowody_kluczowe, petitum, sila_zarzutow=None)` | Struktura mowy: I. Rama · II. Stan faktyczny · III. Subsumpcja (posortowana wg `sila_zarzutow`, gdy podana) · IV. Rozprawa z przeciwnikiem · V. Konkluzja (dobrana wg reżim×rola) |
| `generuj_anti_cross(swiadek_imie, fakty_swiadek_zna, luki_swiadka, przewidywane_pytania_przeciwnika=None)` | Przygotowanie świadka własnego: zasady ogólne (mów prawdę, nie zgaduj), kotwice faktyczne, luki (jawnie — „nie pamiętam" nie osłabia stanowiska), przewidywane pytania z rekomendowaną odpowiedzią |
| `oblicz_punkty_kluczowe_swiadka(fakty_swiadek_zna, fakty_sporne)` | Heurystyka pokrycia świadka z faktami spornymi (wspólne słowa kluczowe ≥4 znaki) → siła 0–5 + rekomendacja (pominąć / pomocniczy / istotny / kluczowy) |
| `bank_ripost(linia_przeciwnika)` | Bank ripost: string albo `{argument, riposta?, oparcie?}` → status `gotowa`/`do_uzupelnienia` |

Wszystkie funkcje składowe są też bezpośrednio importowalne (`from danaco_mowa import ...`) do użycia punktowego (np. tylko plan przesłuchań, bez pełnego memorandum) — ale produkcyjne wywołanie z poziomu MCP idzie wyłącznie przez `studio_memorandum_rozprawa`/`memorandum_na_sale`.

## Powiązanie z DanacoRender

`danaco_render` (moduł siostrzany, `danaco_render/render.py`) adaptuje **raport audytowy** (`audit_report` z bramek) do odbiorcy (kancelaria/klient/sąd) przez narzędzie MCP `studio_render` — to inny artefakt i inny cel niż memorandum na rozprawę; oba moduły są łączone w testach (`test_memorandum.py`, `test_mowa_render.py`) wyłącznie dlatego, że powstały w tej samej rundzie (R6/F5), nie dlatego, że dzielą dane wejściowe.

## CLI — ARCHIWALNE, nie używać jako wzorca

`mowa.py` ma na końcu `cli()`/`if __name__ == '__main__'` — **nie jest wołane przez żaden żywy serwer** i w obecnej postaci zawiera dwa realne błędy z „starego pluginu":

1. Odwołuje się do nieistniejącego już modułu **`DanacoBrief`** („Najpierw DanacoBrief" przy braku nagłówka sprawy) — moduł usunięty jako martwy kod (zob. `danaco_koszty/instrukcja.md`, `danaco_ratio/instrukcja.md` dla tego samego wzorca gdzie indziej).
2. Woła `generuj_mowe_koncowa(rezim=..., rola_strony=..., cel_procesowy=..., subsumpcje=...)` — ale realna sygnatura funkcji to `(rezim, rola_strony, teza_glowna, zarzuty_glowne, dowody_kluczowe, petitum, sila_zarzutow=None)`. `cel_procesowy` i `subsumpcje` **nie są parametrami tej funkcji** — wywołanie kończy się `TypeError`.

Model wykonujący etap `sad` powinien ignorować `cli()` i wołać wyłącznie `studio_memorandum_rozprawa` (MCP) albo `memorandum_na_sale` (import bezpośredni) z argumentami jak w przykładzie wyżej.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
