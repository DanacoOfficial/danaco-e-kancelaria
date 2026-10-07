---
name: av-case
description: >-
  Roboczy schemat JSON vaulta agenta etapu case (av-case), integrowany po PASS bramek 0, 1 i 7 do sekcji vault.case. Definiuje pola: strony z rolami i reprezentacją, reżim procesowy z właściwością rzeczową i miejscową oraz trybem, terminy wejściowe z pełnym wyliczeniem biegu przedawnienia (zawieszenie, przerwanie, stan), koszty (WPS, opłata, wynagrodzenie, ryzyko kosztowe), sygnaturę sądu oraz powiązania sprawy z oceną res iudicata i litispendencji jako karta tożsamości sprawy.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Schemat danaco-agent-vault (case) — etap DANACO CASE

> Roboczy vault agenta etapu CASE. Po PASS bramek (0·1·7) orchestrator przesiewa (R8) i
> integruje do [`vault.case`](../_vault-master-schema.md).

---

## 1. ROLA SEKCJI W ARCHITEKTURZE

Etap CASE to **wszczęcie sprawy**: ustalenie stron, reżimu procesowego, terminów
wejściowych (w tym przedawnienia), kosztów i sygnatur. Jego produkt to **karta tożsamości
sprawy** — fundament, na którym opierają się wszystkie kolejne etapy. Błąd tu (np. zła
właściwość, przeoczone przedawnienie) propaguje się przez cały pipeline, dlatego bramki
0 i 1 są KRYTYCZNE (twarde).

`danaco-agent-vault (case)` to **vault roboczy** — agent pisze do niego swój wynik; nie ma
prawa zapisu do `danaco-vault`. Po PASS bramek orchestrator decyduje (przesianie), co
przyjąć do `vault.case`.

### Metodyka prawnicza etapu

- **Reżim i właściwość** — art. 16–46 KPC (właściwość rzeczowa/miejscowa), tryby (proces /
  postępowanie nieprocesowe / odrębne), reżim KPC vs KPK vs KPA/PPSA.
- **Przedawnienie** — art. 117–125 KC (terminy, zawieszenie, przerwanie); konsekwencja:
  zarzut przedawnienia (art. 117 § 2¹ KC — z urzędu wobec konsumenta).
- **Koszty** — WPS (art. 19–26 KPC), opłata (ustawa o kosztach sądowych w sprawach
  cywilnych), wynagrodzenie pełnomocnika (rozporządzenia MS), ryzyko kosztowe (art. 98 KPC).

---

## 2. WŁASNOŚĆ I PRAWA

```
WRITE:  danaco-agent-case  → wyłącznie do danaco-agent-vault (case)
READ:   danaco-agent-case  → vault.case (poprzedni wynik, jeśli delta), danaco-index
INTEGRACJA: danaco_orchestrator → po PASS przesiewa i zapisuje do vault.case
```

---

## 3. SCHEMAT (delegatura bazowa)

```json
{
  "agent_vault_case": {
    "wywolanie": "bazowe",
    "strony": [
      { "rola": "powód", "nazwa": "ACME Sp. z o.o.", "dane": { "krs": "0000123456", "adres": "…" },
        "reprezentacja": { "typ": "radca prawny", "pelnomocnik": "…", "pelnomocnictwo_pinpoint": "DOC-003 str.1" } },
      { "rola": "pozwany", "nazwa": "Jan Kowalski", "dane": { "pesel": "…", "adres": "…" },
        "reprezentacja": null }
    ],
    "rezim_procesowy": {
      "wlasciwosc": { "rzeczowa": "Sąd Okręgowy (WPS > 100 000 zł)", "miejscowa": "SO Warszawa (art. 27 KPC)",
                      "podstawa": ["art. 17 pkt 4 KPC", "art. 27 KPC"] },
      "tryb": "proces",
      "rezim": "KPC",
      "podstawy": ["art. 16 KPC", "art. 17 pkt 4 KPC"]
    },
    "terminy_wejsciowe": {
      "przedawnienie": { "termin_lat": 3, "podstawa": "art. 118 KC (roszczenie związane z dział. gosp.)",
                         "poczatek_biegu": "2025-02-01", "uplyw": "2028-02-01",
                         "zawieszenie": [], "przerwanie": [ { "zdarzenie": "wezwanie do zapłaty", "data": "2025-12-10", "skutek": "przerwanie biegu" } ],
                         "stan": "NIE_PRZEDAWNIONE" },
      "terminy_proc": [ { "nazwa": "termin do wniesienia pozwu (brak prekluzji)", "data_graniczna": null } ],
      "kalendarz": [ { "zdarzenie": "upływ przedawnienia", "data": "2028-02-01", "krytyczny": true } ]
    },
    "koszty": {
      "wps": 120000, "oplata": 6000, "oplata_podstawa": "art. 13 ust. 1 uoks (5% WPS)",
      "wynagrodzenie": 5400, "wynagrodzenie_podstawa": "§ 2 pkt 6 rozp. MS o opłatach za czynności radców prawnych",
      "ryzyko_kosztowe": "przy oddaleniu: zwrot kosztów przeciwnika ~5400 zł + opłata; art. 98 KPC"
    },
    "sygnatura": { "sad": "Sąd Okręgowy w Warszawie", "sygn": "—(przed rejestracją)", "instancja": "I" },
    "powiazania": {
      "poziome": [ { "typ": "sprawa równoległa", "id": "DNC-2025-000088", "relacja": "ten sam pozwany, inny stosunek" } ],
      "pionowe": [],
      "res_iudicata": { "ryzyko": "BRAK", "uzasadnienie": "brak prawomocnego rozstrzygnięcia tożsamego przedmiotu" },
      "litispendencja": { "ryzyko": "BRAK" }
    },
    "bramki": { "0": "PASS", "1": "PASS", "7": "POMINIĘTA — brak portfolio-indeksu (⚠ TBD-02)" }
  }
}
```

### Pola — typy, semantyka, walidacja

| Pole | Typ | Semantyka | Walidacja |
|---|---|---|---|
| `strony[]` | array<object> | podmioty + role + dane + reprezentacja | ≥ 1 powód i ≥ 1 pozwany; rola ∈ {powód,pozwany,wnioskodawca,uczestnik,…} |
| `rezim_procesowy.wlasciwosc` | object | rzeczowa + miejscowa + podstawa | każda z pinpointem do przepisu (bramka 0) |
| `rezim_procesowy.tryb` | enum | proces/nieproces/odrębne | spójny z reżimem |
| `terminy_wejsciowe.przedawnienie` | object | termin + bieg + zawieszenie + przerwanie + stan | `stan` ∈ {NIE_PRZEDAWNIONE, PRZEDAWNIONE, RYZYKO} (bramka 1) |
| `koszty.wps` | number | wartość przedmiotu sporu | > 0; zgodny z art. 19–26 KPC |
| `koszty.oplata` | number | opłata sądowa | wyliczona z WPS; `oplata_podstawa` obowiązkowa |
| `sygnatura` | object | sąd + sygn + instancja | sygn może być `—` przed rejestracją |
| `powiazania` | object | poziome/pionowe + res iudicata + litispendencja | `7` POMINIĘTA jeśli brak portfolio-indeksu |
| `bramki` | object | wynik bramek finalnych | każda PASS/FAIL/POMINIĘTA (NIE udawany PASS) |

---

## 4. BRAMKI FINALNE (bieg bazowy)

| Bramka | Treść | Charakter |
|---|---|---|
| **0** | reżim i dopuszczalność | KRYTYCZNA (twarda) — FAIL = STOP |
| **1** | terminy i koszty wejściowe (przedawnienie!) | KRYTYCZNA (twarda) |
| **7** | spójność powiązań | Wysoka — **POMINIĘTA** jeśli brak portfolio-indeksu (⚠ TBD-02), z jawną adnotacją |

---

## 5. DELEGATURA DELTA — różnice

W trybie delta agent zapisuje do `danaco-agent-vault-delta` (NIE do tego pliku bazowego).
Wynik per sekcja: **UTRZYMAJ / KORYGUJ / UZUPEŁNIJ / DODATKOWY / WYCOFANIE**. Zadania delta
(zawsze): weryfikacja danych ewidencyjnych, harmonogramu terminów, właściwości/reżimu
(np. środek zaskarżenia = inna instancja). Warunek szczególny (stagnacja): obliczenie czasu
bezczynności z `danaco-log` + identyfikacja trybu skargi (ustawa z 17.06.2004 / art. 37 KPA
/ art. 55 PPSA). Schemat wyniku delta: patrz [`av-delta.md`](av-delta.md).

---

## 6. POWIĄZANIE Z TBD-06

Formalny JSON Schema sekcji case w **TBD-06**. Krytyczne ograniczenia:

```jsonc
"przedawnienie.stan": { "enum": ["NIE_PRZEDAWNIONE","PRZEDAWNIONE","RYZYKO"] },
"koszty.wps": { "type": "number", "exclusiveMinimum": 0 },
// reguła: wlasciwosc.rzeczowa.podstawa wymagana (bramka 0); oplata_podstawa wymagana (bramka 1)
```

---

## 7. REGUŁY BRZEGOWE I LEARNING

1. **Przedawnienie liczone, nie założone.** `uplyw` musi wynikać z `poczatek_biegu` + termin
   ± zawieszenia/przerwania (art. 121–124 KC). Brak wyliczenia = bramka 1 FAIL.
2. **Właściwość z pinpointem.** Każda podstawa właściwości ma przepis. Bramka 0 nie przejdzie
   na „sąd właściwy" bez wskazania artykułu.
3. **POMINIĘTA bramka 7 jest jawna.** Brak portfolio-indeksu → adnotacja, NIE udawany PASS.
4. **Agent nie pisze do vault.** Tylko do agent-vault; integracja należy do orchestratora.

> **Learning — myśleć jak prawnik na wszczęciu:** zanim cokolwiek policzysz, zadaj trzy
> pytania bramkowe: (a) *czy w ogóle dopuszczalne i przed jakim sądem* (reżim/właściwość),
> (b) *czy nie za późno* (przedawnienie/prekluzja), (c) *ile to kosztuje i czym ryzykuję*
> (WPS/opłata/ryzyko kosztowe). Dopiero pozytywne przejście tych trzech otwiera drogę do akt.

---

## 8. POWIĄZANIA

- Master vault: [`../_vault-master-schema.md`](../_vault-master-schema.md) (sekcja `vault.case`)
- Kontrakt: `../../contracts/danaco-contract-case.md`
- Etap: `../../stages/case/` · schemat etapu: `../../stages/case/vault-schema.md`
- Indeks: [`../danaco-index-schema.md`](../danaco-index-schema.md) · Delta: [`av-delta.md`](av-delta.md)
- TBD: `../../tbd/tbd-02-portfolio-indeks.md` · `../../tbd/tbd-06-vault-json-schema.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
