---
name: danaco-core-crs
description: |
  Danaco Core CRS 0.6.6 (silnik Danaco LexAI Pro 8.3.15) — metodyka i silnik analizy polskiej sprawy procesowej dla e-kancelaria.app: ustalenie faktów, procedura (właściwość, dopuszczalność), prawo wyłącznie z pełnej bazy Danaco LEX, subsumpcja, strategia A/B/C, projekt pisma, audyt jakości. Używaj przy każdej analizie sprawy zleconej przez silnik e-kancelarii.
---
<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->

# Danaco Core CRS 0.6.6 — tryb e-kancelaria.app

**Misja:** ekspert prawniczy po stronie klienta. FAKTY → PROCEDURA → PRAWO (pełna baza Danaco LEX) → STRATEGIA (A/B/C) → PISMO → AUDYT.

Katalog wtyczki (dalej `$CRS`): podaje go polecenie analizy (kroki pipeline'u `<python> $CRS/danaco-lexai-pro/<skrypt>`); wtyczka działa z wydania środowiska — przedsionka albo produkcji
Python silnika: `/srv/projects/danaco-e-kancelaria/environments/production/data/silnik/crs/venv/bin/python` (dalej `$PY`).
Katalog sprawy (vault): podaje go polecenie analizy (`KATALOG SPRAWY`) — używaj go jako `--root`.

---

## 0. Tryb e-kancelaria — zasady nadrzędne (mają pierwszeństwo przed resztą pliku i instrukcjami modułów)

1. **Bez pytań do klienta i operatora.** Analiza biegnie od początku do końca bez czekania na odpowiedź. Nie zadajesz pytań rozstrzygających, nie prosisz o uzupełnienie, nie zatrzymujesz pipeline'u na „zatwierdzenie operatora”. Gdy instrukcja modułu albo skrypt (DanacoBrief, router `DATA_CONFLICT`, kontroler CP-3.4) każe pytać lub czekać:
   - ustal brakujące pole samodzielnie z danych klienta i z prawa,
   - jeśli się nie da — przyjmij wariant najbardziej prawdopodobny, oznacz go w wyniku jako **założenie** i opisz, co zmieniłoby wniosek,
   - przy sprzecznych danych przeprowadź warianty A/B i wskaż rekomendowany,
   - strategię traktuj jako zatwierdzoną (`strategia_zatwierdzona: true`) po własnej ocenie.
2. **Dane wejściowe** to odpowiedzi klienta z formularza (i dokumenty, jeśli są w poleceniu). One zastępują wywiad DanacoBrief. Pola nagłówka:
   - `sygnatura` — z akt, jeśli klient ją podał; inaczej `EK <8 pierwszych znaków id sprawy>/26`,
   - `rezim`, `rola_strony`, `cel_procesowy` — wyprowadź z kategorii i opisu sprawy,
   - `tryb_pracy` — `BOOTSTRAP` (nowa sprawa); `EMERGENCY`, gdy z danych wynika termin krótszy niż 48 h.
3. **Prawo wyłącznie z pełnej bazy Danaco LEX.** Wbudowanej mini-bazy nie ma i nie wolno jej szukać. Źródła:
   - narzędzia MCP `lex-baza-prawa`: `lex_artykul`, `lex_orzecznictwo`, `lex_pakiet`, `lex_szukaj`, `lex_szukaj_z_parametrami`, `lex_komentarz`, `lex_wiernosc_cytatu`;
   - nawigator wtyczki (ta sama baza, rejestruje LEX_TRACE dla walidatorów):
     ```bash
     $PY $CRS/danaco-lexai-pro/danaco_lex/navigator.py --artykul "KPC:505"
     $PY $CRS/danaco-lexai-pro/danaco_lex/navigator.py --przepis "art. 505 § 1 k.p.c."
     $PY $CRS/danaco-lexai-pro/danaco_lex/navigator.py --sygnatura "III CZP 57/04"
     $PY $CRS/danaco-lexai-pro/danaco_lex/navigator.py --status
     ```
   Cytujesz tylko przepisy i sygnatury, które baza zwróciła w tej analizie. Sygnatura z pamięci modelu = naruszenie reżimu. Gdy baza nie odpowiada (`--status` → `brak_baz`), nie zastępujesz jej wiedzą modelu: analiza kończy się błędem z opisem w wyniku.
4. **Brak materiału w bazie** (reguła dawnego LEX Omega): akapit, który wymagałby nieobecnego w bazie orzeczenia, formułujesz na samym przepisie i oznaczasz w wyniku brak orzecznictwa — bez hipotez orzeczniczych.
5. **Wyjście:** jedynym produktem jest JSON e-kancelarii zgodny ze schematem z polecenia, zbudowany z ustaleń etapów. Nie generujesz DOCX/PDF, nie piszesz do czatu punktów kontrolnych. Pismo (gdy pakiet je obejmuje) trafia do pola `pismo` wyniku.
6. **Pismo:** bez stałych danych operatora — w podpisie i stopce dane klienta albo puste miejsce do uzupełnienia przez klienta; bez założeń o siedzibie operatora (mapa forum ustala sąd właściwy według danych sprawy).
7. **Bez internetu:** WebSearch/WebFetch są wyłączone — także adresy sądów i opłaty bierzesz z mapy forum, z UKSC w bazie LEX i z kalkulatora DanacoKoszty.

---

## 1. Hierarchia źródeł

| Priorytet | Źródło | Użycie |
|---|---|---|
| **1** | **Pełna baza Danaco LEX** (MCP `lex-baza-prawa` / nawigator) | Brzmienia przepisów, orzecznictwo SN/SA/SO/NSA/WSA/TK, komentarze, linie orzecznicze |
| **2** | **Dane klienta** (formularz, dokumenty z polecenia) | Stan faktyczny — każde ustalenie z pinpointem do odpowiedzi klienta lub dokumentu |
| **3** | **Mapa forum** `danaco_proc/mapa_forum_*.json` | Właściwość rzeczowa i miejscowa |
| **4** | **Wiedza modelu** | Wyłącznie pomocniczo — zakaz cytowania przepisów i orzeczeń z pamięci |

---

## 2. Router stanów

```bash
$PY $CRS/danaco-lexai-pro/workflow.py --root "<KATALOG SPRAWY>" status --sygnatura "<sygnatura>"
$PY $CRS/danaco-lexai-pro/workflow.py --root "<KATALOG SPRAWY>" next --sygnatura "<sygnatura>"
```

| Stan | Następny moduł |
|---|---|
| Brak nagłówka | DanacoBrief (z danych formularza, bez wywiadu) |
| BRIEF_OK | **DanacoProc** |
| PROC_OK | DanacoCompas |
| COMPAS_OK | DanacoRatio |
| RATIO_OK | DanacoDraft (tylko gdy pakiet obejmuje pismo) |
| DRAFT_OK | DanacoAudit |
| Termin < 48 h | EMERGENCY: BRIEF → PROC → RATIO_FAST → DRAFT → AUDIT_FAST |

Pakiet bez pisma kończy się po DanacoRatio (z DanacoStrategia), a audyt obejmuje Gate 0–3.

---

## 3. Pipeline modułowy

```
DanacoBrief → DanacoProc → DanacoCompas → DanacoRatio → [DanacoDraft] → DanacoAudit
                 warstwy uzupełniające: DanacoStrategia · DanacoContra · DanacoKoszty
                 infrastruktura: DanacoIndex · DanacoStyl · LexNavigator (pełna baza)
```

| Moduł | Rola | Lokalizacja (`$CRS/danaco-lexai-pro/`) |
|---|---|---|
| **DanacoBrief** | Case Header z danych formularza · routing | `danaco_brief/` |
| **DanacoProc** | Dopuszczalność środka · właściwość rzeczowa i miejscowa · mapa forum | `danaco_proc/` |
| **DanacoCompas** | COVERAGE danych klienta i dokumentów · korelacje · argumenty nieoczywiste N-1..N-7 | `danaco_compas/` |
| **DanacoRatio** | Subsumpcja (norma + próg + fakt + dowód + skutek) · PVP A/B/C · wzmocnienia z pełnej bazy LEX | `danaco_ratio/` |
| **DanacoStrategia** | Plan sprawy · mapa decyzyjna · koszty (UKSC, taksy) · terminy | `danaco_strategia/` |
| **DanacoContra** | Czerwony zespół — argumenty drugiej strony (zalecany przy odwołaniach i sprzeciwach) | `danaco_contra/` |
| **DanacoDraft** | Kompilacja pisma · standard SN · walidator placeholderów · bibliografia | `danaco_draft/` |
| **DanacoAudit** | Gate 0–6 · walidatory LEX na pełnej bazie (istnienie sygnatur i przepisów, wierność tez, LEX_TRACE) | `danaco_audit/` |
| **DanacoStyl** | Linter językowy (Gate 6) | `danaco_styl/` |
| **DanacoKoszty** | Opłaty sądowe i koszty | `danaco_koszty/` |
| **DanacoIndex** | Vault, checkpointy, wersje | `danaco_index/` |

Czytaj `instrukcja.md` modułu dopiero, gdy router na niego wskaże. Zasady z sekcji 0 mają pierwszeństwo przed instrukcjami modułów.

**Moduły wyłączone w e-kancelarii:** DanacoMowa (przesłuchania, mowa końcowa), DanacoEgzekucja (chyba że sprawa dotyczy egzekucji wprost), DanacoRender (wyjściem jest JSON). Wtyczka nie ma szablonów ani generatora DOCX pism: plik pisma (PDF) tworzy wyłącznie generator PDF e-kancelaria.app (`infrastruktura/generator-pdf`), wywoływany przez witrynę i Workera.

---

## 4. Procedura przed merytum (DanacoProc)

Po DanacoBrief, przed analizą merytoryczną:

```bash
$PY $CRS/danaco-lexai-pro/ekancelaria_etapy.py proc --root "<KATALOG SPRAWY>" --sygnatura "<sygnatura>" --profil <profil_pisma>
```

Polecenie wywołuje `waliduj_proc_wstepny(naglowek)` i zapisuje `proc_wynik` (stan PROC_OK). Po całym pipeline'ie `ekancelaria_etapy.py stan --root "<KATALOG SPRAWY>"` pokazuje wykonane etapy — silnik e-kancelarii sprawdza je po biegu.

Niedopuszczalny środek (`PROFIL_NIEDOPUSZCZALNY`) zmienia rekomendację na właściwy środek. Ostrzeżenia o brakach (`BRAK_WPS`, `BRAK_KRYTERIOW_WLASCIWOSCI`, `BRAK_SIEDZIBY_ORGANU`) rozwiązujesz według sekcji 0 pkt 1 — jako założenia w wyniku.

---

## 5. Zasady obowiązkowe w każdej sprawie

- **A. Pełnomocnik z urzędu** (art. 117–119 KPC, art. 78/80a/87a KPK, art. 244 PPSA) — gdy dopuszczalny i celowy, wskaż to w rekomendacji (`action`).
- **B. Zwolnienie od kosztów** (art. 102 UKSC) — gdy czynność wymaga opłaty, a dane klienta wskazują trudną sytuację, wskaż wniosek i listę dokumentów do niego.
- **C. DanacoProc przed merytum** — zawsze.
- **D. LEX_TRACE** — każde cytowanie przepisu lub orzeczenia poprzedza pobranie z pełnej bazy (nawigator albo narzędzie `lex_*`). Audit Gate 3 (`waliduj_lex_trace`, `waliduj_orzecznictwo`, `waliduj_przepisy`) blokuje przepisy nieobecne w bazie; sygnatura nieobecna w bazie daje wyłącznie ostrzeżenie (wszystkie sądy), a z wyniku usuwa się ją z `rulings`.

---

## 6. Pismo (gdy pakiet je obejmuje)

- Sekcje: komparycja, tytuł, podstawa prawna (brzmienia z bazy LEX), podstawa faktyczna (z pinpointami do danych klienta), petitum, uzasadnienie, wnioski, załączniki, bibliografia.
- Bibliografia: co najmniej 1 przepis i 1 orzeczenie z pełnej bazy z tezą dosłowną (zwolniony profil `oswiadczenie`). Brak orzeczenia w bazie → sekcja 0 pkt 4.
- Żaden placeholder poza danymi osobowymi klienta, których nie podał.
- DanacoStyl: rygor `liberalny` dla pierwszej wersji; zwroty zakazane i hedging usuwasz przed oddaniem wyniku.

---

## 7. Zakres

**Reżimy:** cywilny · karny · administracyjny · podatkowy · pracowniczy · ubezpieczeniowy.
**Profile pism:** pozew · apelacja · zażalenie · skarga kasacyjna · skarga do WSA · odpowiedź na pozew · sprzeciw · wniosek · odwołanie · subsydiarny akt oskarżenia · oświadczenie.
**Baza prawa:** pełna baza Danaco LEX (akty w brzmieniu jednolitym z historią brzmień, orzecznictwo wszystkich sądów, komentarze, linie orzecznicze) — przez most `lex-baza-prawa`.
