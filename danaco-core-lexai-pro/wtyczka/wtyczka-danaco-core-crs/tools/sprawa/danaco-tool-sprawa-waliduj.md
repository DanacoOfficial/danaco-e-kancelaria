---
name: danaco-tool-sprawa-waliduj
description: >-
  Specyfikacja API narzędzia MCP danaco-tool-sprawa-waliduj (alias sprawa_graf_waliduj),
  tryb RO, rodzina sprawa_. Wykonuje pełny przebieg kontroli integralności grafu sprawy i
  zwraca listę problemów z wagami: krawędzie sieroce, duplikaty, nieznane typy/relacje,
  cykle wynika_z (błąd wagi blad, blokujący) oraz węzły bez pewności (ostrzeżenie,
  nieblokujące). Wejście: katalog sprawy, sygnatura. Chroni przed budowaniem subsumpcji i
  oceny siły linii na logicznie niespójnym grafie.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-sprawa-waliduj — specyfikacja API

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-sprawa-waliduj` |
| **Alias engine** | `sprawa_graf_waliduj` |
| **Rodzina** | SPRAWA (`sprawa_`) |
| **Tryb** | RO (read-only) |
| **Priorytet (TBD-07)** | WYSOKIE (integralność modelu dowodowego przed bramkami) |
| **Idempotentność** | TAK |

---

## 1. Cel i rola metodyczna

`danaco-tool-sprawa-waliduj` wykonuje **pełny przebieg integralności grafu sprawy** i zwraca listę
problemów z wagami. To **kontroler spójności modelu rozumowania**: zanim na grafie oprze się
subsumpcja, ocena siły linii czy pismo, graf musi być **logicznie zdrowy** — bez sierot, duplikatów,
złych typów/relacji, cykli wyprowadzeń i węzłów bez poziomu pewności.

### Dlaczego walidacja grafu jest warunkiem jakości

Cała argumentacja Danaco jest **projekcją grafu**: tezy, dowody, normy i ich relacje. Jeśli graf
jest niespójny (np. krawędź `popiera` wskazuje nieistniejący dowód — sierota), to argument zbudowany
na tej krawędzi jest **fikcją**. Walidacja wyłapuje to **przed** etapem, który skonsumowałby wadliwy
graf — chroni przed „argumentem znikąd" i przed cyklem logicznym (błędne koło).

### Miejsce w workflow

- **akta / ratio** — po `sprawa-podgraf`, przed budową subsumpcji. **orchestrator** — preflight przed eksportem.
- **sad** — sanity grafu linii przed konfrontacją.

---

## 2. Parametry wejściowe

| Parametr | Typ | Wymagalność | Opis |
|---|---|---|---|
| `katalog_sprawy` | string | **wymagany** | Ścieżka repo sprawy. |
| `sygnatura` | string | **wymagany** | Sygnatura sprawy. |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta)

```json
{
  "ok": true,
  "dane": {
    "ok": false,
    "problemy": [
      { "kod": "KRAWEDZ_SIEROCA", "waga": "blad", "opis": "krawedz popiera→D7: brak wezla D7" },
      { "kod": "WEZEL_BEZ_PEWNOSCI", "waga": "ostrzezenie", "opis": "wezel T3 bez pewnosci" }
    ]
  },
  "wersja": "1.0"
}
```

> `dane.ok = False` **tylko** przy problemach wagi `blad` — ostrzeżenia **nie blokują** (są sygnałem
> do poprawy, nie stopem). To rozróżnienie jest kontraktowe: blokuje wyłącznie to, co łamie logikę grafu.

---

## 4. Błędy

| Kod (problemu grafu) | Waga | Znaczenie |
|---|---|---|
| `KRAWEDZ_SIEROCA` | blad | Koniec krawędzi wskazuje nieistniejący węzeł. |
| `DUPLIKAT_WEZLA` / `DUPLIKAT_KRAWEDZI` | blad | Powtórzony element grafu. |
| `TYP_NIEZNANY` / `RELACJA_NIEZNANA` | blad | Element spoza zamkniętego słownika. |
| `CYKL_WYNIKA_Z` | blad | Cykl w relacji wyprowadzania (błędne koło). |
| `WEZEL_BEZ_PEWNOSCI` | ostrzeżenie | Węzeł bez wymaganego poziomu pewności. |

**Kody koperty:** `SPRAWA_NIEZNANA` (najpierw `sprawa-init`), `BLAD_WEWNETRZNY` (powtórz raz).

---

## 5. Zależności

- **Repo:** odczyt grafu z `.danaco-index` (warstwa `danaco_graf.integralnosc`). **LEX/Hub:** brak.

---

## 6. Powiązany etap / komponent

- Etapy: **akta**, **ratio**, **sad**, **orchestrator**. Komponenty: `akta-group/danaco-proof`, `ratio-group/danaco-subsumpcja`.
- Bramki: **7** (kompletność/spójność), wejście do oceny siły S (P8).

---

## 7. Uwagi metodyczne (learning)

**Błąd vs ostrzeżenie — co blokuje:** problemy wagi `blad` (sieroty, cykle, złe typy) **muszą** być
naprawione przed dalszą pracą — łamią logikę. Ostrzeżenia (np. brak pewności) to dług jakości: napraw
zanim wejdziesz w ocenę siły linii (pewność jest składnikiem formuły S), ale nie blokują samego grafu.

**Kiedy walidować:** **po każdym** `sprawa-podgraf` w etapie budującym graf (akta/ratio) i **przed**
eksportem orchestratora. Walidacja jest tania (RO) — uruchamiaj często, nie raz na końcu.

**Cykl `wynika_z` to czerwona flaga rozumowania:** jeśli pojawia się błędne koło, twoja konstrukcja
logiczna jest wadliwa u podstaw — nie „obejdź" walidacji, tylko przebuduj łańcuch wyprowadzeń
(każda teza wynika z **wcześniejszych** przesłanek, nie z samej siebie).

**Sprzężenie z projekcją:** `sprawa-projekcja` pokazuje `ostatnia_walidacja`; jeśli ≠ OK, najpierw
uruchom `sprawa-waliduj`, napraw błędy, dopiero potem buduj na grafie.

---

## 8. Powiązania

- [`danaco-tool-sprawa-podgraf`](danaco-tool-sprawa-podgraf.md) · [`danaco-tool-sprawa-projekcja`](danaco-tool-sprawa-projekcja.md)
- Indeks: [`../_index.md`](../_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
