---
name: danaco-tool-korelacje
description: >-
  Narzędzie MCP korelacje_silnik (RO): wykrywa 4 typy sprzeczności (wewnatrzdokumentowa, miedzydokumentowa, chronologiczna, teza_vs_dowod) i buduje falsyfikowalne hipotezy niewiarygodności przeciwnika. Wejście: pinpointy, chronologia, mapa_dowodowa — wszystkie opcjonalne płaskie listy, nie zagnieżdżone obiekty, plus rygor. Wyjście: sprzecznosci, hipotezy_niewiarygodnosci, bramka{bramka_2,bramka_7,progi}, diagnostyka — bez pól wzorzec_systemowy/metryki. Puste wejście → POMINIĘTA, nie błąd; dwa realne kody błędu, nie E_KORELACJE_00N.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-korelacje — specyfikacja narzędzia

> Silnik korelacji krzyżowej faktów (*cross-fact correlation*).
> Rdzeń silnika hipotezy obalającej **WIARYGODNOŚĆ** przeciwnika.

---

## 1. Tożsamość narzędzia

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-korelacje` |
| **Alias rozpoznawczy** | `tool` |
| **Alias engine (underscore)** | `korelacje_silnik` *(rodzina `korelacje_`; zaimplementowany: `danaco_server/tools/korelacje.py` → `danaco_korelacje/korelacje.py`)* |
| **Rodzina** | SPECJALISTYCZNE (silnik analityczny etapu **akta**) |
| **Tryb** | **RO** (czysta analiza; zapis wyniku do `danaco-agent-vault` realizuje agent przez `danaco-tool-sprawa-zapisz`) |
| **Powiązany etap / komponent** | **akta** · moduł `danaco-mod-korelacje` (M4, BLOK B) · komponent `danaco-korelacje` (case-group/akta-group) |
| **Bramki** | **2** (pokrycie hipotez) · **7** (spójność falsyfikowalna) |

---

## 2. Cel i rola (metodyka)

Narzędzie odpowiada na **lukę nr 1 audytu repo-tree (2)**: *„brak silnika obalania
WIARYGODNOŚCI przeciwnika z korelacji faktów"*. Klasyczna subsumpcja (ratio) obala
**twierdzenie prawne** przeciwnika; `danaco-tool-korelacje` obala **jego wiarygodność
dowodową** — pokazuje, że strona przeciwna kłamie, myli się lub zniekształca obraz,
ponieważ jej własne oświadczenia i dokumenty są wzajemnie sprzeczne.

To jest mechanizm **anti-regresji wierności prawniczej**: poprzednia generacja systemu
„dryfowała w górę" — proza opisywała korelacje, ale kod nie egzekwował progów. Tu
egzekwujemy: **≥3 sprzeczności**, **≥2 dowody pinpoint per hipoteza**, **falsyfikowalność
obligatoryjna**.

### Podstawa prawno-procesowa rozumowania

- **Art. 233 § 1 KPC** — swobodna ocena dowodów: sąd ocenia wiarygodność wg zasad
  logiki i doświadczenia życiowego. Sprzeczność wewnętrzna zeznań/oświadczeń jest
  **klasycznym argumentem przeciw wiarygodności** (utrwalona linia SN).
- **Art. 3 i 232 KPC** — ciężar przytoczeń i dowodzenia; wykazanie sprzeczności
  przerzuca ciężar wyjaśnienia na przeciwnika.
- **Art. 245–253 KPC** — moc dowodowa dokumentów; dokument prywatny przeciwnika
  użyty przeciw niemu (*contra proferentem* w warstwie faktycznej).
- **Reguła R3 — PINPOINT-ADWERSARYJNY**: każdy fakt obciążający musi mieć pełny
  pinpoint (dokument / strona / akapit). Hipoteza bez pinpointu = ryzyko repliki
  *„tego nie twierdziłem"* → niedopuszczalna do zarzutu apelacyjnego.

---

## 3. Algorytm 4-krokowy (BLOK B etapu akta M4)

```
WEJŚCIE: pinpointy[] (twierdzenia przeciwnika 1:1) + chronologia (W1) + mapa_dowodowa (W2)
   │
   ▼
KROK 1 ── KORELACJA ──────────────────────────────────────────────
   Zestaw każdy pinpoint z każdym oraz z osią W1 i dowodami W2.
   Wykryj 4 typy sprzeczności:
     • wewnatrzdokumentowa   (ten sam podmiot+przedmiot, ten sam dokument, różna wartość/data)
     • miedzydokumentowa     (ten sam podmiot+przedmiot, różne dokumenty, różna wartość/data)
     • chronologiczna        (twierdzenie nie mieści się w osi czasu W1)
     • teza_vs_dowod         (twierdzenie X ⟂ dowód, który go nie wspiera — `wspiera≠my`)
   │
   ▼
KROK 2 ── WZORZEC ────────────────────────────────────────────────
   Czy sprzeczności są przypadkowe (błąd) czy systemowe (zniekształcenie)?
   wzorzec_systemowy = (≥2 sprzeczności tej samej klasy ∧ wspólny podmiot/cel)
   │
   ▼
KROK 3 ── HIPOTEZA ───────────────────────────────────────────────
   Dla każdego wzorca zbuduj 1 falsyfikowalną hipotezę niewiarygodności:
     teza = „Strona X twierdzi A, lecz dokumenty D1/D2 dowodzą B"
     + warunek_obalenia (co by ją obaliło) ← FALSYFIKOWALNOŚĆ obowiązkowa
   ZASADA: 1 hipoteza = 1 wzorzec (zakaz łączenia niezależnych wzorców).
   │
   ▼
KROK 4 ── DOWODZENIE ─────────────────────────────────────────────
   Przypnij ≥2 dowody obciążające z pinpointem.
   Brak dowodu wprost → wygeneruj wniosek_dowodowy (czego żądać od sądu/strony).
   Oceń siłę: prosta | kluczowa | druzgocaca.
   │
   ▼
WYJŚCIE: hipotezy_niewiarygodnosci[] → vault.akta → zasila armatę (strategia M2)
         i kotwicę ratio (M4: wzorzec niewiarygodności jako fakt subsumpcyjny)
```

---

## 4. Parametry wejściowe

| Nazwa | Typ | Wymag. | Opis |
|---|---|:--:|---|
| `pinpointy` | `array<object>` \| `null` | nie | Twierdzenia przeciwnika 1:1: `[{id?, podmiot, twierdzenie, przedmiot?, wartosc?, data?, dokument, strona?, akapit?, status?}]`. `status ∈ sporne\|bezsporne\|przyznane`. Płaska lista — NIE opakowana w obiekt. |
| `chronologia` | `array<object>` \| `null` | nie | Oś czasu W1: `[{data, zdarzenie, przedmiot?, dokument?}]` — płaska lista, pole nazywa się `zdarzenie`, nie `opis`. |
| `mapa_dowodowa` | `array<object>` \| `null` | nie | Dowody W2: `[{dowod_id?, opis, przedmiot?, podmiot?, wartosc?, data?, wspiera?, dokument, strona?, akapit?}]`. `wspiera ∈ przeciwnik\|my\|neutralny` (NIE `za\|przeciw`) — płaska lista dowodów, NIE zagnieżdżona pod `tezy`. |
| `rygor` | `string` | nie | Domyślnie `"rygor"` — echo w wyjściu, nie zmienia progów obliczeniowych w obecnej wersji silnika. |

**Wszystkie trzy listy wejściowe są opcjonalne** (domyślnie `None`/puste) — nie ma parametru
`progi` do nadpisania progów; progi (`min_sprzecznosci=3`, `min_dowody_na_hipoteze=2`) są
wpisane na stałe w silniku i widoczne w wyjściu (`bramka.progi`), nie konfigurowalne przez wywołanie.

**Format wejścia:** JSON.

```json
{
  "pinpointy": [
    {"podmiot": "Pozwany", "przedmiot": "data wydania towaru", "wartosc": "3 marca",
     "twierdzenie": "Towar wydano 3 marca",
     "dokument": "Odpowiedź na pozew", "strona": 4, "akapit": 2, "status": "sporne"}
  ],
  "chronologia": [
    {"data": "2024-03-05", "zdarzenie": "Protokół odbioru podpisany", "przedmiot": "data wydania towaru"}
  ],
  "mapa_dowodowa": [
    {"dowod_id": "Zał.7", "opis": "Protokół odbioru", "przedmiot": "data wydania towaru",
     "wartosc": "5 marca", "wspiera": "przeciwnik", "dokument": "Zał.7", "strona": 1}
  ]
}
```

---

## 5. Format wyjścia (koperta)

Każda odpowiedź narzędzia owinięta jest w **jednolitą kopertę silnika**:

```json
{ "ok": true, "wersja": "1.0", "ostrzezenia": [], "dane": { ... } }
```

`dane` — pola realne z `korelacje.silnik()`, BEZ `wzorzec_systemowy`/`metryki` z wcześniejszej,
błędnej wersji tego dokumentu:

```json
{
  "narzedzie": "korelacje_silnik", "wersja": "1.0", "rygor": "rygor",
  "wejscie": { "pinpointy": 1, "chronologia": 1, "mapa_dowodowa": 1 },
  "sprzecznosci": [
    { "id": "S1", "typ": "teza_vs_dowod", "podmiot": "Pozwany", "przedmiot": "data wydania towaru",
      "a": { "...pinpoint wejściowy..." }, "b": { "...dowód wejściowy..." },
      "opis": "Twierdzenie przeciwnika «data wydania towaru» przeczy dowodowi Zał.7 (...); wartość dowodu «5 marca» ≠ twierdzenie «3 marca»." }
  ],
  "hipotezy_niewiarygodnosci": [
    {
      "id": "H1", "podmiot": "Pozwany",
      "teza": "Strona [Pozwany] przedstawia wzajemnie sprzeczne oświadczenia/dokumenty co do tych samych okoliczności (1 sprzeczności, klasa dominująca: teza_vs_dowod); ...",
      "klasa": "teza_vs_dowod", "wzorzec": ["S1"],
      "warunek_obalenia": "Hipoteza upada, jeśli sprzeczności dotyczą RÓŻNYCH przedmiotów/zdarzeń...",
      "dowody": [ { "pinpoint": "Zał.7:s.1", "tresc": "...", "zrodla_sprzecznosci": ["S1"] } ],
      "sila": "prosta",
      "wniosek_dowodowy": "Brak ≥2 dowodów z pinpointem — zażądać przedłożenia..."
    }
  ],
  "bramka": {
    "bramka_2": { "status": "FAIL", "powod": "progi niespełnione: 1/3 sprzeczności; hipotezy z ≥2 dowodami: 0" },
    "bramka_7": { "status": "PASS", "powod": "każda hipoteza ma warunek obalenia (falsyfikowalność) i 1 wzorzec" },
    "progi": { "min_sprzecznosci": 3, "sprzecznosci": 1, "min_dowody_na_hipoteze": 2,
               "hipotezy_z_falsyfikowalnoscia": 1, "hipotezy": 1 }
  },
  "diagnostyka": { "klasy_sprzecznosci": { "teza_vs_dowod": 1 }, "podmioty_z_wzorcem": ["Pozwany"] },
  "zasada": "1 wzorzec = 1 hipoteza; falsyfikowalność obligatoryjna; R3 pinpoint na każdym dowodzie; wynik RO — zapis do vault realizuje agent (sprawa_zapisz)."
}
```

Gdy `pinpointy` jest pusta/brak: `bramka.bramka_2 = {"status": "POMINIĘTA", "powod": "brak pinpointów na wejściu — brak danych do korelacji (POMINIĘTA ≠ PASS)"}` — to normalny wynik, NIE błąd koperty.

---

## 6. Kody błędów

Progi P2 (≥3 sprzeczności, ≥2 dowody/hipoteza, falsyfikowalność) NIE są kodami błędu —
są statusami `bramka.bramka_2`/`bramka.bramka_7` wewnątrz udanej odpowiedzi (`ok:true`).
Realne kody błędu koperty są tylko dwa:

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `KORELACJE_WEJSCIE_NIEPOPRAWNE` | `pinpointy` przekazane, ale nie jest listą. | Popraw typ wejścia na `array`. |
| `KORELACJE_SILNIK_BLAD` | Wyjątek silnika (`TypeError`/`ValueError`/`KeyError`) przy przetwarzaniu danych. | Sprawdź kształt list wejściowych wg §4, popraw i powtórz. |

Sygnały jakościowe (poniżej progu, hipoteza niefalsyfikowalna, brak pinpointu) czytaj z
`dane.bramka` i pól `hipotezy_niewiarygodnosci[].wniosek_dowodowy`/`uwaga_R3`, nie z kodów błędu.

---

## 7. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| idempotentność | **TAK** (dla tych samych wejść identyczny wynik) |
| timeout | 30 000 ms |
| retry | NIE (analiza deterministyczna; powtórzenie nic nie zmienia) |
| efekty uboczne | brak (RO; zapis przez agenta osobnym wywołaniem) |

---

## 8. Zależności

- **Repo (vault):** wejście z `vault.akta` (pinpointy, chronologia W1, mapa_dowodowa W2);
  wyjście pisane przez agenta do `vault.akta.hipotezy_niewiarygodnosci`.
- **LEX:** pośrednio — pinpointy weryfikowane `danaco-tool-lex-wiernosc` (poza tym narzędziem).
- **Hub:** brak bezpośredniej zależności (RO, lokalny silnik).
- **TBD-02 / TBD-04 (portfolio-indeks):** dla korelacji **cross-case** (między sprawami)
  wymagany portfolio-indeks; bez niego narzędzie działa w trybie **cross-fact wewnątrz
  jednej sprawy** (tryb domyślny v1.0).

---

## 9. Reguły brzegowe i pułapki

- **Falsyfikowalność > efektowność.** Hipoteza „brzmiąca mocno" bez `warunek_obalenia`
  jest bezwartościowa procesowo — sąd ją zignoruje, a przeciwnik obali.
- **Sprzeczność ≠ kłamstwo.** Narzędzie wykrywa sprzeczność; kwalifikacja (omyłka /
  manipulacja) należy do redakcji — nie nadinterpretuj w wyjściu.
- **1 hipoteza = 1 wzorzec.** Łączenie wzorców osłabia każdy (przeciwnik obala jeden →
  upada cała hipoteza). Rozdzielaj.
- **Status `przyznane`** twierdzeń przeciwnika to złoto — sprzeczność z przyznanym
  faktem ma najwyższą siłę (`druzgocaca`).

---

## 10. Uwagi metodyczne (learning)

> **Jak myśleć jak prawnik na tym etapie.** Nie pytasz „czy mam rację", tylko „gdzie
> przeciwnik sam siebie pogrąża". Najsilniejszy dowód to ten, który złożyła strona
> przeciwna. Szukasz nie jednej sprzeczności, lecz **wzorca** — bo jedna omyłka jest
> ludzka, trzy spójne sprzeczności to zniekształcenie obrazu, które sąd musi
> odnotować w ocenie z art. 233 § 1 KPC.

**Status implementacyjny silnika.** Narzędzie jest **zaimplementowane** —
`danaco_server/tools/korelacje.py` → `danaco_korelacje/korelacje.py`. Gdy wejście jest puste
(brak pinpointów), M4 BLOK B legalnie działa z adnotacją **POMINIĘTA** na bramce 2 (silnik
sam to sygnalizuje — nie symuluje PASS, patrz `learning/system-bramek-0-9.md`).

**Powiązania:** `../../stages/akta/modules/danaco-mod-dekompozycja.md` (host BLOK B — silnik P1, C-2) ·
`../../stages/case/learning/korelacje-i-res-iudicata.md` ·
`../specjalistyczne/danaco-tool-proof.md` (mapa dowodowa = wejście).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
