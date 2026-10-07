---
name: danaco-index
description: >-
  Schemat opisowy pliku prawdy danaco-index — repertorium dokumentów wejściowych
  sprawy: identyfikator, hash SHA-256, metadane klasyfikacyjne i warunkowe
  streszczenia dla każdego dokumentu. Rozdziela materiał dowodowy od jego oceny
  w vault, określa własność i prawa dostępu, strukturę id_dokumentu, cykl życia
  wpisu (nowy/przetworzony/delta), powiązanie z TBD-01 i TBD-06 oraz reguły
  brzegowe: immutowalność id, weryfikacja hash, append zamiast nadpisania.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Schemat danaco-index (katalog akt sprawy)

> Katalog dokumentów wejściowych sprawy: repertorium „co wpłynęło", z hashami i
> (warunkowo) streszczeniami per dokument. Plik prawdy nr 2 — obok
> [`danaco-vault`](_vault-master-schema.md) i [`danaco-log`](danaco-log-schema.md).

---

## 1. ROLA I CEL

`danaco-index` to **spis akt** sprawy — odrębny od `danaco-vault`, bo pełni inną funkcję:
vault zawiera *wnioski analityczne* (produkt rozumowania), index zawiera *surowy materiał
wejściowy* (dokumenty, które wpłynęły do sprawy). Rozdział ten odpowiada procesowemu
rozróżnieniu między **materiałem dowodowym** a **jego oceną**.

Index jest **kotwicą tożsamości dokumentu**: każdy dokument otrzymuje stabilne `id`, hash
SHA-256 (integralność: czy plik nie został podmieniony) i metadane klasyfikacyjne. To na
tych `id` operują kotwice 5-elementowe w `vault.ratio` (element DOWÓD → pinpoint do
dokumentu z index). Bez index nie da się zbudować audytowalnej ścieżki teza → dowód → źródło.

### Metodyka prawnicza

Index realizuje wymóg **art. 6 KC** (rozkład ciężaru dowodu) operacyjnie: mapa dowodowa
w `vault.akta` wskazuje, który dokument z index dowodzi której tezy. Hash dokumentu jest
zabezpieczeniem **autentyczności** — przy doręczeniu elektronicznym lub składaniu przez EPU
suma kontrolna pozwala wykazać, że złożony dokument jest tożsamy z zewidencjonowanym.

---

## 2. WŁASNOŚĆ I PRAWA DOSTĘPU

```
WŁAŚCICIEL:   danaco-rejestr (komponent infra-group; działa pod nadzorem orchestratora)
ZMIANA:       TYLKO przy nowych dokumentach (NIE per etap analityczny)
```

| Podmiot | Prawo | Uzasadnienie |
|---|---|---|
| `danaco_orchestrator` | **READ + WRITE (append per nowy dokument)** | właściciel plików prawdy; zatwierdza wpis |
| `danaco-rejestr` | **WRITE (operacyjny właściciel katalogu)** | komponent prowadzący repertorium |
| `danaco-agent-akta` | **READ + sygnalizacja „nowy dokument"** | wykrywa nowe dokumenty, zgłasza orchestratorowi; NIE pisze sam |
| `danaco-agent-[inne]` | **READ ONLY** | korzystają z `id` jako pinpointów |
| `danaco-most` (Hub) | **READ** | prezentacja katalogu akt |

> **Reguła:** index zmienia się **tylko gdy pojawia się nowy dokument** — nie przy każdym
> etapie. Etap analityczny (ratio, strategia) *czyta* index, ale go nie modyfikuje. Jedyny
> etap, który sygnalizuje nowe dokumenty, to `akta` (i delegatura delta każdego etapu, gdy
> zapalnikiem jest nowy dokument).

---

## 3. STRUKTURA — `id_dokumentu → metadane`

```json
{
  "index": {
    "id_sprawy": "DNC-2026-000123",
    "dokumenty": {
      "DOC-001": {
        "id":          "DOC-001",
        "nazwa":       "pozew_2026-03-12.pdf | Pozew o zapłatę",
        "data":        { "data_dokumentu": "2026-03-12", "data_zlozenia": "2026-03-14" },
        "typ":         "pismo_procesowe",
        "hash":        "sha256:9f2c…",
        "zrodlo":      "VPS:/srv/danaco/akta/DNC-2026-000123/pozew_2026-03-12.pdf",
        "streszczenie": {
          "temat":     "Powód dochodzi 84 000 zł tytułem kary umownej za zwłokę w wykonaniu umowy.",
          "tresc_kl":  [
            "podstawa: § 8 ust. 2 umowy z 2025-01-10",
            "zwłoka 42 dni × 2000 zł/dzień",
            "powód twierdzi: brak protokołu odbioru = niewykonanie"
          ],
          "cytaty": [
            { "tekst": "Zamawiający odstąpił od umowy z winy Wykonawcy",
              "pinpoint": "str. 4, akapit 2" }
          ]
        },
        "status":      "przetworzony"
      },
      "DOC-002": {
        "id":          "DOC-002",
        "nazwa":       "wyrok_SO_2026-06-20.pdf | Wyrok Sądu Okręgowego",
        "data":        { "data_dokumentu": "2026-06-20", "data_zlozenia": "2026-06-25" },
        "typ":         "orzeczenie",
        "hash":        "sha256:1a8b…",
        "zrodlo":      "VPS:/srv/danaco/akta/DNC-2026-000123/wyrok_SO_2026-06-20.pdf",
        "streszczenie": null,
        "status":      "delta"
      }
    }
  }
}
```

### Pola — typy, semantyka, walidacja

| Pole | Typ | Semantyka | Reguła walidacji |
|---|---|---|---|
| `id` | string | unikalny identyfikator dokumentu (`DOC-NNN`) | unikalny w obrębie sprawy; immutowalny |
| `nazwa` | string | nazwa pliku + tytuł czytelny | niepusty; format `plik | tytuł` |
| `data.data_dokumentu` | date (ISO) | data widniejąca na dokumencie | ISO-8601; ≤ dziś |
| `data.data_zlozenia` | date (ISO) | data wpływu/złożenia | ISO-8601; ≥ data_dokumentu |
| `typ` | enum | klasa dokumentu | ∈ {`pismo_procesowe`, `orzeczenie`, `dowod`, `opinia`, `inne`} |
| `hash` | string | SHA-256 zawartości pliku | format `sha256:[64 hex]`; weryfikowalny |
| `zrodlo` | string | ścieżka VPS do pliku źródłowego | niepusta; lokalizacja istnieje |
| `streszczenie` | object\|null | sekcja per-dokument | `null` jeśli `danaco-streszczenia` nieuruchomiony (⚠ TBD-01) |
| `streszczenie.temat` | string | 1 zdanie — istota dokumentu | ≤ 200 znaków, 1 zdanie |
| `streszczenie.tresc_kl` | array<string> | kluczowe tezy/fakty | ≥ 1 element |
| `streszczenie.cytaty` | array<object> | cytaty z pinpointem | każdy `{tekst, pinpoint}` |
| `status` | enum | stan przetworzenia | ∈ {`nowy`, `przetworzony`, `delta`} |

---

## 4. CYKL ŻYCIA WPISU

```
   nowy plik na VPS
        │
        ▼
  danaco-agent-akta wykrywa  ──── sygnalizacja "nowy dokument" ───►  orchestrator
        │                                                                  │
        │                                              WRITE (append) przez danaco-rejestr
        │                                                                  │
   status: "nowy" ───► OCR + hash + (streszczenie if TBD-01) ───►  status: "przetworzony"
                                                                          │
                          (przy sesji delta z nowym dokumentem)  ───►  status: "delta"
```

- **`nowy`** — dokument zewidencjonowany, jeszcze nieprzetworzony przez `akta`.
- **`przetworzony`** — `akta` wykonała OCR, hash, rekonstrukcję; dokument wszedł do analizy.
- **`delta`** — dokument wprowadzony w sesji `danaco-delta` (zapalnik = nowy dokument);
  oznaczenie pozwala odróżnić materiał biegu bazowego od materiału przyrostowego.

---

## 5. POWIĄZANIE Z TBD-01 (streszczenia per-dokument)

Sekcja `streszczenie` jest **warunkowa**: wypełniana wyłącznie, gdy uruchomiony jest
komponent `danaco-streszczenia` (⚠ TBD-01, status: WYSOKI — patrz
`../tbd/tbd-01-streszczenia-impl.md`). Gdy komponent nieaktywny → `streszczenie: null`,
a `tresc_kl`/`cytaty` pochodzą z analizy `akta` zapisanej w `vault.akta.index_dokumentow`.

> **Reguła brzegowa:** brak streszczenia w index NIE blokuje pipeline'u — bramka 2
> (pokrycie dowodowe) operuje na mapie dowodowej z `vault.akta`, nie na streszczeniach
> z index. Streszczenia są wygodą operatora/Hub, nie warunkiem procesowym.

---

## 6. POWIĄZANIE Z TBD-06 (formalne JSON Schema)

Niniejszy plik to schemat **opisowy/metodyczny**. Formalny `JSON Schema` (draft 2020-12)
dla `danaco-index` — z `required`, `enum`, wzorcami (`pattern` dla hash i dat) — powstaje
w ramach **TBD-06** (`../tbd/tbd-06-vault-json-schema.md`, status: KRYTYCZNY) przed produkcją
parsera Hub w `danaco-most`. Tabela typów z §3 jest bezpośrednim wkładem do tego JSON Schema:

```jsonc
// szkic fragmentu JSON Schema (do finalizacji w TBD-06)
"hash": { "type": "string", "pattern": "^sha256:[0-9a-f]{64}$" },
"typ":  { "enum": ["pismo_procesowe","orzeczenie","dowod","opinia","inne"] },
"status": { "enum": ["nowy","przetworzony","delta"] }
```

---

## 7. REGUŁY BRZEGOWE I PUŁAPKI

1. **Index ≠ vault.** Nie wolno wpisywać do index wniosków analitycznych — tylko metadane
   materiału. Wniosek („dokument dowodzi zwłoki") należy do `vault.akta`, nie do index.
2. **`id` jest immutowalny.** Raz nadany identyfikator dokumentu nigdy się nie zmienia —
   bo na nim wiszą pinpointy w kotwicach 5-elementowych. Podmiana `id` = zerwanie audytu.
3. **Hash weryfikuje autentyczność.** Niezgodność hash przy ponownym odczycie pliku = sygnał
   podmiany → STOP + `error_log` w `danaco-log`.
4. **Append, nie nadpisanie.** Nowy dokument = nowy wpis; korekta metadanych = nowa wersja
   wpisu z zachowaniem śladu (spójne z zasadą wersjonowania).
5. **`akta` sygnalizuje, orchestrator zapisuje.** Agent nie pisze do index bezpośrednio —
   utrzymanie jednego punktu autoryzacji zapisu (spójne z modelem własności vault).

---

## 8. LEARNING — INDEX JAKO FUNDAMENT PINPOINTU

> **Zasada:** „Twierdzenie bez przypisanego `id` dokumentu i pinpointu jest procesowo bezbronne."

Cała wartość dowodowa pisma Danaco opiera się na łańcuchu:
`teza (vault.ratio.subsumpcja) → DOWÓD = id dokumentu (danaco-index) → pinpoint (str./akapit)`.

- **Kontrprzykład:** strategia powołuje się na „korespondencję stron", ale w index nie ma
  zewidencjonowanego e-maila → bramka 2 FAIL (pokrycie dowodowe), bo nie ma czego wskazać palcem.
- **Wzorzec:** każdy fakt w mapie dowodowej `vault.akta` wskazuje konkretny `DOC-NNN` +
  pinpoint. Index dostarcza stabilnego adresu; vault dostarcza interpretacji.

---

## 9. POWIĄZANIA

- Schemat master vault: [`_vault-master-schema.md`](_vault-master-schema.md)
- Dziennik: [`danaco-log-schema.md`](danaco-log-schema.md)
- Wersjonowanie: [`versioning.md`](versioning.md)
- Właściciel katalogu: `../components/infra-group/danaco-rejestr/`
- Schemat akta (konsument index): [`agent-vault-schemas/av-akta.md`](agent-vault-schemas/av-akta.md)
- TBD: `../tbd/tbd-01-streszczenia-impl.md` · `../tbd/tbd-06-vault-json-schema.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
