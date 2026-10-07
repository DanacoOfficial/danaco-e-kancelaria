---
name: danaco-tool-hub-akta-lista
description: >-
  Kontrakt API narzędzia hub_akta_lista (RO) w komponencie tools/hub mostu danaco-most.
  Zwraca spis dokumentów i artefaktów (pisma, analizy, audyty) z katalogu sprawy w vault,
  z filtrowaniem po typie, etapie i zakresie dat modyfikacji. Opisuje parametry wejścia
  (sygnatura lub katalog_sprawy), format koperty envelope v1.0 z polem artefakty i sha256,
  kody błędów E_HUBAKTALIST_001-003, kontrakt I/O (idempotentny odczyt, timeout 5000 ms)
  oraz powiązania z hub-podejmij, hub-plan i hub-sync.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-hub-akta-lista — specyfikacja API

## 0. Czym jest ten plik

Kontrakt API **listy akt** dla wskazanej sprawy. Zwraca strukturę plików i artefaktów
(dokumenty, pisma, raporty, ślady audytu) z katalogu sprawy w vault lokalnym HUB.
Używany przez presety wymagające wglądu w istniejące akta przed podjęciem zlecenia
(np. preset `analiza`, `etap`, `wokanda`) oraz przez UI HUB do renderowania widoku akt.

---

## 1. Tożsamość

| Pole | Wartość |
|---|---|
| Nazwa kanoniczna | `danaco-tool-hub-akta-lista` |
| Alias engine | `hub_akta_lista` |
| Rodzina | `hub_` |
| Tryb | RO |
| Cel | Spis dokumentów i artefaktów sprawy z katalogu lokalnego vault/sprawy; obsługa filtrowania wg typu, etapu, daty. |
| Powiązany etap/komponent | Pętla most-Hub (wywołanie w ramach presetu lub przez UI HUB). Kanał 2. |
| Zależności | `katalog_sprawy` (z `hub-plan` lub przekazany wprost); `vault.json` (metadane). |

---

## 2. Parametry wejścia

| Nazwa | Typ | Wymagalność | Opis | Przykład |
|---|---|---|---|---|
| `sygnatura` | string | **wymagany** (jeśli brak `katalog_sprawy`) | Sygnatura sprawy — narzędzie rozwiązuje ścieżkę z konfiguracji. | `"I C 123/26"` |
| `katalog_sprawy` | string (path) | **wymagany** (jeśli brak `sygnatura`) | Bezpośrednia ścieżka katalogu sprawy. | `"/srv/danaco/sprawy/I_C_123_26"` |
| `typ` | string | opcjonalny | Filtr typu artefaktu: `pismo\|audyt\|analiza\|termin\|wszystko`. Domyślnie `wszystko`. | `"pismo"` |
| `etap` | string | opcjonalny | Filtr etapu: np. `I\|II\|III`. Pusty = wszystkie etapy. | `"I"` |
| `od_daty` | string (ISO-8601) | opcjonalny | Dolna granica daty modyfikacji. | `"2026-01-01"` |
| `do_daty` | string (ISO-8601) | opcjonalny | Górna granica daty modyfikacji. | `"2026-12-31"` |

**Format wejścia:** JSON. Wymagane jest podanie `sygnatura` LUB `katalog_sprawy` (lub obu — wtedy
`katalog_sprawy` ma pierwszeństwo).

---

## 3. Format wyjścia (koperta envelope v1.0)

```json
{
  "ok": true, "wersja": "1.0",
  "dane": {
    "sygnatura": "I C 123/26",
    "katalog_sprawy": "/srv/danaco/sprawy/I_C_123_26",
    "liczba_artefaktow": 3,
    "artefakty": [
      {
        "typ": "pismo",
        "format": "docx",
        "sciezka": "/srv/danaco/sprawy/I_C_123_26/pisma/pozew_v2.docx",
        "sha256": "a3f9...",
        "etap": "I",
        "data_modyfikacji": "2026-06-28T10:14:00Z",
        "opis": "Pozew — wersja 2 po akceptacji briefu"
      }
    ]
  },
  "ostrzezenia": []
}
```

| Pole `dane.*` | Typ | Opis |
|---|---|---|
| `sygnatura` | string | Rozwiązana sygnatura sprawy. |
| `katalog_sprawy` | string | Ścieżka katalogu sprawy (bezwzględna). |
| `liczba_artefaktow` | int | Liczba artefaktów spełniających kryteria filtrów. |
| `artefakty` | array | Lista artefaktów: `typ`, `format`, `sciezka`, `sha256`, `etap`, `data_modyfikacji`, `opis`. |

**Błąd:** koperta `ok:false`.

---

## 4. Kody błędów

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `E_HUBAKTALIST_001` | Sprawa nieznana — `sygnatura` nie istnieje w vault ani w katalogu sprawy. | Eskaluj do operatora; nie zgaduj ścieżki. |
| `E_HUBAKTALIST_002` | Katalog sprawy nieosiągalny (brak uprawnień / brak ścieżki). | Eskaluj; sprawdź konfigurację ścieżki `sprawy` w `hub-plan`. |
| `E_HUBAKTALIST_003` | Filtr `typ` nieznany. | Zwróć listę dostępnych typów; nie filtruj. |
| `KOD_BLAD_WEWNETRZNY` | Nieobsłużony wyjątek. | Retry ×1. |

---

## 5. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| Idempotentność | TAK (RO — czysty odczyt katalogu/vault). |
| Timeout | 5 000 ms |
| Retry | TAK przy `KOD_BLAD_WEWNETRZNY` (max 1). |
| Efekty uboczne | Brak. |

---

## 6. Powiązania

- Poprzednik typowy: `hub-podejmij` (podjęcie zlecenia) lub `hub-plan` (w presetach przeglądowych)
- Następnik typowy: wykonanie narzędzi presetu na wskazanych artefaktach
- Sync vault (metadane artefaktów): `danaco-tool-hub-sync`
- Most (kontrakt wywołania): [`../../contract.md`](../../contract.md)
- SKILL komponentu: [`../../SKILL.md`](../../SKILL.md)

---

## 7. Uwagi metodyczne

`hub-akta-lista` to **punkt wglądu w stan sprawy** przed podjęciem działania. Presety operujące
na istniejących dokumentach (analiza, etap, wokanda) POWINNY wywołać to narzędzie przed
generowaniem nowych artefaktów, by uniknąć powielania lub konfliktu wersji.

Narzędzie jest RO i nie modyfikuje struktury akt. SHA256 każdego artefaktu pozwala weryfikować
integralność pliku bez jego odczytu.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../../../LICENSE). Kontakt: support@danaco-core.pl*
