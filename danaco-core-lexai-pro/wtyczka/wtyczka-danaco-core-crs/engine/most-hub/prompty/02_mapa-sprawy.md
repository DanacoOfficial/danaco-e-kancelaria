---
name: most-hub-prompt-02-mapa-sprawy
description: >-
  Recepta presetu HUB `mapa_sprawy` (alias historyczny `mapa`): wytworzenie
  brandowanej mapy sprawy — grafu stanu (podmioty, oś czasu, węzły tez,
  dowody, krawędzie relacji, wiodąca linia) z bieżącego stanu, bez pełnej
  analizy od zera. Opisuje zlecenie, sekwencję sprawa_projekcja ->
  studio_artefakt(mapa_sprawy) z zapisem PDF do danaco-canvas/ i rejestracją
  wersji w .danaco-index oraz zachowanie przy braku grafu (świeże akta
  wymagają wcześniejszej analizy).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# 02 · Mapa sprawy → preset `mapa_sprawy`

**Przycisk:** „Mapa sprawy" · **Preset:** `mapa_sprawy` (alias historyczny `mapa` — nadal działa, `PRESET_ALIASY` w `danaco_most/skrzynka.py`) · **Tryb:** RW · **Kierunek:** HUB → Claude → HUB

## Cel
Wytworzyć brandowaną mapę sprawy — graf stanu: podmioty, oś czasu, węzły tez, dowody, krawędzie relacji, wiodąca linia. Artefakt poglądowy do kafla sprawy, bez prowadzenia pełnej analizy.

## Wyzwalacz i zlecenie
```json
{ "id": "2026-06-16T1015_IIKp20426_mapa", "case_folder": "II_Kp_204-26",
  "sygnatura": "II Kp 100/26", "preset": "mapa_sprawy", "parametry": {}, "status": "NOWE" }
```

## Sekwencja narzędzi
`sprawa_projekcja` → `studio_artefakt(mapa_sprawy)`

## Prompt inicjujący (recepta wykonania)
> Wytwórz mapę sprawy **{sygnatura}** (`{case_folder}`) z bieżącego stanu — nie analizuj od zera.
>
> 1. `sprawa_projekcja(katalog_sprawy, sygnatura)` — pobierz aktualny graf i sekcje z `.danaco-index`.
> 2. `studio_artefakt(dokument="mapa_sprawy", katalog_sprawy, sygnatura, ctx=projekcja)` — wygeneruj PDF do `danaco-canvas/`, zarejestruj wersję + hash w `.danaco-index`.
> 3. Jeśli sprawa nie ma jeszcze grafu (świeże akta) — zwróć `CZEKA_NA_OPERATORA` z podpowiedzią, że mapa wymaga wcześniejszej „Pełnej analizy" lub „Analizy prawnej".

## Wynik (outbox)
```json
{ "status": "OK", "artefakty": [{"typ":"mapa_sprawy","sciezka":"sprawy/II_Kp_204-26/danaco-canvas/mapa.pdf"}],
  "log": ["projekcja: graf 14 wezlow", "artefakt: mapa.pdf v3"] }
```

## Auto-load do HUB
`hub_sync_vault` → `vault.cases[].artefakty`. HUB pokazuje miniaturę/odnośnik PDF na kaflu.

## Punkty kontrolne
Brak.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
