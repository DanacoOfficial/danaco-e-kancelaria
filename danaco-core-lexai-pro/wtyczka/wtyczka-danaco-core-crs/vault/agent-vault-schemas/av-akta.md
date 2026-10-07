---
name: av-akta
description: >-
  Roboczy schemat JSON vaulta agenta etapu akta (av-akta), integrowany po PASS bramek 1, 2 i 7 do sekcji vault.akta. Definiuje pola: index_dokumentow z hashami i streszczeniami, rekonstrukcję trójwarstwową W1 chronologia, W2 mapa faktów, W3 argumentacja, dekompozycję narracji przeciwnika w sześciu wymiarach z parami adwersaryjnymi, hipotezy niewiarygodności silnika P1 z warunkiem obalenia, harmonogram terminów krytycznych oraz mapę dowodową z ciężarem dowodu i lukami dowodowymi.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Schemat danaco-agent-vault (akta) — etap DANACO AKTA

> Roboczy vault agenta etapu AKTA. Po PASS bramek (1·2·7) orchestrator przesiewa i integruje
> do [`vault.akta`](../_vault-master-schema.md).

---

## 1. ROLA SEKCJI

Etap AKTA przekształca **surowy materiał** (dokumenty z `danaco-index`) w **strukturę
analityczną**: rekonstrukcję 3-warstwową, dekompozycję narracji przeciwnika, harmonogram
i mapę dowodową. To tutaj rodzi się **silnik obalania wiarygodności** (P1) — hipotezy
niewiarygodności przeciwnika budowane z korelacji faktów (`danaco-tool-korelacje`).

### Metodyka prawnicza

- **Ciężar dowodu** — art. 6 KC: kto z faktu wywodzi skutek prawny, ten go dowodzi; mapa
  dowodowa operacjonalizuje rozkład ciężaru.
- **Rekonstrukcja 3-warstwowa** — W1 chronologia (kiedy), W2 mapa faktów/dowodów (co i czym),
  W3 argumentacja (jak interpretować) — odpowiada warstwom: stan faktyczny → materiał → ocena.
- **Dekompozycja narracji przeciwnika (6 wymiarów, pary adwersaryjne v7)** — analiza, jak
  przeciwnik buduje swoją wersję, by zidentyfikować jej słabe ogniwa.
- **Hipotezy niewiarygodności (P1)** — z korelacji faktów (np. sprzeczne daty, niespójne
  twierdzenia) buduje się tezę podważającą wiarygodność świadka/strony z warunkiem obalenia.

---

## 2. WŁASNOŚĆ I PRAWA

```
WRITE:  danaco-agent-akta → danaco-agent-vault (akta)
READ:   vault.case (strony, sygnatura, reżim), danaco-index (katalog z hashami), pliki z VPS
SYGNAŁ: "nowy dokument" → orchestrator (agent NIE pisze do index)
```

---

## 3. SCHEMAT (delegatura bazowa)

```json
{
  "agent_vault_akta": {
    "wywolanie": "bazowe",
    "index_dokumentow": [
      { "id": "DOC-001", "hash": "sha256:…",
        "streszczenie": { "temat": "…", "tresc_kl": ["…"], "cytaty": [ {"tekst":"…","pinpoint":"str.4 ak.2"} ] } }
    ],
    "rekonstrukcja_warstwy": {
      "W1_chronologia": [ { "data": "2025-01-10", "zdarzenie": "zawarcie umowy", "zrodlo": "DOC-001 str.1" } ],
      "W2_mapa_faktow": [ { "fakt": "brak protokołu odbioru", "dowody": ["DOC-001 str.4","DOC-004 str.2"], "status": "sporny" } ],
      "W3_argumentacja": [ { "teza": "niewykonanie ≠ nienależyte wykonanie", "podstawa_wstepna": "art. 471 KC" } ]
    },
    "dekompozycja_narracji": {
      "wymiary": {
        "faktyczny":   { "narracja_przeciwnika": "…", "slabe_ogniwa": ["data X sprzeczna z DOC-002"] },
        "prawny":      { "kwalifikacja_przeciwnika": "kara umowna art. 483 KC", "kontrpunkt": "miarkowanie art. 484 §2 KC" },
        "dowodowy":    { "dowody_przeciwnika": ["DOC-005"], "luki": ["brak dowodu zwłoki zawinionej"] },
        "chronologiczny": { "spojnosc_osi": "NIESPÓJNA — DOC-002 vs DOC-005" },
        "podmiotowy":  { "wiarygodnosc": "świadek A — interes w wyniku" },
        "celowosciowy":{ "logika_narracji": "maksymalizacja kary umownej" }
      },
      "pary_adwersaryjne_v7": [ { "teza_my": "…", "antyteza_oni": "…", "rozstrzygniecie": "…" } ]
    },
    "hipotezy_niewiarygodnosci": [
      { "teza": "Świadek A zeznaje niezgodnie z dokumentem z tej samej daty",
        "dowody_pinpoint": ["DOC-002 str.1 (data 2025-03-01)", "zeznanie A — protokół str.7 (data 2025-04-01)"],
        "warunek_obalenia": "wykazanie, że A nie mógł znać faktu z 2025-03-01 w dacie zeznania",
        "narzedzie": "danaco-tool-korelacje" }
    ],
    "harmonogram": {
      "os_czasu": [ { "data": "2026-03-14", "zdarzenie": "złożenie pozwu" } ],
      "terminy_krytyczne": [ { "nazwa": "odpowiedź na pozew", "data": "2026-04-30", "podstawa": "art. 205¹ KPC" } ]
    },
    "mapa_dowodowa": {
      "ciezar": { "powod_dowodzi": ["istnienie zobowiązania","wysokość szkody"], "pozwany_dowodzi": ["wykonanie","brak winy"] },
      "luki": [ { "teza": "wysokość szkody", "brak_dowodu": "brak faktury kosztów zastępczych" } ],
      "wnioski_dow": [ { "wniosek": "dowód z opinii biegłego", "teza": "wartość prac", "podstawa": "art. 278 KPC" } ]
    },
    "bramki": { "1": "PASS", "2": "PASS", "7": "PASS" }
  }
}
```

### Pola — typy, semantyka, walidacja

| Pole | Typ | Semantyka | Walidacja |
|---|---|---|---|
| `index_dokumentow[]` | array | katalog z hashami + streszczenia per-dok | każdy `id` istnieje w `danaco-index` |
| `rekonstrukcja_warstwy.W1/W2/W3` | array | 3 warstwy rekonstrukcji | każdy element z `zrodlo`/`dowody` (pinpoint) |
| `dekompozycja_narracji.wymiary` | object | 6 wymiarów analizy przeciwnika | wszystkie 6 wymiarów obecne |
| `dekompozycja_narracji.pary_adwersaryjne_v7` | array | pary teza/antyteza (P4) | ≥ 1 para na kluczową oś sporu |
| `hipotezy_niewiarygodnosci[]` | array | P1 — silnik obalania wiarygodności | każda z `dowody_pinpoint[]` + `warunek_obalenia` |
| `harmonogram.terminy_krytyczne` | array | terminy z akt | każdy z `podstawa` (bramka 1) |
| `mapa_dowodowa` | object | ciężar + luki + wnioski | każda teza → dowód → pinpoint (bramka 2) |
| `bramki` | object | wynik bramek 1·2·7 | PASS/FAIL/POMINIĘTA |

---

## 4. BRAMKI FINALNE (bieg bazowy)

| Bramka | Treść | Charakter |
|---|---|---|
| **1** | terminy z akt | KRYTYCZNA (twarda) |
| **2** | pokrycie dowodowe + pinpoint (każda teza → dowód → źródło) | KRYTYCZNA (twarda) |
| **7** | spójność grafu sprawy | Wysoka |

---

## 5. DELEGATURA DELTA — różnice

W delcie zapis do `danaco-agent-vault-delta`. Zadania (zawsze): wczytanie NOWYCH dokumentów
+ OCR, streszczenie per nowy dokument, weryfikacja W1/W2/W3 wobec nowości, weryfikacja
profilu narracyjnego. **Warunek szczególny — niekorzystne rozstrzygnięcie sądu:** sąd
traktowany jako **narracja adwersaryjna** — 6-wymiarowa dekompozycja rozumowania sądu
(faktyczny/prawny/dowodowy/chronologiczny/podmiotowy/celowościowy), identyfikacja błędów,
sprzeczności, przemilczeń (fundament zarzutów zaskarżeniowych w ratio-delta i redakcja-delta).
Wyniki delta + schemat: [`av-delta.md`](av-delta.md).

---

## 6. POWIĄZANIE Z TBD-06 / TBD-01

```jsonc
"mapa_dowodowa.luki[].teza": { "type": "string", "minLength": 1 },
"hipotezy_niewiarygodnosci[]": { "required": ["teza","dowody_pinpoint","warunek_obalenia"] },
// streszczenie per-dok = warunkowe (TBD-01 danaco-streszczenia)
```

---

## 7. REGUŁY BRZEGOWE I LEARNING

1. **Każda teza w mapie ma dowód z pinpointem.** Brak pinpointu = bramka 2 FAIL (teza
   procesowo bezbronna).
2. **Hipoteza niewiarygodności wymaga warunku obalenia.** Sama sugestia „świadek kłamie" nie
   wystarcza — potrzeba korelacji faktów (P1) i konkretnego warunku, przy którym teza upada.
3. **6 wymiarów to komplet.** Pominięcie wymiaru = niepełna dekompozycja; szczególnie przy
   sądzie-adwersarzu (delta) — przemilczenie wymiaru = utracony zarzut.
4. **OCR nie jest analizą.** Wczytanie techniczne to wejście; wartość powstaje w W2/W3.

> **Learning — czytać akta jak przeciwnik:** rekonstrukcja nie jest streszczeniem „dla
> siebie", lecz mapą pól bitwy. W2 (mapa faktów) pokazuje, gdzie spór jest dowodowo otwarty;
> dekompozycja narracji pokazuje, gdzie wersja przeciwnika pęka; hipotezy niewiarygodności
> (P1) zamieniają sprzeczności w broń. Kontrprzykład: agent opisuje fakty neutralnie, bez
> wskazania słabych ogniw przeciwnika → strategia dostaje surowiec bez ostrza.

---

## 8. POWIĄZANIA

- Master vault: [`../_vault-master-schema.md`](../_vault-master-schema.md) (`vault.akta`)
- Kontrakt: `../../contracts/danaco-contract-akta.md` · Etap: `../../stages/akta/`
- Indeks: [`../danaco-index-schema.md`](../danaco-index-schema.md) · Case (wejście): [`av-case.md`](av-case.md)
- Delta: [`av-delta.md`](av-delta.md)
- TBD: `../../tbd/tbd-01-streszczenia-impl.md` · `../../tbd/tbd-06-vault-json-schema.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
