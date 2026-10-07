---
name: system-bramek-0-9
description: >-
  Wykład cross-etapowy o dziesięciu bramkach jakości DanacoGate 0–9: pełna
  tabela z wagami (KRYTYCZNA, BLOKUJĄCA, Wysoka, Średnia), przedmiotem
  kontroli i zachowaniem przy FAIL, charakterystyka każdej bramki wg
  metodyki prawniczej, zasada POMINIĘTA (brak danych nie udaje PASS), różnica
  między audytem na poziomie modułu agenta a finałowym re-audytem orchestratora,
  mapa bramek na etapy i moduły pipeline, relacja do reguły 3-strike i pętli
  PETL oraz listy kontrolne dla agenta i orchestratora.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning cross-etapowy — System bramek DanacoGate 0–9

> Dokument metodyczny dla **orchestratora i wszystkich agentów**. Uczy serca kontroli
> jakości całego systemu: **dziesięciu bramek DanacoGate (0–9)** — co każda sprawdza,
> jaką wagę ma, jakiemu **ryzyku zawodowemu** odpowiada i co dzieje się przy FAIL.
> Wyjaśnia zasadę **POMINIĘTA** (bramka bez danych NIE udaje PASS — P2), różnicę między
> audytem **per-modułowym** (przyrostowym, agent) a **finałowym re-audytem** (raz, przed
> eksportem, orchestrator) oraz mapuje, które bramki działają na którym etapie.

---

## 1. Czym są bramki — operacjonalizacja należytej staranności zawodowej

Bramki DanacoGate to **nie biurokracja**. To operacjonalizacja **należytej staranności
zawodowej** (art. 355 § 2 KC dla profesjonalisty). Każda bramka odpowiada konkretnemu,
realnemu **ryzyku zawodowemu** — temu samemu, za które prawnik odpowiada wobec klienta
i przed organami dyscyplinarnymi:

```
   bramka 1 (terminy)     → utrata terminu     → odpowiedzialność odszkodowawcza
   bramka 3 (prowenancja) → fałszywy cytat     → odpowiedzialność dyscyplinarna
   bramka 2 (pokrycie)    → teza bez dowodu     → przegrana sprawa (art. 6 KC)
   bramka 0 (reżim)       → zła droga/sąd       → zwrot/odrzucenie, utrata czasu
```

> **Teza:** Bramka to pytanie „CZY ten wynik spełnia standard jakości, który pozwala
> go użyć lub wyeksportować". Przejście bramki nie jest formalnością — to świadectwo,
> że konkretne ryzyko zawodowe zostało zaadresowane.

---

## 2. Pełna tabela bramek DanacoGate 0–9 (z wagami)

| Nr | Przedmiot kontroli | Waga | Stosowana w | Przy FAIL |
|---|---|---|---|---|
| **0** | Reżim i dopuszczalność (w ratio: TEMPORALNY FAIL — R1) | KRYTYCZNA | case M2, ratio M1+M4 (temporalna), redakcja M1 + finał | STOP etapu |
| **1** | Terminy i koszty | KRYTYCZNA | case M3, akta M5, redakcja M4+M6 + finał | STOP eksportu |
| **2** | Pokrycie dowodowe/normatywne + pinpoint (P2) | KRYTYCZNA | akta M3+M6, ratio M1+M4 (progi P2), redakcja M4 + finał | STOP eksportu |
| **3** | Prowenancja LEX | BLOKUJĄCA | ratio M1+M2, redakcja finał | BLOKADA PDF |
| **4** | Formalia i brief | Wysoka | redakcja M1+M5 + finał | Retry agenta |
| **5** | Zarzuty zaskarżeniowe | KRYTYCZNA/Wysoka | redakcja M3 + finał [POMINIĘTA jeśli N/A] | Retry / STOP |
| **6** | Warstwa językowa | Średnia/BLOKUJĄCA | redakcja M2+M5 + finał | Retry / blokada |
| **7** | Spójność grafu sprawy | Wysoka | case M4, akta M3+M4, ratio M3–M5, strategia M1+M3, sad M2 + finał | Retry agenta |
| **8** | Wierność cytatu | Wysoka | ratio M2+M4+M5, redakcja M5 + finał | Retry agenta |
| **9** | Synteza — werdykt | — | strategia M3+M4, sad per-iteracja, finał | — (agregacja) |

---

## 3. Charakterystyka każdej bramki (metodyka prawnicza)

- **Bramka 0 — Reżim i dopuszczalność.** Czy sprawa w ogóle nadaje się do prowadzenia
  tą drogą: właściwy reżim (cywilny / karny / administracyjny), dopuszczalność drogi
  sądowej (art. 2 KPC), brak przeszkód procesowych — powaga rzeczy osądzonej (art. 366
  KPC), zawisłość sporu / litispendencja (art. 192 pkt 1 KPC). **KRYTYCZNA** — błąd tu
  unieważnia wszystko dalej. Pismo doskonałe złożone do niewłaściwego sądu = zwrot.
- **Bramka 1 — Terminy i koszty.** Czy zachowane są terminy materialne (przedawnienie,
  art. 118 KC) i procesowe (termin do wniesienia środka zaskarżenia), czy obliczona
  opłata i WPS. **KRYTYCZNA** — uchybienie terminowi może oznaczać **nieodwracalną**
  utratę roszczenia (zarzut peremptoryjny → oddalenie).
- **Bramka 2 — Pokrycie dowodowe + pinpoint.** Czy każde twierdzenie faktyczne ma
  wskazany dowód z **pinpointem** (konkretna karta akt, punkt dokumentu). **KRYTYCZNA** —
  twierdzenie bez dowodu to twierdzenie nieudowodnione (art. 6 KC — ciężar dowodu;
  art. 232 KPC — obowiązek wskazania dowodów).
- **Bramka 3 — Prowenancja LEX.** Czy każdy powołany przepis / orzeczenie pochodzi
  z **rzeczywistego wywołania bazy LEX 1:1** (nie z pamięci modelu). **BLOKUJĄCA** —
  cytat zmyślony lub nieaktualny to katastrofa zawodowa; **brak retry**, bo to nie
  kwestia jakości, lecz **prawdy źródła**.
- **Bramka 4 — Formalia i brief.** Czy spełnione są wymogi formalne pisma (art. 126 KPC
  i nast.) oraz czy brief operatora (11 elementów) jest zatwierdzony i pokryty. **Wysoka**.
- **Bramka 5 — Zarzuty zaskarżeniowe.** Czy w środku zaskarżenia zarzuty są poprawnie
  sformułowane (np. art. 368 § 1 KPC dla apelacji). **POMINIĘTA jeśli N/A** — gdy pismo
  nie jest środkiem zaskarżenia (np. zwykły pozew). Gdy dotyczy — KRYTYCZNA.
- **Bramka 6 — Warstwa językowa.** Czy język jest precyzyjny, jednoznaczny, wolny od
  sprzeczności i wad stylistycznych podważających autorytet pisma. **Średnia/BLOKUJĄCA** —
  ocena per kontekst (drobna usterka → retry; sprzeczność wywracająca sens → blokada).
- **Bramka 7 — Spójność grafu sprawy.** Czy fakty, dowody, normy i wnioski tworzą
  **spójny graf** bez sprzeczności wewnętrznych. **Najczęściej stosowana bramka** —
  strażnik koherencji całej sprawy, obecny na niemal każdym etapie.
- **Bramka 8 — Wierność cytatu.** Czy cytat brzmi **1:1 ze źródłem** ORAZ czy
  **WSKAZUJE NORMĘ + POPIERA AUTORYTETEM** (most argumentacyjny, P5) — przepis bez
  autorytetu lub autorytet bez przepisu = FAIL. **Wysoka**.
- **Bramka 9 — Synteza — werdykt.** Bramka **agregacyjna**, bez mechanizmu FAIL —
  produkuje werdykt zbiorczy (np. wynik PETL w sad, ocena syntezy strategii). Nie
  blokuje, lecz **orzeka**.

---

## 4. Wagi — co dokładnie robi FAIL (definicje operacyjne)

| Waga | Definicja | Zachowanie przy FAIL |
|---|---|---|
| **KRYTYCZNA** | Blokuje eksport | Retry ×3 → takeover (R2) → eksport STAN 2 |
| **BLOKUJĄCA** | Blokuje PDF | **Brak retry** — vault/index/log bez PDF |
| **Wysoka** | Nie blokuje eksportu samodzielnie | Retry ×3 → takeover STAN 2 |
| **Średnia/BLOKUJĄCA** | Mieszana | Ocena orchestratora per kontekst pisma |
| **— (synteza)** | Werdykt zbiorczy | Brak mechanizmu FAIL — wynik agregacyjny |

### 4.1 Reguła brzegowa: BLOKUJĄCA vs KRYTYCZNA (różnica subtelna i ważna)

```
KRYTYCZNA  → daje szansę naprawy (retry ×3, potem takeover)
             błąd jest NAPRAWIALNY wysiłkiem.

BLOKUJĄCA  → BRAK retry (bramka 3 prowenancja)
             albo cytat pochodzi z bazy 1:1, albo nie — trzykrotne próbowanie
             nie zmieni faktu, że źródło nie istnieje.
             FAIL = vault/index/log eksportowane BEZ PDF
             (PDF z fałszywym cytatem nie może powstać).
```

> **Kontrprzykład.** „Retry ×3 zawsze załatwi sprawę." NIE — bramka 3 (BLOKUJĄCA)
> nie ma retry, bo to nie kwestia wysiłku, lecz **istnienia źródła**. Pomylenie wagi
> bramki = błąd architektoniczny.

---

## 5. Zasada POMINIĘTA — bramka bez danych NIE symuluje PASS (P2)

To jedna z **najważniejszych reguł uczciwości** systemu. Bramka bez danych **nie
udaje**, że przeszła.

```
status = POMINIĘTA   (≠ PASS,  ≠ FAIL)
adnotacja OBLIGATORYJNA: "bramka [N] POMINIĘTA — brak danych: [przyczyna]"

POMINIĘTA NIE blokuje pipeline automatycznie.
POMINIĘTA × bramka KRYTYCZNA  = FLAG dla operatora (nie blokada automatyczna).
POMINIĘTA zawsze pojawia się w raporcie finałowym Gate.
```

### 5.1 Dlaczego to ma znaczenie

Symulowanie PASS na bramce bez danych to **ukrycie luki** — najbardziej podstępny
rodzaj wady, bo **niewidoczny**. System z zasady ujawnia luki jawnie: POMINIĘTA jest
**widocznym świadectwem** tego, czego nie zweryfikowano. Na bramkach KRYTYCZNYCH
POMINIĘTA trafia do operatora jako flaga — to decyzja **człowieka**, czy ryzyko luki
jest akceptowalne.

> **Wzorzec rozumowania.** Bramka 5 (zarzuty zaskarżeniowe) w zwykłym pozwie nie ma
> przedmiotu — pozew nie jest środkiem zaskarżenia. Poprawnie: status POMINIĘTA
> z adnotacją „pismo nie jest środkiem zaskarżenia". Błędnie: PASS (sugeruje, że
> zarzuty sprawdzono, choć ich nie ma) albo FAIL (sugeruje wadę, której nie ma).
> POMINIĘTA to jedyna uczciwa odpowiedź.

---

## 6. Sekwencja: per-modułowa (przyrostowa) vs finał (re-audyt)

To **jedno narzędzie `danaco-tool-gate-audyt` w dwóch trybach**:

```
╔═══════════════════════════════════════════════════════════════════════════════╗
║ PER-MODUŁOWY (przyrostowy) — AGENT                                            ║
║   podzbiór bramek 0–9 stosowany PRZYROSTOWO, właściwy per moduł etapu         ║
║   agent wywołuje gate-audyt W TRAKCIE swojej pracy (fail-fast)                ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║ FINAŁ (pełny re-audyt) — ORCHESTRATOR                                         ║
║   pełny re-audyt 0–9 po M5 redakcji, przed eksportem                          ║
║   JEDYNE miejsce pełnego re-audytu — orchestrator wywołuje finał              ║
╚═══════════════════════════════════════════════════════════════════════════════╝
```

### 6.1 Dlaczego przyrostowo, a nie raz na końcu

Gdyby wszystkie bramki uruchamiać dopiero na finale, błąd wykryty na etapie case
(np. zły reżim) ujawniłby się dopiero po przejściu całego pipeline — kosztownie,
z koniecznością cofania całego łańcucha. Bramki przyrostowe **łapią błąd najwcześniej,
jak to możliwe** (fail-fast). Finał jest **siatką bezpieczeństwa**: re-audytuje
WSZYSTKO razem, bo na styku etapów powstają niespójności niewidoczne lokalnie (np.
cytat zgodny w ratio, ale niespójny z brzmieniem przepisanym do pisma w redakcji).

### 6.2 Mapa: które bramki na którym etapie/module (przyrostowo)

```
case       M2 → 0          M3 → 1          M4 → 7
akta       M3 → 2, 7       M4 → 7          M5 → 1          M6 → 2
ratio      M1 → 0, 2, 3    M2 → 3, 8       M3 → 7          M4 → 0, 2, 7, 8 M5 → 7, 8
strategia  M1 → 7          M3 → 7, 9       M4 → 9
sad        per-iteracja → 9                M2 → 7
redakcja   M1 → 0, 4       M2 → 6          M3 → 5          M4 → 1, 2       M5 → 4, 6, 8
           FINAŁ → 0–9 (orchestrator, jedyne miejsce pełnego re-audytu)
```

### 6.3 Finał DanacoGate 0–9 — trzy wyniki

```
INPUT:     gotowe pismo (A–G lub A–D) + vault + brief (11 elementów)
WYWOŁANIE: po M5 redakcji, przed eksportem — wywołuje ORCHESTRATOR

╔═══════════════════════════════════════════════════════════════════════════════╗
║ DOPUSZCZONE → eksport KANAŁ 1 (PDF) + KANAŁ 2 (vault/index/log)               ║
║               wpis: danaco-log(DOPUSZCZONE, artefakty, timestamp)             ║
║                                                                               ║
║ DO POPRAWY  → orchestrator wskazuje KONKRETNY etap do zawrócenia              ║
║               + konkretne korekty (lista z pinpointem) → ponowny finał        ║
║                                                                               ║
║ ZABLOKOWANE → STOP, BRAK PDF                                                  ║
║               paczka: vault/index/log z error_log                             ║
║               zasada czystości brandowej: PDF NIEOBECNY (nigdy z błędami)     ║
╚═══════════════════════════════════════════════════════════════════════════════╝
```

> **Zasada czystości brandowej.** PDF brandowy powstaje **wyłącznie** z treści, która
> przeszła pełny finał Gate. Pismo z błędem nie dostaje PDF — operator otrzymuje paczkę
> vault/index/log z error_logiem, ale nigdy brandowanego dokumentu z wadą. To ochrona
> autorytetu marki: nazwa kancelarii nie firmuje produktu wadliwego.

---

## 7. Relacja bramek do reguły 3-strike i pętli PETL

```
FAIL bramki KRYTYCZNEJ/Wysokiej  →  retry ×3  →  takeover R2 (STAN 2)
                                     └── to reguła 3-STRIKE (porażka WYKONANIA)

bramka 9 (synteza) w sad per-iteracja  →  werdykt PETL: BRONI SIĘ / UPADA / DO PRZEBUDOWY
                                          └── to pętla PETL (słabość MERYTORYCZNA)
```

Bramki **napędzają** oba mechanizmy, ale ich nie zastępują. Granica 3-strike vs PETL —
[`regula-3-strike.md`](regula-3-strike.md) §6.

---

## 8. Mentalna lista kontrolna (agent + orchestrator)

```
  AGENT — po każdym module:
  [ ] Które bramki dotyczą tego modułu?                  → mapa §6.2
  [ ] Brak danych dla bramki? → status POMINIĘTA + adnotacja (NIE PASS)  → §5
  [ ] FAIL? → retry; trzeci FAIL tej bramki → eskalacja takeover         → §7

  ORCHESTRATOR — przed eksportem:
  [ ] Wywołałem FINAŁ 0–9 (pełny re-audyt)?              → §6.3
  [ ] Wszystkie POMINIĘTA × KRYTYCZNA → flaga operatora?  → §5
  [ ] Wynik finału: DOPUSZCZONE / DO POPRAWY / ZABLOKOWANE → §6.3
  [ ] ZABLOKOWANE → BRAK PDF, paczka z error_log         → czystość brandowa
```

---

## Powiązania

- Poprzednio: [`regula-3-strike.md`](regula-3-strike.md)
- Architektura ról: [`architektura-agentowa.md`](architektura-agentowa.md) · narzędzia: [`segregacja-narzedzi.md`](segregacja-narzedzi.md) §5
- Kontrakt: [`../contracts/danaco-contract-orchestrator.md`](../contracts/danaco-contract-orchestrator.md) (SEKCJA 2 DanacoGate)
- Orchestrator infra: [`../orchestrator/gate-system.md`](../orchestrator/gate-system.md)
- Narzędzie: [`../tools/orchestrator/danaco-tool-gate-audyt.md`](../tools/orchestrator/danaco-tool-gate-audyt.md)
- Indeks learning: [`_index.md`](_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
