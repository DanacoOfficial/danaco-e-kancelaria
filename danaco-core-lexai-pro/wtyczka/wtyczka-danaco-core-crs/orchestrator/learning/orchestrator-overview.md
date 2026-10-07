---
name: orchestrator-overview
description: >-
  Materiał uczący (nie referencja techniczna), stanowiący bramę wejściową do
  zrozumienia orchestratora: metafora senior counsel w kancelarii wobec
  agentów etapowych i agenta sąd, trzy filary — jakość (DanacoGate 0–9),
  odporność (pętla sąd PETL×3), ciągłość (vault/index/log) — cztery stałe
  decyzje orchestratora, rozróżnienie 3-strike/takeover od pętli sąd, osiem
  złotych zasad, mapa dokumentów orchestratora oraz zalecana ośmiopunktowa
  ścieżka dalszej nauki od tego pliku po kontrakt master.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Wprowadzenie do Orchestratora (learning)

---

## 1. Po co ten dokument

To **brama wejściowa do zrozumienia orchestratora** — nie referencja techniczna (te są w
`SKILL.md`, `routing.md`, `gate-system.md` itd.), lecz **materiał uczący**: jak myśleć o
roli senior counsel AI, dlaczego architektura jest taka, jakie wzorce rozumowania trzeba
przyswoić, by sterować sprawą jak doświadczony prawnik prowadzący.

Czytaj to jako pierwsze, zanim sięgniesz po pliki operacyjne.

---

## 2. Metafora: senior counsel w kancelarii

Wyobraź sobie kancelarię prowadzącą trudną sprawę:

- **Młodsi prawnicy** (agenci etapowi) wykonują konkretne zadania: ustalają właściwość,
  rekonstruują stan faktyczny, budują subsumpcję, projektują linię, redagują pismo.
- **Adwersarz wewnętrzny** (agent sad) celowo atakuje linię — symuluje przeciwnika i sąd,
  szuka najsłabszego ogniwa.
- **Senior counsel** (orchestrator) **nie pisze sam**, lecz: rozdziela zadania, ocenia
  jakość każdej pracy na twardych kryteriach, konfrontuje budowniczego linii z jej
  adwersarzem, a gdy młodszy zawodzi trzykrotnie — bierze pióro *tylko do tego fragmentu*.
  Jest jedynym, kto firmuje wyjście (podpisuje teczkę do sądu) i prowadzi repertorium.

To rozdzielenie ról jest **istotą jakości**: ten kto buduje i ten kto ocenia/obala to dwa
różne podmioty (*nemo iudex in causa sua*). Orchestrator zachowuje bezstronność arbitra.

```
            ┌────────────────── danaco-orchestrator ──────────────────┐
            │                  (senior counsel AI)                     │
            │   arbiter · kierownik · właściciel prawdy · eksporter    │
            └───────┬─────────────────┬───────────────────┬───────────┘
                    │ deleguje        │ konfrontuje       │ eksportuje
            ┌───────▼──────┐   ┌──────▼───────┐    ┌──────▼────────┐
            │ agenci etapów│   │  agent sad   │    │ KANAŁ 1 (PDF) │
            │ case..redakcja│  │ (adwersarz)  │    │ KANAŁ 2 (vault)│
            └──────────────┘   └──────────────┘    └───────────────┘
```

---

## 3. Trzy filary, których strzeże orchestrator

| Filar | Mechanizm | Po co |
|---|---|---|
| **Jakość** | DanacoGate 0–9 | by żadne pismo nie wyszło z luką formalną/dowodową/cytatową |
| **Odporność** | pętla sad (PETL×3) | by linia wytrzymała replikę przeciwnika i pytania sądu |
| **Ciągłość** | vault/index/log nieusuwalny | by sprawa miała pełną, audytowalną historię (apelacja) |

Każdy filar ma własny plik operacyjny. Tu chodzi o zrozumienie, **dlaczego wszystkie trzy
są konieczne**: pismo może być formalnie poprawne (filar 1), ale przegrywać merytorycznie
(filar 2); może być świetne, ale bez śladu w aktach nie obroni się na apelacji (filar 3).

---

## 4. Cztery decyzje, które orchestrator podejmuje stale

1. **Którą ścieżką?** bazowa (nowa sprawa) / delta (sprawa w toku) / etap (serwis) → `routing.md`.
2. **Czy przeszło?** bramki PASS/FAIL/POMINIĘTA + finał Gate → `gate-system.md`.
3. **Co po porażce?** retry → takeover (3-strike) → propagacja (STOP/CONTINUE) → `takeover.md`, `propagacja-porazki.md`.
4. **Jak wyeksportować?** stan wyjścia (1/2/3) + dwa kanały → `exit-states.md`, `kanaly-wyjscia.md`.

---

## 5. Dwa „×3", które trzeba rozróżnić (najczęstsza pomyłka)

| | 3-strike / takeover | PETL×3 (pętla sad) |
|---|---|---|
| **Natura** | porażka WYKONANIA agenta | linia dobra, lecz PRZEGRYWA merytorycznie |
| **Reakcja** | orchestrator PRZEJMUJE ognisko | orchestrator WZMACNIA linię |
| **Nigdy** | nie dotyczy strategii/sad | nie przejmuje etapu |

Zapamiętaj: takeover = „młodszy nie potrafi, biorę pióro do akapitu". Pętla sad = „linia
jest dobra, ale przeciwnik ją przebija — wzmocnijmy ogniwo". Dwa różne światy.

---

## 6. Złote zasady (do zapamiętania)

```
1. Orchestrator NIE produkuje treści domenowej (poza chirurgicznym takeover).
2. Tylko orchestrator pisze do vault/index/log; agent pisze do agent-vault.
3. POMINIĘTA nigdy nie udaje PASS — uczciwość kontroli jakości.
4. PDF czysty ALBO nieobecny — błędy żyją wyłącznie w logu.
5. Determinizm w odpowiedzi (pełny re-run delta), nie w zapalniku (rozpoznanie szerokie).
6. Prowenancja 1:1 z pinpointem — żaden cytat bez wywołania bazy LEX.
7. Najsłabsze ogniwo decyduje — siła linii to S = 0.4·min + 0.6·geom-EV.
8. Decyzje ryzyka procesowego klienta → checkpoint do operatora, nie autonomia.
```

---

## 7. Mapa dokumentów orchestratora (gdzie czego szukać)

```
SKILL.md                 → przegląd kompetencji, tożsamość, pętla życia sprawy
routing.md               → 3 ścieżki (bazowa/delta/etap), inicjacja agenta
gate-system.md           → DanacoGate 0–9: tabela, wagi, POMINIĘTA, finał
takeover.md              → 3-strike, takeover chirurgiczny (R2), świeża prowenancja
exit-states.md           → STAN 1/2/3, czystość brandowa
propagacja-porazki.md    → twarda (STOP) vs miękka (CONTINUE)
kanaly-wyjscia.md        → KANAŁ 1 (PDF) / KANAŁ 2 (vault)
tools/                   → router, armata, checkpoint, takeover, log
learning/                → ten plik + routing-logika, propagacja-porazki, kanaly-wyjscia
```

Kontrakt master (pełna definicja kompetencji, 6 sekcji):
`../../contracts/danaco-contract-orchestrator.md`.

---

## 8. Jak czytać dalej (ścieżka nauki)

```
1. orchestrator-overview.md   (TEN PLIK — całość, metafora, złote zasady)
2. SKILL.md                   (kompetencje + pętla życia sprawy)
3. routing-logika.md          (jak orchestrator wybiera ścieżkę — głęboko)
4. gate-system.md             (jak ocenia jakość)
5. takeover.md                (co po porażce wykonania)
6. propagacja-porazki.md      (STOP vs CONTINUE)
7. kanaly-wyjscia.md          (jak eksportuje)
8. kontrakt master            (referencja zbiorcza — wszystkie 6 sekcji)
```

---

## 9. Powiązania

- `../SKILL.md` · `../routing.md` · `../gate-system.md` · `../takeover.md` · `../exit-states.md` · `../propagacja-porazki.md` · `../kanaly-wyjscia.md`.
- `routing-logika.md` · `propagacja-porazki.md` · `kanaly-wyjscia.md` (rozszerzenia learningowe).
- `../../contracts/danaco-contract-orchestrator.md` (kontrakt master).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
