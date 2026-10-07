---
name: danaco-tool-diagnostic
description: >-
  Narzędzie MCP — silnik deep analysis dekomponujący narrację sprawy na sześć wymiarów:
  faktyczny, prawny, dowodowy, procesowy, konstytucyjny i strategiczny. Na wejściu przyjmuje
  rekonstrukcję trójwarstwową oraz index dokumentów, na wyjściu zwraca ustrukturyzowaną
  dekompozycję dla każdego wymiaru wraz z werdyktem kompletności pokrycia. Zamienia surowy materiał
  dowodowy w mapę pod subsumpcję i strategię, zasilając dalsze narzędzia etapu akta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-diagnostic — specyfikacja narzędzia

> Silnik **deep analysis** — 6-wymiarowa dekompozycja narracji akt. Zamienia surowy
> materiał dowodowy w ustrukturyzowaną mapę pod subsumpcję i strategię.

---

## 1. Tożsamość narzędzia

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-diagnostic` |
| **Alias rozpoznawczy** | `tool` |
| **Alias engine (underscore)** | *silnik wewnętrzny* etapu akta (dekompozycja M4); nie wystawiony jako samodzielne narzędzie MCP — wynik wpływa do `vault.akta.dekompozycja`. |
| **Rodzina** | SPECJALISTYCZNE (silnik analityczny etapu **akta**) |
| **Tryb** | **RO** |
| **Powiązany etap / komponent** | **akta** · `danaco-mod-dekompozycja` (M4) · komponent `danaco-diagnostic` (akta-group) |
| **Bramki** | **2** (kompletność dekompozycji) · **7** (spójność) |

---

## 2. Cel i rola (metodyka)

Diagnostic rozkłada narrację sprawy na **6 wymiarów**, aby żaden istotny aspekt nie
umknął przed budową linii. To „prześwietlenie" akt — przejście od opowieści klienta
do struktury, na której można egzekwować ciężar dowodu i subsumpcję.

### 6 wymiarów dekompozycji

| # | Wymiar | Pytanie wiodące | Podstawa |
|---|---|---|---|
| 1 | **faktyczny** | Co się wydarzyło? (oś W1) | art. 227 KPC — fakty istotne |
| 2 | **prawny** | Pod jaką normę to podpada? | hipoteza normy → ratio |
| 3 | **dowodowy** | Czym to udowodnię? | art. 6 KC, 232 KPC |
| 4 | **procesowy** | Jaki tryb / instancja / termin? | reżim KPC/KPK/KPA |
| 5 | **konstytucyjny** | Czy jest problem zgodności? | art. 8 Konstytucji — [warunkowy] |
| 6 | **strategiczny** | Gdzie jest punkt nośny / ryzyko? | model siły linii (P8) |

---

## 3. Parametry wejściowe

| Nazwa | Typ | Wymag. | Opis |
|---|---|:--:|---|
| `narracja` | `object` | **TAK** | Rekonstrukcja 3-warstwowa: `{chronologia, fakty, argumentacja}`. |
| `index_dok` | `array<object>` | **TAK** | Index dokumentów akt (pinpointy). |
| `wymiary` | `array<string>` | nie | Podzbiór wymiarów do analizy (domyślnie wszystkie 6). |

**Format wejścia:** JSON.

---

## 4. Format wyjścia (koperta)

```json
{ "ok": true, "wersja": "1.0", "ostrzezenia": [], "dane": {
  "dekompozycja": {
    "faktyczny":      {"wezly": [{"fakt": "...", "pinpoint": "...", "status": "sporne"}]},
    "prawny":         {"hipotezy_norm": ["art. 471 KC"]},
    "dowodowy":       {"tezy_dowody": [{"teza": "...", "dowody": ["Zał.7"]}], "luki": ["..."]},
    "procesowy":      {"rezim": "cywilny", "tryb": "procesowy", "instancja": "I"},
    "konstytucyjny":  {"problem": null},
    "strategiczny":   {"punkt_nosny": "...", "ryzyko": "..."}
  },
  "kompletnosc": {"wymiarow_pokrytych": 6, "werdykt": "PASS"}
}}
```

---

## 5. Kody błędów

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `E_DIAGNOSTIC_001` | Brak narracji (rekonstrukcja niewykonana) | FAIL — wymuszenie M3 (rekonstrukcja). |
| `E_DIAGNOSTIC_002` | Wymiar faktyczny pusty (brak osi czasu) | bramka 2 FAIL — oś W1 obligatoryjna. |
| `E_DIAGNOSTIC_003` | Wymiar dowodowy bez przypiętych pinpointów | ostrzeżenie + luki do `mapa_dowodowa` (M6). |

---

## 6. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| idempotentność | TAK |
| timeout | 30 000 ms |
| retry | NIE |
| efekty uboczne | brak (RO) |

---

## 7. Zależności

- **Repo:** wejście `vault.akta.rekonstrukcja`; wyjście `vault.akta.dekompozycja`.
- **Narzędzia:** karmi `danaco-tool-proof` (wymiar dowodowy) i `danaco-tool-korelacje`
  (wymiar faktyczny → pinpointy); strategiczny → armata (strategia M2).
- **Hub:** brak bezpośredniej.

---

## 8. Reguły brzegowe i uwagi metodyczne (learning)

- **Wymiar konstytucyjny jest warunkowy** — uruchamiany tylko, gdy istnieje realny
  problem zgodności (nie na każdej sprawie). Pusty `problem` ≠ błąd.
- **Diagnostic nie buduje linii** — dostarcza struktury; wybór linii to strategia.
- **Każdy fakt sporny** musi przejść do wymiaru dowodowego (czym go udowodnię) —
  fakt sporny bez dowodu to luka, nie atut.

> **Jak myśleć jak prawnik:** dobry prawnik widzi sprawę jednocześnie w sześciu
> warstwach. Diagnostic wymusza ten nawyk — nie pozwala zatrzymać się na „co się stało",
> dopóki nie odpowie też „czym to udowodnię i gdzie mogę przegrać".

**Powiązania:** `../../stages/akta/modules/danaco-mod-dekompozycja.md` ·
`../../stages/akta/learning/dekompozycja-narracji.md` · `danaco-tool-proof.md` ·
`danaco-tool-korelacje.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
