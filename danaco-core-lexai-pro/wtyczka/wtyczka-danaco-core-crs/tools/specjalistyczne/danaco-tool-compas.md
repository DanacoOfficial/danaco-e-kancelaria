---
name: danaco-tool-compas
description: >-
  Narzędzie MCP — silnik COVERAGE mierzący kompletność i wewnętrzną spójność akt sprawy
  przed dalszą pracą prawniczą. Na wejściu przyjmuje index dokumentów z pinpointami,
  na wyjściu zwraca liczbę wczytanych dokumentów, dokumentów z pinpointem, wykryte
  niespójności oraz listę luk (fakt bez dowodu, dowód bez tezy). Egzekwuje progi ilościowe
  (P2) jako dane wejściowe dla bramki 2 — sam nie wydaje wiążącego werdyktu PASS/FAIL.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-compas — specyfikacja narzędzia

> Silnik **COVERAGE** — pomiar kompletności i spójności akt; egzekutor **progów
> ilościowych** (P2) bramki 2.

---

## 1. Tożsamość narzędzia

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-compas` |
| **Alias rozpoznawczy** | `tool` |
| **Alias engine (underscore)** | *silnik wewnętrzny* — uruchamiany przez agenta akta w toku M1; nie wystawiony jako samodzielne narzędzie MCP (pomiary wpływają do `gate_audyt` rodziny `gate_`). |
| **Rodzina** | SPECJALISTYCZNE (silnik analityczny etapu **akta**) |
| **Tryb** | **RO** |
| **Powiązany etap / komponent** | **akta** · `danaco-mod-ocr` (M1) · komponent `danaco-compas` (akta-group) |
| **Bramki** | **2** (pokrycie dowodowe) · **7** (integralność indeks↔vault) |

---

## 2. Cel i rola (metodyka)

COVERAGE jest **miarą, nie sądem**. Mierzy, czy zbiór akt jest dość kompletny i
wewnętrznie spójny, by można było na nim oprzeć rozumowanie prawnicze. Decyzję
PASS/FAIL podejmuje **bramka 2** (`danaco-tool-gate-audyt`) — compas dostarcza liczb.

Realizuje **P2 (progi ilościowe egzekwowane)** — przeciwdziała „dryfowi prozy w górę",
w którym opis akt twierdził kompletność bez pokrycia liczbowego. Progi pochodzą z
metodyki **rekonstrukcji 3-warstwowej** (`stages/akta/learning/rekonstrukcja-warstwowa.md`).

### Podstawa metodyczna

- **Art. 6 KC / art. 232 KPC** — rozkład ciężaru dowodu: każdy fakt obciążający musi
  mieć przypisany dowód. Compas mierzy *fakty bez dowodu* i *dowody bez faktu* (luki).
- **Pinpoint jako jednostka pokrycia** — dokument liczy się do pokrycia tylko, gdy ma
  pinpoint (strona/akapit). Bez pinpointu jest „obecny", ale niewykorzystywalny w piśmie.

---

## 3. Parametry wejściowe

| Nazwa | Typ | Wymag. | Opis |
|---|---|:--:|---|
| `dokumenty` | `array<object>` | **TAK** | Index dokumentów akt: `[{id, hash, streszczenie, klasyfikacja, pinpoint?}]`. |
| `progi` | `object` | nie | `{min_wczytanych:30, min_z_pinpointem:15, min_kluczowych:5, min_sprzecznosci:3}`. |

**Format wejścia:** JSON.

---

## 4. Format wyjścia (koperta)

```json
{ "ok": true, "wersja": "1.0", "ostrzezenia": [], "dane": {
  "coverage": {"wczytanych": 34, "z_pinpointem": 19, "kluczowych": 6, "pinpointy_faktyczne": 41},
  "niespojnosci": [
    {"dokument_a": "Faktura 12", "dokument_b": "Zał.3", "opis": "rozbieżność kwoty",
     "typ": "teza_vs_dowod"}
  ],
  "werdykt_progow": "PASS",
  "luki": ["Fakt: opóźnienie dostawy — brak dowodu", "Dowód Zał.9 — brak przypisanej tezy"]
}}
```

`werdykt_progow = FAIL` gdy którykolwiek próg niespełniony (informacyjnie — wiążącą
decyzję wydaje bramka 2).

---

## 5. Kody błędów

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `E_COMPAS_001` | Pusty zbiór dokumentów (akta niewczytane) | FAIL — wymuszenie OCR/ekstrakcji (M1). |
| `E_COMPAS_002` | Dokumenty bez `hash` (brak integralności) | odmowa pomiaru — wymuszenie `danaco-tool-hash`. |
| `E_COMPAS_003` | Niespójność indeksu z vault | alert integralności → bramka 7. |

---

## 6. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| idempotentność | TAK |
| timeout | 20 000 ms |
| retry | NIE |
| efekty uboczne | brak (RO) |

---

## 7. Zależności

- **Repo:** `vault.akta.index_dok`, `vault.akta.mapa_dow`; integralność z `danaco-index`.
- **Narzędzia:** `danaco-tool-hash` (warunek pomiaru), `danaco-tool-gate-audyt` (konsument).
- **Hub:** brak bezpośredniej.

---

## 8. Reguły brzegowe i uwagi metodyczne (learning)

- **Liczba ≠ jakość, ale brak liczby = brak pewności.** Compas nie ocenia trafności
  dowodu — ocenia, czy w ogóle istnieje i czy jest przypięty do faktu.
- **Próg to podłoga, nie sufit.** PASS na progu minimalnym oznacza „wolno pracować",
  nie „akta są mocne". Agent akta dąży powyżej progu.
- Progi domyślne (30/15/5/3) są **konfigurowalne per reżim** — sprawa karna o czyn
  z jednego zdarzenia może mieć niższy `min_wczytanych` niż wieloletni spór gospodarczy.

> **Jak myśleć jak prawnik:** zanim zbudujesz tezę, policz, czy masz czym ją udowodnić.
> Compas to ten odruch zamieniony w liczbę — *„ile faktów wisi bez dowodu?"*.

**Powiązania:** `../../stages/akta/modules/danaco-mod-ocr.md` ·
`../../stages/akta/learning/ciezar-dowodu.md` ·
`../orchestrator/danaco-tool-gate-audyt.md` *(jeśli obecny)* · `danaco-tool-proof.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
