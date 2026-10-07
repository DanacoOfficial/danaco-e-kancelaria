---
name: danaco-vault
description: >-
  Schemat MASTER architektury danych sprawy danaco-vault — nadrzędny plik prawdy stanu merytorycznego. Definiuje strukturę JSON parsowalną i wersjonowaną, rozdział trzech warstw zapisu (vault jako wnioski, index jako materiał, log jako ślad audytu), własność i prawa zapisu (wyłącznie orchestrator ma WRITE, agenci tylko READ), wersjonowanie z hashami SHA-256, siedem sekcji dla każdego etapu pipeline (case, akta, ratio, strategia, sad, redakcja, delta) oraz mechanizm przesiania R8.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Schemat MASTER — danaco-vault (główny plik prawdy sprawy)

> Plik nadrzędny architektury danych. Definiuje strukturę, własność, prawa zapisu,
> wersjonowanie i integralność JEDYNEGO źródła prawdy stanu merytorycznego sprawy.
> Powiązane schematy: [`danaco-index-schema.md`](danaco-index-schema.md) · [`danaco-log-schema.md`](danaco-log-schema.md) · [`versioning.md`](versioning.md) · [`agent-vault-schemas/`](agent-vault-schemas/).

---

## 1. ROLA I CEL — DLACZEGO VAULT ISTNIEJE

`danaco-vault` to **strukturalny, wersjonowany, parsowalny zapis stanu merytorycznego
jednej sprawy**. Nie jest to „notatnik" ani log roboczy — to **akta cyfrowe w rozumieniu
procesowym**: każda zmiana ma autora, czas, podstawę i sumę kontrolną, tak by w razie
sporu (apelacja, skarga na czynności pełnomocnika, audyt jakości) można było **odtworzyć
KTO, KIEDY i NA JAKIEJ PODSTAWIE** zapisał daną treść.

Architektura Danaco rozdziela trzy warstwy zapisu, bo każda pełni inną funkcję procesową:

| Plik | Funkcja | Analogia procesowa |
|---|---|---|
| `danaco-vault` | aktualny **stan merytoryczny** sprawy (wynik etapów) | akta sprawy / materiał zgromadzony |
| `danaco-index` | **katalog dokumentów** wejściowych (co wpłynęło) | spis akt / repertorium dokumentów |
| `danaco-log` | **dziennik czynności** (co orchestrator zrobił i kiedy) | dziennik podawczy / metryka czynności |

Rozdział ten egzekwuje **inwariant nienaruszalny**: `danaco-vault` zawiera *wnioski*
(produkt rozumowania), `danaco-index` zawiera *materiał* (wejście), `danaco-log` zawiera
*ślad* (audyt). Mieszanie tych warstw = utrata audytowalności i ryzyko procesowe.

### Metodyka prawnicza zapisu

Vault jest projektowany pod kątem **art. 368 § 1 pkt 2–3 KPC** (zarzuty i ich
uzasadnienie w apelacji) oraz **ciężaru dowodu z art. 6 KC**. Pełnomocnik, który po
miesiącach wraca do sprawy w trybie delta, musi móc odtworzyć linię rozumowania bez
„rekonstrukcji z pamięci". Dlatego każda sekcja vault niesie **pinpointy do źródeł** (akta,
LEX, orzecznictwo) — nie luźne tezy. To jest realizacja zasady, że twierdzenie bez
przypisanego dowodu jest procesowo bezbronne.

---

## 2. FORMAT, INICJACJA, PARSOWALNOŚĆ

```
Format:         JSON strukturalny (parsowalny przez Hub przez danaco-most)
                ✅ TBD-06 ZREALIZOWANE: formalne JSON Schema (draft 2020-12) w
                          json-schema/ (11 plików; walidator meta/validate_vault_schema.py = 11/11)
Kodowanie:      UTF-8, klucze ASCII (snake_case), wartości PL
Inicjacja:      danaco-tool-sprawa-init → pusta struktura z metadanymi (vault.meta)
Wersjonowanie:  1 eksport orchestratora = 1 wersja (klucz: timestamp ISO-8601)
                Poprzednie wersje ARCHIWIZOWANE na VPS (nie kasowane) — patrz versioning.md
Lokalizacja:    1 katalog per sprawa (id sprawy z vault.meta.id_sprawy)
```

Vault jest **dokumentem narastającym**: nowa wersja = poprzednia wersja + zintegrowana
delta etapów, NIGDY nadpisanie „w miejscu". Stare wersje to materiał dowodowy przebiegu
prac (audytowalność), nie śmieci.

---

## 3. WŁASNOŚĆ I PRAWA DOSTĘPU (inwariant nienaruszalny)

```
WŁAŚCICIEL:   danaco_orchestrator — JEDYNY podmiot z prawem WRITE do danaco-vault
AGENCI:       READ ONLY (wyłącznie własnej sekcji); WRITE tylko do danaco-agent-vault
HUB:          READ (przez danaco-most, sync)
```

| Podmiot | danaco-vault | Uzasadnienie architektoniczne |
|---|---|---|
| `danaco_orchestrator` | **READ + WRITE (pełny)** | arbiter i właściciel prawdy; jedyny eksporter |
| `danaco-agent-[etap]` | **READ własnej sekcji** · BRAK WRITE | agent pisze do `danaco-agent-vault`; orchestrator integruje po PASS |
| `danaco-most` (Hub) | **READ** (sync) | prezentacja stanu; Hub nie modyfikuje prawdy |

> **Reguła krytyczna (P-przesianie):** orchestrator NIE przepisuje wyniku agenta
> mechanicznie. Po PASS etapu orchestrator wykonuje **przesianie** (R8) — decyduje, co
> z `danaco-agent-vault` PRZYJĄĆ / FLAGOWAĆ / ODRZUCIĆ — i dopiero przyjęte treści lądują
> w `vault.[etap]`. Każda decyzja przesiania = wpis w `danaco-log.przesianie[]`.

---

## 4. STRUKTURA SEKCJI VAULT (per etap)

Vault jest podzielony na sekcje odpowiadające 1:1 etapom pipeline'u
`case → akta → ratio → strategia ⇄ sad → redakcja`. Każda sekcja jest wypełniana przez
orchestratora z odpowiedniego `danaco-agent-vault` (po przesianiu).

```json
{
  "vault": {
    "meta":      { /* metryczka integralności — patrz §6 */ },

    "case":      {
      "strony":            [ /* podmioty + role + dane — patrz av-case.md */ ],
      "rezim_procesowy":   { "wlasciwosc": "...", "tryb": "...", "podstawy": [] },
      "terminy_wejsciowe": { "przedawnienie": {}, "terminy_proc": [], "kalendarz": [] },
      "koszty":            { "wps": 0, "oplata": 0, "wynagrodzenie": 0, "ryzyko": "" },
      "sygnatura":         { "sad": "", "sygn": "", "instancja": "" },
      "powiazania":        { "poziome": [], "pionowe": [] }
    },

    "akta":      {
      "index_dokumentow":         [ /* hash + streszczenie per dok. */ ],
      "rekonstrukcja_warstwy":    { "W1_chronologia": [], "W2_mapa_faktow": [], "W3_argumentacja": [] },
      "dekompozycja_narracji":    { /* 6 wymiarów + pary adwersaryjne v7 */ },
      "hipotezy_niewiarygodnosci":[ { "teza": "", "dowody_pinpoint": [], "warunek_obalenia": "" } ],
      "harmonogram":              { "os_czasu": [], "terminy_krytyczne": [] },
      "mapa_dowodowa":            { "ciezar": {}, "luki": [], "wnioski_dow": [] }
    },

    "ratio":     {
      "podstawy_prawne":     [ /* norma + metryka temporalna + komentarz */ ],
      "orzecznictwo":        [ /* ranking per kotwica + linie + rozbieżności */ ],
      "zgodnosc_konst":      { /* TK/EKPC — jeśli M3 aktywny, inaczej null */ },
      "subsumpcja":          [ /* kotwice 5-elementowe per teza, warianty A/B/C */ ],
      "argumentacja_niezbo": { "klauzule_gen": [], "lex_specialis_ukryta": [], "synteza": "" },
      "kandydaci_linia":     [ /* kotwice = kandydaci na linię wiodącą */ ]
    },

    "strategia": {
      "kontrargumentacja": { /* macierz 6-wymiarowa + riposty + ryzyko + mapowanie */ },
      "armata":            { /* linia przez punkt nośny + siła kalkulowana — READ przez agent_sad */ },
      "linia_wiodaca":     [ /* 1–2 linie + model siły S + uzasadnienie */ ],
      "linie_zapasowe":    [ /* alternatywy na 3×FAIL w sad */ ],
      "prognoza":          { "scenariusze": [], "EV": 0, "prog_ugodowy": 0,
                             "ryzyko_ogona": { "max_strata": 0, "p_ruina": 0, "koszty_ogon": 0 } },
      "ugoda":             { "widelki": {}, "BATNA": "", "ocena_oferty": "" }
    },

    "sad":       "→ danaco-agent-vault-sad (OSOBNY plik — patrz av-sad.md)",

    "redakcja":  {
      "brief":         { /* 11 elementów — checkpoint operatora */ },
      "artefakty_pdf": [ /* lista PDF: typ + hash + timestamp */ ],
      "doreczone":     [ /* kanał + adresat + termin potwierdzenia */ ]
    },

    "delta_1":   { /* sekcja delta nr 1 — patrz §5 */ },
    "delta_2":   { /* ... */ }
  }
}
```

### Mapa: sekcja vault ↔ schemat szczegółowy

| Sekcja vault | Schemat agenta (źródło) | Bramki finalne etapu |
|---|---|---|
| `vault.case` | [`agent-vault-schemas/av-case.md`](agent-vault-schemas/av-case.md) | 0 · 1 · 7 |
| `vault.akta` | [`agent-vault-schemas/av-akta.md`](agent-vault-schemas/av-akta.md) | 1 · 2 · 7 |
| `vault.ratio` | [`agent-vault-schemas/av-ratio.md`](agent-vault-schemas/av-ratio.md) | 3 · 7 · 8 |
| `vault.strategia` | [`agent-vault-schemas/av-strategia.md`](agent-vault-schemas/av-strategia.md) | 7 · 9 |
| `vault.sad` → plik osobny | [`agent-vault-schemas/av-sad.md`](agent-vault-schemas/av-sad.md) | 7 · 9 (per iteracja) |
| `vault.redakcja` | [`agent-vault-schemas/av-redakcja.md`](agent-vault-schemas/av-redakcja.md) | 1 · 2 · 4 · 5 · 6 · 8 + audyt 0–9 |
| `vault.delta_[N]` | [`agent-vault-schemas/av-delta.md`](agent-vault-schemas/av-delta.md) | per delegatura delta |

---

## 5. WERSJA DELTA — `vault.delta_[N]`

Każda sesja `danaco-delta` tworzy **nową sekcję** `vault.delta_[N]` (N rosnące). Sekcja
delta **NIE nadpisuje** sekcji bazowych — jest warstwą przyrostową. Integracja do sekcji bazowych
następuje przez merge wykonany przez orchestratora wg wyniku agenta.

```json
"delta_1": {
  "sesja_id":   "2026-06-29T14:00:00+02:00 | zapalnik: doręczenie wyroku I instancji",
  "zapalnik":   { "opis": "...", "klasa": "A|B|C|D|E|otwarta", "cel_adwers": "przeciwnik|sad|organ" },
  "wywolanie":  "delta",
  "per_etap": {
    "delta-case":      { "wynik": "UTRZYMAJ", "zakres": null, "uzasadnienie": "..." },
    "delta-akta":      { "wynik": "UZUPEŁNIJ", "zakres": ["mapa_dowodowa"], "uzasadnienie": "..." },
    "delta-ratio":     { "wynik": "KORYGUJ", "zakres": ["subsumpcja"], "uzasadnienie": "..." },
    "delta-strategia": { "wynik": "DODATKOWY", "zakres": ["linia_wiodaca"], "uzasadnienie": "..." },
    "delta-sad":       { "wynik": "KORYGUJ", "zakres": ["iteracja"], "uzasadnienie": "..." },
    "delta-redakcja":  { "wynik": "UZUPEŁNIJ", "zakres": ["apelacja"], "uzasadnienie": "..." }
  },
  "pismo": [ /* lista artefaktów PDF */ ]   // lub: "brak pisma — delta analityczna"
}
```

### Pięć trybów wyniku delta (R5)

| Wynik | Semantyka | Skutek dla vault |
|---|---|---|
| **UTRZYMAJ** | brak zmian merytorycznych w sekcji | sekcja bazowa bez zmian; adnotacja w delta_[N] |
| **KORYGUJ** | konkretna sekcja wymaga aktualizacji | merge: zastąpienie wskazanego zakresu |
| **UZUPEŁNIJ** | nowe dane additive (nie kasują starych) | merge: dopisanie nowych elementów |
| **DODATKOWY** | równoległa nowa treść obok dotychczasowej | merge: dopisanie nowej gałęzi (np. linia per zaskarżenie) |
| **WYCOFANIE** (R5) | 5. tryb — wycofanie wcześniejszej tezy/linii jako nieaktualnej | merge: oznaczenie sekcji jako `wycofana` (NIE delete — flaga + uzasadnienie) |

> **R5 — WYCOFANIE** to świadomy piąty tryb: gdy nowe okoliczności **obalają** wcześniejsze
> ustalenie (np. orzeczenie SN zmienia linię, na której opierała się subsumpcja), agent
> może rekomendować wycofanie. Wycofanie **nigdy nie kasuje** treści — ustawia flagę
> `status: "wycofana"` z `uzasadnienie` i `data_wycofania`, bo wycofana teza pozostaje
> materiałem audytu (np. dla wykazania należytej staranności pełnomocnika).

---

## 6. WPIS INTEGRALNOŚCI — `vault.meta`

```json
"meta": {
  "id_sprawy":   "DNC-2026-000123",
  "wersja":      7,
  "wersja_bazowa": 6,
  "timestamp":   "2026-06-29T16:42:00+02:00",
  "wywolanie":   "bazowe | delta",
  "wykonawca":   { "case": "danaco-agent-case", "akta": "danaco-agent-akta",
                   "...": "danaco_orchestrator (per takeover STAN 2)" },
  "hash_sekcji": {
    "case":      "sha256:…",
    "akta":      "sha256:…",
    "ratio":     "sha256:…",
    "strategia": "sha256:…",
    "redakcja":  "sha256:…"
  },
  "hash_vault":  "sha256:…",
  "stan_wyjscia":"STAN_1 | STAN_2 | STAN_3"
}
```

**Pole `wersja_bazowa`:** wymagane gdy `wywolanie=delta` — numer wersji-rodzica (N−1), buduje łańcuch pochodzenia. Patrz [`versioning.md`](versioning.md) §3. Przy `wywolanie=bazowe` lub wersji 1 — pole pominięte.

**Reguła integralności:** przy każdym eksporcie orchestrator liczy `hash_sekcji` (SHA-256
serializacji każdej sekcji) oraz `hash_vault` (hash całości). Niezgodność hash przy
ponownym odczycie = sygnał naruszenia integralności → STOP + wpis `error_log` w
`danaco-log`. Hash jest jednocześnie kotwicą wersjonowania (patrz [`versioning.md`](versioning.md)).

---

## 7. CYKL ŻYCIA ZAPISU — DIAGRAM PRZEPŁYWU

```
   agent etapu                orchestrator                  pliki prawdy
   ───────────                ────────────                  ────────────
  WRITE wynik          ┌──> przesianie (R8) ──> log.przesianie[]
  → danaco-agent-vault │      │
                       │      ├─ PRZYJĘTA  ──> integracja → vault.[etap]
        PASS bramek ───┘      ├─ FLAGOWANA ──> vault.[etap] + flaga + log
                              └─ ODRZUCONA ──> NIE wchodzi do vault + log
                                     │
                              EKSPORT (Gate 9 DOPUSZCZONE)
                                     │
                              ┌──────┴───────┐
                         KANAŁ 1         KANAŁ 2
                         PDF operator    vault + index + log (Hub)
                                     │
                              meta.wersja += 1 ; hash ; archiwizacja poprzedniej
```

---

## 8. REGUŁY BRZEGOWE I PUŁAPKI

1. **Agent nigdy nie pisze do vault.** Próba zapisu agenta = błąd architektury. Agent zna
   wyłącznie `danaco-agent-vault` (roboczy, per etap) i `danaco-agent-vault-delta` (per sesja delta).
2. **Brak „cichego nadpisania".** Każda wersja jest pełna i zachowana. Edycja w miejscu = utrata audytu.
3. **Sekcja sad jest plikiem osobnym.** `vault.sad` to wskaźnik do `danaco-agent-vault-sad`,
   NIE inline'owana treść — bo iteracje sad są nienadpisywalne (patrz av-sad.md).
4. **POMINIĘTA bramka ≠ PASS.** Jeśli sekcja powstała przy pominiętej bramce (np. 7 bez
   portfolio-indeksu), `meta` musi to odnotować — nie wolno udawać PASS (inwariant DanacoGate).
5. **STAN 2 (takeover) zmienia `wykonawca`.** Gdy po 3×FAIL orchestrator przejmuje rolę
   agenta, w `meta.wykonawca` dla danego etapu wpisuje się `danaco_orchestrator` + flaga UX.
6. **Delta nie kasuje wyniku bazowego.** `vault.delta_[N]` zawsze przyrostowa; sekcje bazowe modyfikowane
   przez merge wg wyniku, z zachowaniem poprzedniej wersji w archiwum.
7. **Hash liczony PO przesianiu, nie przed.** Integralność dotyczy treści przyjętej do vault.

---

## 9. LEARNING — JAK MYŚLEĆ O VAULT

> **Pytanie kontrolne przed każdym zapisem:** „Gdyby za rok sąd apelacyjny zapytał, skąd
> wzięła się ta teza — czy vault da odpowiedź z pinpointem, autorem i czasem?"

- Vault to **akta**, nie brudnopis. Treść bez źródła nie ma w nim miejsca.
- Rozdział vault/index/log to rozdział **wniosku / materiału / śladu** — analogiczny do
  rozdziału między uzasadnieniem orzeczenia, aktami sprawy i dziennikiem podawczym.
- **Kontrprzykład (czego NIE robić):** agent dopisuje swoją hipotezę bezpośrednio do
  `vault.ratio` z pominięciem przesiania orchestratora. Skutek: brak wpisu w `log.przesianie[]`,
  utrata audytowalności decyzji integracji → naruszenie R8 i ryzyko na apelacji (art. 368 § 1 KPC).
- **Wzorzec poprawny:** agent → `danaco-agent-vault` → PASS bramek → przesianie orchestratora
  (PRZYJĘTA/FLAGOWANA/ODRZUCONA z wpisem do log) → `vault.[etap]` → eksport → nowa wersja + hash.

---

## 10. POWIĄZANIA

- Kontrakt master orchestratora (właściciel zapisu): `../contracts/danaco-contract-orchestrator.md` (SEKCJA 6 — Pliki prawdy)
- Indeks dokumentów: [`danaco-index-schema.md`](danaco-index-schema.md)
- Dziennik nieusuwalny: [`danaco-log-schema.md`](danaco-log-schema.md)
- Wersjonowanie i integralność: [`versioning.md`](versioning.md)
- Schematy per etap: [`agent-vault-schemas/`](agent-vault-schemas/)
- Formalne JSON Schema (ZREALIZOWANE): [`json-schema/`](json-schema/) · znacznik: [`../tbd/tbd-06-vault-json-schema.md`](../tbd/tbd-06-vault-json-schema.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
