---
name: danaco-tool-proof
description: >-
  Narzędzie MCP — buduje macierz teza-dowód-pinpoint i nakłada na nią rozkład ciężaru dowodu
  wg art. 6 KC i art. 232 KPC. Na wejściu przyjmuje listę tez ze wskazaniem strony obciążonej
  oraz listę dowodów z pinpointem i mocą dowodową, na wyjściu zwraca macierz pokrycia, luki
  (fakty bez dowodu, dowody bez tezy), przerzucenia ciężaru z domniemań oraz werdykt PASS lub
  FAIL. Wskazuje dokładnie, kto musi udowodnić tezę, czym i gdzie brakuje dowodu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-proof — specyfikacja narzędzia

> Mapa **tez i dowodów** — rozkład ciężaru dowodu, wykrycie luk (fakt bez dowodu /
> dowód bez faktu). Egzekutor art. 6 KC w warstwie operacyjnej.

---

## 1. Tożsamość narzędzia

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-proof` |
| **Alias rozpoznawczy** | `tool` |
| **Alias engine (underscore)** | *silnik wewnętrzny* etapu akta (mapa dowodowa M6); wynik → `vault.akta.mapa_dow`. |
| **Rodzina** | SPECJALISTYCZNE (silnik analityczny etapu **akta**) |
| **Tryb** | **RO** |
| **Powiązany etap / komponent** | **akta** · `danaco-mod-mapa-dowodowa` (M6) · komponent `danaco-proof` (akta-group) |
| **Bramki** | **2** (pokrycie dowodowe) · **7** (spójność teza↔dowód) |

---

## 2. Cel i rola (metodyka)

Proof buduje **macierz teza → dowód → pinpoint** i nakłada na nią **rozkład ciężaru
dowodu**. Odpowiada na trzy pytania, od których zależy wynik sprawy:

1. **Kto** ma udowodnić daną tezę? (rozkład ciężaru)
2. **Czym** ją udowodni? (dowód + pinpoint)
3. **Gdzie są luki?** (fakt sporny bez dowodu / dowód bez tezy)

### Podstawa prawna

- **Art. 6 KC** — ciężar udowodnienia faktu spoczywa na tym, kto z faktu wywodzi
  skutki prawne.
- **Art. 232 KPC** — ciężar przedstawiania dowodów; sąd co do zasady nie działa z urzędu.
- **Lex specialis / domniemania** — przerzucenie ciężaru (np. art. 471 KC — domniemanie
  winy dłużnika; art. 6 ust. 1 ustawy konsumenckiej). Proof oznacza, gdzie ciężar
  jest przerzucony.

---

## 3. Parametry wejściowe

| Nazwa | Typ | Wymag. | Opis |
|---|---|:--:|---|
| `tezy` | `array<object>` | **TAK** | `[{teza, strona_obciazona: powod\|pozwany, status}]`. |
| `dowody` | `array<object>` | **TAK** | `[{id, opis, pinpoint, moc: dokument_urzedowy\|prywatny\|zeznania\|opinia}]`. |
| `domniemania` | `array<object>` | nie | `[{norma, skutek: przerzucenie_ciezaru}]`. |

**Format wejścia:** JSON.

---

## 4. Format wyjścia (koperta)

```json
{ "ok": true, "wersja": "1.0", "ostrzezenia": [], "dane": {
  "macierz": [
    {"teza": "Niewykonanie umowy", "ciezar": "powod",
     "dowody": [{"id": "Zał.4", "pinpoint": "s.2", "moc": "prywatny"}],
     "pokrycie": "PEŁNE"}
  ],
  "luki": {
    "fakty_bez_dowodu": [{"teza": "Wysokość szkody", "ciezar": "powod"}],
    "dowody_bez_tezy":  [{"id": "Zał.9", "opis": "korespondencja"}]
  },
  "przerzucenia_ciezaru": [{"teza": "Brak winy", "norma": "art. 471 KC", "na": "pozwany"}],
  "werdykt": "PASS"
}}
```

`pokrycie ∈ PEŁNE | CZĘŚCIOWE | BRAK`; `werdykt = FAIL`, gdy istnieje teza obciążająca
naszą stronę z `pokrycie: BRAK`.

---

## 5. Kody błędów

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `E_PROOF_001` | Brak tez (dekompozycja niewykonana) | FAIL — wymuszenie M4 (diagnostic). |
| `E_PROOF_002` | Teza obciążająca naszą stronę bez dowodu (`pokrycie: BRAK`) | bramka 2 FAIL — wniosek dowodowy lub rewizja linii. |
| `E_PROOF_003` | Dowód bez pinpointu | naruszenie R3 — uzupełnij pinpoint (re-OCR / `lex-wiernosc`). |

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

- **Repo:** wejście `vault.akta.dekompozycja` (tezy) + `index_dok` (dowody);
  wyjście `vault.akta.mapa_dow`.
- **Narzędzia:** konsumowane przez `danaco-tool-korelacje` (teza_vs_dowod), strategię
  (luki → wnioski dowodowe), redakcję (sekcja D — uzasadnienie faktyczne).
- **Hub:** brak bezpośredniej.

---

## 8. Reguły brzegowe i uwagi metodyczne (learning)

- **Luka po naszej stronie = czerwone światło.** Teza obciążająca nas bez dowodu musi
  skutkować wnioskiem dowodowym lub rewizją linii — nigdy „przejdzie samo".
- **Dowód bez tezy = potencjał lub balast.** Może być atutem (nieoczywista teza) albo
  szumem; oznacz, nie usuwaj.
- **Moc dowodu** wpływa na siłę linii (P8) — dokument urzędowy > prywatny > zeznania.
  Proof dostarcza moc; ważenie należy do armaty.

> **Jak myśleć jak prawnik:** wygrywa nie ten, kto ma rację, lecz ten, kto **udowodni**.
> Proof to bezlitosny rachunek: dla każdej tezy — kto musi, czym może, gdzie braknie.

**Powiązania:** `../../stages/akta/modules/danaco-mod-mapa-dowodowa.md` ·
`../../stages/akta/learning/mapa-faktow-dowodow.md` ·
`../../stages/akta/learning/ciezar-dowodu.md` · `danaco-tool-diagnostic.md` ·
`danaco-tool-korelacje.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
