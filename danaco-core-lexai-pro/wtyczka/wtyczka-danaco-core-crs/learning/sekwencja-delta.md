---
name: sekwencja-delta
description: >-
  Wykład cross-etapowy o ścieżce DELTA (sprawa w toku): delta biegnie dokładnie
  tą samą sekwencją co bieg bazowy (case→akta→ratio→strategia⇄sad→redakcja), lecz
  uruchamia delegaturę DELTA. Omawia zapalnik OTWARTY (klasy A–E jako soczewki),
  pięć trybów wyniku (UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/WYCOFANIE), re-run
  dla każdego etapu z bramkami, twardy warunek powrotu do akt R6 (gradacja
  G1–G3), warunki WYCOFANIA R5, zachowanie vault, adnotacje eksportu oraz
  przykład biegu delty z listą kontrolną.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning cross-etapowy — Sekwencja DELTA (pełny re-run sprawy w toku)

> Wykład o **drugiej ścieżce wywołania**: DELTA — sprawa **w toku**, do której wpłynął zapalnik
> (nowy fakt, replika, wyrok, wątek równoległy, stagnacja). Kluczowa teza architektury: **delta biegnie
> przez DOKŁADNIE TĘ SAMĄ sekwencję co bieg bazowy** — `case → akta → ratio → strategia ⇄ sad → redakcja` —
> tyle że uruchamia **delegaturę DELTA** (CZĘŚĆ II) każdego kontraktu, a nie delegaturę bazową (CZĘŚĆ I). Zapalnik
> jest **OTWARTY** (klasy A–E to przykłady, nie taksonomia), a re-run jest **ZAWSZE pełny**. Dokument
> uczy: każdy etap orzeka tryb (UTRZYMAJ / KORYGUJ / UZUPEŁNIJ / DODATKOWY / WYCOFANIE), a powrót do
> akt rządzi się **twardym warunkiem** (R6).

---

## 1. Jedna infrastruktura, dwa wywołania

```
   BIEG BAZOWY (nowa sprawa)      DELTA (sprawa w toku)
   ─────────────────────────      ─────────────────────
   vault.[etap] NIE istnieje      vault.[etap] ISTNIEJE
   kontrakt CZĘŚĆ I (bazowa)      kontrakt CZĘŚĆ II (delta)
   buduje od zera                 WERYFIKUJE istniejące + orzeka tryb zmiany
                    │                          │
                    └──── ta sama sekwencja ───┘
            case → akta → ratio → strategia ⇄ sad → redakcja
```

> **Dlaczego ta sama sekwencja.** Sprawa to **spójny graf** (fakty→normy→linia→pismo). Zapalnik może
> uderzyć w dowolne ogniwo, ale skutek **propaguje** w dół łańcucha: nowy fakt (akta) zmienia subsumpcję
> (ratio), ta zmienia linię (strategia), ta wymaga rehartowania (sad) i nowej redakcji. Dlatego nie ma
> „delty częściowej, która dotknie tylko jednego etapu" — re-run jest **pełny**, choć większość etapów
> może orzec UTRZYMAJ.

---

## 2. Zapalnik OTWARTY — nie klasyfikuj, rozpoznawaj

```
PYTANIE NIE BRZMI: "do której z pięciu rubryk to wrzucić?"
PYTANIE BRZMI:     "czy to wymaga czynności procesowej?"  → jeśli tak: to zapalnik.

KLASY A–E = SOCZEWKI (fokus / cel adwersaryjny / domyślny tryb), NIE szuflady:
  A — nowy materiał faktyczny/dowodowy   → cel: PRZECIWNIK   → KORYGUJ/UZUPEŁNIJ
  B — nowa linia (bez nowego dokumentu)  → cel: PRZECIWNIK   → KORYGUJ/UZUPEŁNIJ
  C — niekorzystne rozstrzygnięcie sądu  → cel: SĄD          → DODATKOWY (pionowy — zaskarżenie)
  D — wątek równoległy / zawisłość       → cel: PRZECIWNIK+  → DODATKOWY (poziomy/pionowy)
  E — stagnacja / bezczynność            → cel: SĄD/ORGAN    → DODATKOWY → skarga
  … — cokolwiek innego                   → per sytuacja      → per sytuacja
```

> **Klasa NIE zawęża etapów.** Re-run jest ZAWSZE pełny. Klasa zmienia, **na kogo celujemy** i **jakiego
> trybu się spodziewamy** — nie **które** etapy uruchamiamy. Pełny wykład:
> [`../stages/delta/learning/zapalnik-otwarty.md`](../stages/delta/learning/zapalnik-otwarty.md).

**Stagnacja — zapalnik, którego nikt nie zgłasza.** Orchestrator testuje ją **proaktywnie** przy każdym
wejściu w deltę (log → ostatnia czynność → próg). „Cisza" = klasa E.

---

## 3. Pięć trybów wyniku (pełna gama reakcji na zmianę)

```
UTRZYMAJ   — zmiana niczego nie ruszyła; JAWNY wpis do log (NIE pomijamy weryfikacji)
KORYGUJ    — stare BŁĘDNE w świetle nowego; nadpisanie + ARCHIWUM poprzedniej (audyt)
UZUPEŁNIJ  — stare NIEPEŁNE; append, ten sam wątek
DODATKOWY  — NOWY równoległy wątek (zaskarżenie/sprawa powiązana); oryginał żyje dalej (UTRZYMAJ)
WYCOFANIE  — R5, 5. tryb: dalsze prowadzenie racjonalnie nieuzasadnione → ESKALACJA klienta (STOP)
```

Drzewo decyzyjne (na poziomie sekcji):
```
Czy nowy fakt zmienia treść TEJ sekcji?
  ├─ NIE  → UTRZYMAJ (log: "zweryfikowano — brak delty")
  └─ TAK  → Zastępuje czy dokłada?
            ├─ ZASTĘPUJE (stare błędne)  → KORYGUJ (nadpis + ARCHIWUM)
            ├─ DOKŁADA (stare niepełne)  → UZUPEŁNIJ (append)
            └─ OTWIERA NOWY FRONT        → DODATKOWY (oryginał UTRZYMAJ + nowa sekcja)
                 └─ front = "zakończ sprawę" + 4 warunki kumulatywne → WYCOFANIE (STOP, eskalacja)
```
Pełny wykład trybów + vault behavior: [`../stages/delta/learning/wyniki-delta.md`](../stages/delta/learning/wyniki-delta.md).

---

## 4. Re-run per etap — co weryfikuje delegatura DELTA

### CASE (delta)
```
WERYFIKUJE: czy zapalnik zmienia strony/reżim/forum/terminy/koszty
TYPOWE:     przeliczenie terminu wskutek nowego doręczenia → KORYGUJ; nowy termin → UZUPEŁNIJ
            [„KASKADA doręczeń" = efekt domina: nowe pismo sądu → nowy termin procesowy
             (np. apelacja 14 dni od doręczenia z uzasadnieniem) → obowiązkowe przeliczenie
             w danaco-terminy; może pociągać korektę WPS/kosztów w danaco-koszty]
STAGNACJA:  oblicz czas bezczynności (daty z log) → ustal tryb skargi
BRAMKI:     0 · 1 · 7
            [bramka 7 = bramka cross-etapowa orchestratora: spójność wewnętrzna re-runu —
             weryfikuje, czy tryby orzeczone przez etapy nie są wzajemnie sprzeczne;
             definicja: danaco-contract-orchestrator.md sekcje 1.8–1.9]
```

### AKTA (delta) — z TWARDYM WARUNKIEM POWROTU (R6)
```
KROK 0:     czy fakt z zapalnika jest już w streszczeniach (danaco-index)?
WERYFIKUJE: czy nowy materiał zmienia rekonstrukcję/mapę dowodową/harmonogram
TWARDY WARUNEK: if/then na poziomie ORCHESTRATORA — czy wracać do PEŁNYCH akt (OCR/dekonstrukcja)
BRAMKI:     1 · 2 · 7
```

### RATIO (delta)
```
WERYFIKUJE: czy zmiana faktów/orzecznictwa rusza subsumpcję / podstawy / linie orzecznicze
SENTINEL:   R1 — czy stan prawny się zmienił (nowelizacja) od ostatniego biegu
BRAMKI:     3 (BLOKUJĄCA — każdy NOWY cytat 1:1) · 7 · 8
```

### STRATEGIA (delta)
```
WERYFIKUJE: czy linia wiodąca trzyma; przelicz S i EV (R4 ryzyko ogona); BATNA/ugoda
KLASA C:    DODATKOWY — wątek zaskarżenia (oryginał vs. przeciwnik UTRZYMAJ)
BRAMKI:     7 · 9
```

### SAD (delta) ⇄ strategia
```
ROBI:       re-konfrontacja zmienionej/nowej linii (PETL ×3); UPADA bez zapasowej → sygnał (a) WYCOFANIA
BRAMKI:     7 · 9
```

### REDAKCJA (delta)
```
PRODUKUJE:  pismo właściwe dla zapalnika (replika / apelacja / skarga / wniosek)
            + adnotacja KANAŁ 1: "wywołanie: delta / zapalnik: [opis] / klasa: [A–E]"
FINAŁ:      pełny re-audyt 0–9 przed eksportem
BRAMKI:     1 · 2 · 4 · 5 · 6 · 8 + finał
```

---

## 5. Twardy warunek powrotu do akt (R6) — serce delty

```
DOMNIEMANIE: FALSE (zaufaj vault + streszczeniom — oszczędność proporcjonalna)
        │
   sygnał luki faktycznej?
        ├─ brak               → FALSE     (start od vault + streszczenia)
        ├─ słaby/niepewny     → UNCERTAIN → shallow-scan rozstrzyga (→FALSE / →TRUE)
        └─ jednoznaczna luka  → TRUE      → gradacja G1/G2/G3 (obligatoryjnie)

FILTR RELACYJNY: czy nowy fakt koreluje ze streszczeniem akt (danaco-index)?
  PUŁAPKA: streszczenie TBD/brak → ZAWSZE pełny test (nie ufaj zatrutemu proxy)

GRADACJA GŁĘBOKOŚCI:
  G1  postanowienie 1-str.          → szybka weryfikacja
  G2  wyrok z uzasadnieniem         → lektura dokumentów (rozumowanie sądu nie jest w projekcji)
  G3  NIEKORZYSTNY wyrok (klasa C)  → ZAWSZE pełna rekonstrukcja → zaskarżenie
```

> **Dlaczego TWARDY, nie uznaniowy.** Gdyby zależał od „wyczucia" agenta, agent pod presją pominąłby go
> w pośpiechu — a pominięcie powrotu tam, gdzie był konieczny, grozi utratą faktu i **prekluzją**
> (art. 205³ KPC, art. 381 KPC: nowe fakty/dowody w apelacji mogą być pominięte). Dlatego kodujemy go
> jako sztywny `if/then` na poziomie **orchestratora** — kompetencja przeniesiona poza agenta, wynik
> OBOWIĄZUJE agenta. R6 = v2 (trójstan) + filtr relacyjny. Pełny wykład:
> [`../stages/delta/learning/twardy-warunek-akt.md`](../stages/delta/learning/twardy-warunek-akt.md).

---

## 6. WYCOFANIE (R5) — najtrudniejszy tryb

```
Warunki KUMULATYWNE (wszystkie łącznie):
  (a) EV < 0 po R4 (ryzyko ogona)
  (b) 3×UPADA w PETL bez linii zapasowej
  (c) res iudicata zarządzalna (art. 366 KPC)
  (d) prawo wycofania: art. 203 §1/§2 KPC lub art. 391² §1 KPC
→ orchestrator przygotowuje sekcję wycofania, NIE generuje pisma
→ ESKALACJA: orchestrator-checkpoint → Danaco Chat → DECYZJA KLIENTA
```

> WYCOFANIE to **nie decyzja systemu**, lecz rekomendacja cięcia strat przekazana mocodawcy. Sam ujemny
> EV NIE wystarcza — potrzeba wszystkich czterech warunków i eskalacji.

---

## 7. Vault behavior delty (wersjonowanie i audyt)

| Tryb | danaco-vault | Archiwum | Log |
|---|---|---|---|
| UTRZYMAJ | bez zmian | — | „zweryfikowano [etap] — brak delty" |
| KORYGUJ | sekcja nadpisana | TAK (poprzednia wersja) | „koryguj [etap] — sekcja: […]" |
| UZUPEŁNIJ | sekcja append | — | „uzupełnij [etap] — addytywne: […]" |
| DODATKOWY | nowa sekcja `[etap]_dodatkowy`; oryginał nietknięty | — | „dodatkowy [etap] — nowa sekcja: […]" |
| WYCOFANIE | oryginał UTRZYMAJ + sekcja `wycofanie` | — | „wycofanie [etap] — eskalacja checkpoint" |

Pisze **wyłącznie orchestrator**. Agent orzeka tryb w `danaco-agent-vault-delta`; integrację i
wersjonowanie (`vault.delta_[N]`) robi orchestrator. Poprzednie wersje **archiwizowane, nie kasowane**
(audyt: kiedy i dlaczego sprawa wyglądała inaczej).

---

## 8. Eksport delty — kanały i adnotacje

```
KANAŁ 1 (PDF operatora) — adnotacja delty OBOWIĄZKOWA:
    "wywołanie: delta / zapalnik: [opis] / klasa: [A–E] / wykonał: danaco-agent-[etap] | orchestrator"
    (treść CZYSTA — zasada czystości brandowej; zero adnotacji technicznych)

KANAŁ 2 (vault/index/log):
    vault.delta_[N] (wyniki per etap) · log(delta, zapalnik, klasa, wyniki_delta, timestamp, hash)
```

> Adnotacja wywołania/zapalnika/klasy jest **dozwoloną treścią** PDF (informuje o kontekście produktu),
> w odróżnieniu od adnotacji technicznych (zakazanych). Patrz: [`zasada-czystosci-brandowej.md`](zasada-czystosci-brandowej.md).

---

## 9. Pełny przykład biegu delty (skrót)

```
Zapalnik: "Sąd oddalił nasz pozew." → rozpoznanie: klasa C (cel = SĄD, tryb DODATKOWY pionowy)
  case → termin apelacji 14 dni od doręczenia z uzasadnieniem (KORYGUJ termin) → bramka 1
  akta → TWARDY WARUNEK: niekorzystny wyrok = G3 ZAWSZE → pełna rekonstrukcja uzasadnienia
  ratio→ błędy subsumpcji sądu → podstawy zarzutów (cytaty 1:1, bramka 3) → UZUPEŁNIJ
  strat→ linia apelacyjna (DODATKOWY); oryginał vs. przeciwnik UTRZYMAJ; przelicz S/EV
  sad  → PETL na linii apelacyjnej → BRONI SIĘ → PRZEPUŚĆ
  redak→ APELACJA (zarzuty 368 §1 KPC, bramka 5), finał 0–9 = DOPUSZCZONE
  EKSPORT: KANAŁ 1 (PDF "delta/klasa C") ║ KANAŁ 2 (vault.delta_1, log)
```

---

## 10. Listy kontrolne i pułapki

**Lista kontrolna:**
- [ ] zapalnik rozpoznany przez „czy wymaga czynności procesowej?" (nie przez dopasowanie do klasy)
- [ ] test stagnacji wykonany **proaktywnie** (nawet bez zgłoszonego zdarzenia)
- [ ] re-run PEŁNY (wszystkie etapy), nie „tylko jeden etap"
- [ ] twardy warunek powrotu do akt (R6) rozstrzygnięty przez orchestratora (if/then)
- [ ] każdy etap orzekł tryb; UTRZYMAJ ma JAWNY wpis do log
- [ ] adnotacja delty na PDF (wywołanie/zapalnik/klasa); treść czysta

**Pułapki:**
- **„Nie pasuje do A–E → to nie zapalnik."** Istnieje klasa OTWARTA; pytaj o czynność procesową.
- **„Klasa C = nowy dokument = klasa A."** Forma myli; klasa C zmienia CEL (sąd) i tryb (DODATKOWY).
- **„UTRZYMAJ → pomijam zapis."** UTRZYMAJ wymaga JAWNEGO wpisu; brak śladu = brak audytu.
- **„Nowy dowód osłabia linię → UZUPEŁNIJ."** Osłabienie = KORYGUJ (zmiana), nie UZUPEŁNIJ (dołożenie).
- **„EV spadło → WYCOFANIE."** Potrzeba WSZYSTKICH 4 warunków kumulatywnych + eskalacji.
- **„Streszczenie pokrywa temat → na pewno FALSE."** Zatrucie: TBD/brak → pełny test mimo pozoru.
- **„Delta dotknie tylko jednego etapu."** Re-run jest pełny; klasa to fokus, nie filtr etapów.

---

## Powiązania

- Sekwencja bazowa: [`sekwencja-bazowa.md`](sekwencja-bazowa.md)
- Dwie ścieżki: [`dwie-sciezki-wywolania.md`](dwie-sciezki-wywolania.md)
- Delta (stage): [`../stages/delta/learning/delta-overview.md`](../stages/delta/learning/delta-overview.md) · [`../stages/delta/learning/zapalnik-otwarty.md`](../stages/delta/learning/zapalnik-otwarty.md) · [`../stages/delta/learning/wyniki-delta.md`](../stages/delta/learning/wyniki-delta.md) · [`../stages/delta/learning/twardy-warunek-akt.md`](../stages/delta/learning/twardy-warunek-akt.md) · [`../stages/delta/learning/stagnacja-procesowa.md`](../stages/delta/learning/stagnacja-procesowa.md)
- Terminy w delcie: [`semantyka-terminow.md`](semantyka-terminow.md)
- Kontrakt: [`../contracts/danaco-contract-orchestrator.md`](../contracts/danaco-contract-orchestrator.md) (SEKCJE 1.8–1.9, 4.5–4.7)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
