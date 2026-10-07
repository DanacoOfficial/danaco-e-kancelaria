---
name: danaco-strategia
description: >-
  Czwarte ogniwo pipeline (case → akta → ratio → strategia ⇄ sad → redakcja) — pierwszy etap, który nie rekonstruuje sprawy, lecz projektuje jej rozstrzygnięcie. Buduje 6-wymiarową kontrargumentację, armatę ofensywną (R10), wybiera linię wiodącą formułą siły S (P8), liczy prognozę z profilem ryzyka ogona (R4) i widełki ugodowe z BATNA. Sekcje armata + linia_wiodaca to wejście do próbnego sądu (PETL). Bramki: 7 (spójność i siła linii), 9 (synteza). Agent: danaco-agent-strategia.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---
# danaco-STRATEGIA

> Agent: `danaco-agent-strategia` · Kontrakt: [`../../contracts/danaco-contract-strategia.md`](../../contracts/danaco-contract-strategia.md) · Bramki: **7 · 9**

---

## Cel etapu

Strategia przekształca **kandydatów na linię** (produkt etapu ratio) w **decyzję strategiczną**: którą linią uderzyć, czym zburzyć narrację przeciwnika, ile spór realnie wart (EV i ogon ryzyka) oraz kiedy ugoda bije proces (BATNA). Produkuje memorandum strategiczne dla operatora i — co architektonicznie kluczowe — dostarcza **amunicję** (`armata` + `linia_wiodaca`) do próbnego sądu `danaco-agent-sad`.

---

## 1. Miejsce w pipeline — dlaczego strategia jest punktem zwrotnym

```
case ───▶ akta ───▶ ratio ───▶ STRATEGIA ⇄ sad ───▶ redakcja
 (co?)    (fakty)   (norma)    (JAK WYGRAĆ)  (test)   (pismo)
                               ▲        │
                               │        └─ armata + linia_wiodaca = WEJŚCIE A do PETL
                               └─ wzmocnienie/przebudowa linii po FAIL (max ×3)
```

Etapy poprzedzające ustaliły **co jest** (case = reżim i strony; akta = fakty, dowody, narracja przeciwnika; ratio = subsumpcja i orzecznictwo). Strategia odpowiada na pytanie jakościowo inne: **jak tym wygrać**. To jest etap **myślenia adwersaryjnego** — prawnik praktyk nie układa argumentów w próżni, lecz *przeciw konkretnej narracji przeciwnika i przeciw realnemu ryzyku przegranej*.

### Cztery osie pracy strategii

| Oś | Moduł | Pytanie | Inwariant |
|---|---|---|---|
| Defensywno-ofensywna | M1 contra + M2 armata | Co przeciwnik powie i czym to zburzyć? | R10 ARMATA-SALWA |
| Selekcji | M3 trigger | Która linia ma realnie największą siłę procesową? | P8 (formuła S) |
| Prognostyczna | M4 prognoza | Jaka jest wartość oczekiwana i jaki jest ogon ryzyka? | R4 RYZYKO-OGONA |
| Ugodowa | M5 ugoda | Kiedy ugoda bije proces? Gdzie widełki? | BATNA |

### Specyfika architektoniczna — dostawca amunicji do PETL

Sekcja `armata` (produkt M2) wraz z `linia_wiodaca` (produkt M3) jest **jedynym wyjściem strategii czytanym przez `danaco-agent-sad`**. To czyni strategię dostawcą amunicji do próbnego sądu. Stąd sprzężenie zwrotne: gdy sad obali linię (werdykt **UPADA**, FAIL ≥80%), orchestrator ujawnia tezę obalającą agentowi strategii, a ten **wzmacnia lub przebudowuje** linię. Strategia jest więc **jedynym etapem, który może być wywołany ponownie w obrębie jednego biegu bazowego** — do 3× przez pętlę sad.

---

## 2. Metodyka prawnicza etapu (DLACZEGO tak)

**Strategia bez modelu siły to życzeniowe myślenie; strategia bez prognozy ogona to hazard cudzym majątkiem.**

Polski proces cywilny operuje **zasadą odpowiedzialności za wynik** (art. 98 § 1 KPC): strona przegrywająca zwraca koszty zastępstwa procesowego przeciwnika. Pojedyncza wartość oczekiwana (EV) tego nie widzi — **uśrednia ryzyko ogona do zera**. Klient z 70% szansy na +100 000 zł i 30% szansy na −250 000 zł (żądanie + koszty obu stron + nieegzekwowalność) ma dodatni EV, a mimo to racjonalny doradca **odradzi proces**, bo ogon go zrujnuje. To sedno modułu M4 i reguły **R4**: EV mówi „średnio się opłaca", profil ogona mówi „ale jak przegrasz, to upadniesz" — i to drugie jest dla klienta ważniejsze.

Podstawy normatywne, na których operuje etap:
- **art. 98 KPC** — odpowiedzialność za wynik (koszty); fundament R4 i M5.
- **art. 484 § 2 KC** — miarkowanie kary umownej; typowa linia obronna w kontraktach.
- **art. 5 KC** — nadużycie prawa podmiotowego; częsta linia zapasowa.
- **art. 379 KPC** — nieważność postępowania; wymiar PROCEDURALNY macierzy M1.
- **art. 32, 45 Konstytucji RP** — równość, prawo do sądu; wymiar KONSTYTUCYJNY macierzy M1.
- **ustawa z 17.06.2004 o skardze na przewlekłość** — delta klasy E (stagnacja).

---

## 3. Wywołanie bazowe — kiedy i co agent robi

### Warunek wejścia (twardy)

Etap startuje **po ukończeniu `danaco-ratio`**. Zależność jest **TWARDA** — orchestrator nie deleguje strategii, dopóki vault nie zawiera ukończonej sekcji `ratio`:

```
WARUNEK WEJŚCIA (twardy):
  vault.ratio.subsumpcja        != null   (kotwice 5-elementowe: NORMA/PRÓG/FAKT/DOWÓD/SKUTEK)
  vault.ratio.kandydaci_linia   != null   (kandydaci po ratio M4)
  vault.ratio.orzecznictwo      != null   (ranking + WSKAZUJE_NORMĘ + POPIERA_AUTORYTETEM)
  IF którykolwiek = null → orchestrator NIE deleguje → STOP / powrót do ratio
```

Uzasadnienie: armata (M2) i trigger (M3) operują wprost na kotwicach subsumpcji 5-elementowych i rankingu orzecznictwa — bez nich linia nie ma fundamentu normatywnego ani dowodowego.

### Sekwencja modułów (SEKWENCYJNA M1 → M5)

```
┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐
│ M1       │──▶│ M2       │──▶│ M3       │──▶│ M4       │──▶│ M5       │
│ contra   │   │ armata   │   │ trigger  │   │ prognoza │   │ ugoda    │
│ 6 wym.   │   │ (ofens.) │   │ (wybór)  │   │ (EV+ogon)│   │ (BATNA)  │
│ Gate 7   │   │ → vault  │   │ Gate 7,9 │   │ Gate 9   │   │ (operat.)│
└──────────┘   └────┬─────┘   └──────────┘   └──────────┘   └──────────┘
                    │
                    └──▶ armata → vault → READ przez danaco-agent-sad (WEJŚCIE A do PETL)
```

| Moduł | Plik | Produkt | Bramka |
|---|---|---|---|
| M1 contra | [`modules/danaco-mod-contra.md`](modules/danaco-mod-contra.md) | macierz 6-wymiarowa + riposty + ranking zagrożeń | 7 |
| M2 armata | [`modules/danaco-mod-armata.md`](modules/danaco-mod-armata.md) | cios główny + rezerwowy, S, prowenancja przed PETL | — (R10 wykonuje orchestrator) |
| M3 trigger | [`modules/danaco-mod-trigger.md`](modules/danaco-mod-trigger.md) | linia wiodąca (1–2) + zapasowe + ewentualne | 7, 9 |
| M4 prognoza | [`modules/danaco-mod-prognoza.md`](modules/danaco-mod-prognoza.md) | 3 scenariusze + EV + profil ogona + próg ugodowy | 9 |
| M5 ugoda | [`modules/danaco-mod-ugoda.md`](modules/danaco-mod-ugoda.md) | widełki + BATNA + ocena oferty | — (operator) |

---

## 4. Wywołanie delta — kiedy i co agent weryfikuje

Orchestrator wywołuje `delta` z opisem zapalnika. Zapalnik jest **OTWARTY** (nieenumeratywny) — klasy A–E to przykłady, nie taksonomia.

### KROK 0 DELTA — obligatoryjny (przed jakimkolwiek modułem)

```
1. READ danaco-vault (sekcja: strategia) — poprzedni wynik (baza odniesienia)
2. READ opis zapalnika + klasa_zapalnika + cel_adwersaryjny z promptu orchestratora
3. TEST TWARDEGO WARUNKU POWROTU DO AKT (R6 — v2 + filtr relacyjny):
   DOMYŚLNIE FALSE (start od vault).
   TRUE wtedy i tylko wtedy, gdy nowe okoliczności odsyłają do stanu o ŹRÓDLE W AKTACH
        nieobecnego w vault/index AND zachodzi RELACJA do istniejącej linii/subsumpcji.
   UNCERTAIN → domniemanie FALSE + adnotacja-flaga dla orchestratora.
   Decyzja jest TWARDA (if/then), NIE uznaniowa.
```

### Zadania delta

| Tryb | Warunek | Zadanie per moduł |
|---|---|---|
| ZAWSZE | każdy zapalnik | weryfikacja macierzy M1, weryfikacja linii M3, przeliczenie prognozy M4 (+ R4) |
| klasa C | niekorzystny wyrok | DODATKOWY — nowa linia per zaskarżenie (jak sąd II inst. broni wyroku; armata = zarzut zaskarżenia; prognoza per środek) |
| klasa D | wątek równoległy | UTRZYMAJ główny + UZUPEŁNIJ/DODATKOWY ocena wątku (precedens vs. res iudicata) |
| klasa E | stagnacja | strategia per skarga na przewlekłość (ustawa 17.06.2004) vs. ponaglenie (art. 37 KPA) |

Pełna specyfikacja: CZĘŚĆ II kontraktu + [`../delta/`](../delta/).

---

## 5. Segregacja uprawnień

```
READ:  vault.ratio (subsumpcja, kandydaci_linia, orzecznictwo, argumentacja_niezbo)
       vault.akta  (mapa_dowodowa, dekompozycja_narracji, hipotezy_niewiarygodnosci)
       vault.case  (koszty — READ, NIE ponowne wywołanie kalkulatora)
       danaco-index / danaco-log (VPS) — READ
WRITE: danaco-agent-vault (strategia) — sekcje per moduł        [bieg bazowy]
       danaco-agent-vault-delta (strategia) — per sesja          [delta]
BRAK:  danaco-agent-vault (inne etapy)
       danaco-vault (główny) — zapis WYŁĄCZNIE orchestrator po przesianiu
studio_analiza_prawna: NIE (wyłącznie danaco-agent-redakcja)
IZOLACJA: armata + linia_wiodaca → READ przez danaco-agent-sad; linie_zapasowe + ewentualne NIE
```

---

## 6. Bramki jakości

| Bramka | Warunek | Waga | Gdy FAIL |
|---|---|---|---|
| **7** | spójność grafu kontrargumentów + siła linii wiodącej (S wyprowadzona, nie zgadnięta) | Wysoka | retry agenta ×3 → takeover CHIRURGICZNY (STAN 2) |
| **9** | synteza strategiczna — werdykt zbiorczy (macierz + armata + linia + prognoza + ugoda spójne) | — (synteza) | korekta syntezy |

**Bramki 3 (prowenancja) i 8 (wierność)** dotyczą armaty, ale wykonuje je **orchestrator** w ramach R10 ARMATA-SALWA *przed* przekazaniem do sad — patrz M2 i kontrakt SEKCJA 3.

> **Konwencja statusu:** PASS / FAIL (retry ×3) / POMINIĘTA (jawna adnotacja, NIGDY nie symuluje PASS).

---

## 7. Wyjście etapu

```
danaco-agent-vault (sekcja: strategia):
    kontrargumentacja, armata [READ ONLY sad], linia_wiodaca, linie_zapasowe,
    ewentualne [NIE do sad], prognoza, ugoda, meta, bramki
Schemat: vault-schema.md  ·  Master: ../../vault/agent-vault-schemas/av-strategia.md

Artefakt PDF (autor: agent — STAN 1):
    Memorandum strategiczne — linia wiodąca, macierz kontrargumentów,
    3 scenariusze + profil ogona, rekomendacja ugodowa.
```

---

## 8. Powiązania

- **Kontrakt:** [`../../contracts/danaco-contract-strategia.md`](../../contracts/danaco-contract-strategia.md) (dwie delegatury)
- **Agent:** [`agent.md`](agent.md) · **Vault:** [`vault-schema.md`](vault-schema.md) · **Master schema:** [`../../vault/agent-vault-schemas/av-strategia.md`](../../vault/agent-vault-schemas/av-strategia.md)
- **Moduły:** [`modules/`](modules/) (M1–M5) · **Learning:** [`learning/`](learning/) (6 dokumentów)
- **Poprzedni etap:** [`../ratio/`](../ratio/) (subsumpcja, kandydaci linii, orzecznictwo)
- **Następny etap (pętla):** [`../sad/`](../sad/) (czyta `armata` + `linia_wiodaca` = WEJŚCIE A do PETL)
- **Źródło hipotez (P1):** [`../akta/`](../akta/) (`hipotezy_niewiarygodnosci` dla armaty ŚCIEŻKA 2)
- **Narzędzie siły:** [`../../orchestrator/tools/danaco-tool-orchestrator-armata.md`](../../orchestrator/tools/danaco-tool-orchestrator-armata.md) (P8)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
