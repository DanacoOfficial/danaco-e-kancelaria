<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# DanacoAudit — kontrole jakości Gate 0–6 + system blokad

**Szósty (ostatni krytyczny) moduł** w łańcuchu — wywoływany po DanacoDraft. Realizuje **siedem kontroli jakości (Gate 0–6)**, 12 mechanizmów blokad, walidatory LEX_TRACE, dopasowanie twierdzeń, taksonomie błędów i twierdzeń, kontrolę trybu źródła oraz 15-punktową listę kontrolną.

**v8.3.14 (S14):** dodany **Gate 6 — DanacoStyl** (linguistic linter) z trzema poziomami rygoru.

## Cel modułu

**Ostateczna kontrola** czy pismo procesowe może wyjść. Siedem kontroli + 15-punktowa lista kontrolna. System blokad o trzech poziomach priorytetu: KRYTYCZNA (stop), WYSOKA (`--force` możliwy), ŚREDNIA (ostrzeżenie).

## Siedem kontroli (Gate 0–6)

### Gate 0 — REŻIM SPRAWY

Sprawdzenie czy profil pisma jest **dopuszczalny w wybranym reżimie**:

| Reżim | Dopuszczalne profile |
|---|---|
| cywilny | pozew, apelacja, zazalenie, skarga_kasacyjna, odpowiedz_na_pozew, sprzeciw, wniosek, oswiadczenie |
| karny | apelacja, zazalenie, skarga_kasacyjna, subsydiarny_akt_oskarzenia, sprzeciw, wniosek, oswiadczenie |
| administracyjny | odwolanie, skarga_wsa, skarga_kasacyjna, wniosek, oswiadczenie |
| podatkowy | odwolanie, skarga_wsa, skarga_kasacyjna, wniosek |
| pracowniczy | pozew, apelacja, zazalenie, odpowiedz_na_pozew, sprzeciw, wniosek, **odwolanie (art. 264 KP)**, oswiadczenie, skarga_kasacyjna |
| ubezpieczeniowy | odwolanie, apelacja, zazalenie, wniosek, skarga_kasacyjna, oswiadczenie |

**Niedopasowanie = blokada KRYTYCZNA.** Nie składasz pozwu w sprawie karnej.

### Gate 1 — DOPUSZCZALNOŚĆ I WŁAŚCIWOŚĆ

- Termin nie upłynął (terminy ustawowe per profil)
- Legitymacja czynna potwierdzona
- Dopuszczalność środka (np. apelacja od konkretnego rozstrzygnięcia)
- Sąd właściwy (oznaczenie sądu w komparycji)
- **Opłata UKSC/PPSA** — kalkulator `DanacoKoszty` sprawdza spójność
  deklarowanej opłaty z wartością przedmiotu sporu
  (`naglowek_sprawy.wartosc_przedmiotu_sporu`). Walidacja informacyjna —
  nie blokuje, ale ostrzega:
  - `OPLATA_NIEPODANA` — brak pól `oplata_uiszczona` ani
    `wniosek_o_zwolnienie_z_kosztow`
  - `OPLATA_NIEZGODNA` — różnica >5 zł między deklarowaną a kalkulatorową
  - Profile zwolnione: `oswiadczenie`, `subsydiarny_akt_oskarzenia`, sprawy karne

Walidacja terminów wykonywana automatycznie przez `terminy.py` dla 21 konfiguracji `profil + reżim` z polskim KPC, KPK, KPA, PPSA, OP. Kalkulacja kalendarzowa z polskimi świętami (algorytm Gaussa) i przesuwaniem z weekendu (art. 165 § 1 KPC). Dla nieujętych konfiguracji walidacja jest deklaratywna — operator potwierdza dotrzymanie terminu samodzielnie.

### Gate 2 — DOWODY I MATERIALNOŚĆ (kontrola źródłowa)

**Najważniejsza kontrola.** Krzyżowo weryfikuje że:
- Każda subsumpcja z DanacoRatio ma niepusty `zrodla_dokumenty`
- Każdy identyfikator `D-XX` w subsumpcjach jest w COVERAGE z DanacoCompas
- Vault zawiera kompletny kontekst (subsumpcje + dokumenty)

**Brak źródła = blokada KRYTYCZNA.** Pismo procesowe bez pokrycia dowodowego to fanfik.

### Gate 3 — PRAWO I AUTORYTET

- Każda powołana norma ma formę przepisu (`art.` lub `§`)
- Orzecznictwo (gdy używane) ma sygnaturę
- Walidatory anti-halucynacja (L1, L3, L4) — sprawdzenie istnienia sygnatur w bazie LEX; sygnatura spoza bazy daje wyłącznie ostrzeżenie (`NOT_FOUND`, `SYGNATURA_POZA_BAZA`), dla wszystkich sądów, i nie blokuje pisma
- **LEX_TRACE — walidacja obserwowalności cytowań** (ostrzeżenie). Każda
  sygnatura/przepis cytowane w piśmie powinny mieć odpowiadające wywołanie
  nawigatora bazy LEX w `vault/<sygnatura>/_lex_trace.json` (persystowane
  przez DanacoRatio podczas `auto_wzmocnij_z_lex`). Brak trace dla cytowanej
  pozycji → ostrzeżenie informacyjne (nigdy blokada — operator może wstawić
  cytat z własnej dokumentacji bez nawigatora).
- Brak nieuprawnionych analogii

Niezgodność = blokada **WYSOKA** (operator może `--force` w wyjątkowych sytuacjach).

### Gate 4 — FORMALIA I NARRACYJNOŚĆ PISMA

Pełna struktura: komparycja kompletna, petitum z ≥1 wnioskiem, uzasadnienie ≥3 sekcje × ≥100 znaków każda. Brak hedgingu (powtórzenie sprawdzenia z DanacoDraft, na wypadek edycji ręcznej między modułami).

Niezgodność = blokada **WYSOKA**.

### Gate 5 — ZARZUTY APELACYJNE (R8)

Aktywuje się dla profili zaskarżeniowych (apelacja, zazalenie, skarga_kasacyjna, skarga_wsa, sprzeciw, kasacja). Sprawdza 7 wymiarów struktury zarzutów: fragment_wyroku, przepis, wpływ_na_wynik, petitum spójne z zarzutami, granice zaskarżenia, brak duplikatów (Levenshtein), hierarchia mat→proc.

**Różnicowanie blokad:**

| Problem | Blokada | --force? |
|---|---|---|
| Brak `fragment_wyroku` (wymóg ustawowy: art. 368 KPC, art. 427 KPK, art. 176 PPSA) | KRYTYCZNA | nie |
| Brak `przepis` w formacie `art. N § M Akt` | KRYTYCZNA | nie |
| Brak `wplyw_na_wynik` (≥100 zn. dla zarzutów procesowych) | KRYTYCZNA | nie |
| Duplikaty zarzutów (Levenshtein ≥80%) | KRYTYCZNA | nie |
| Hierarchia mat→proc (estetyka) | WYSOKA | tak |
| Granice zaskarżenia (estetyka) | WYSOKA | tak |

### Gate 6 — DANACOSTYL (NOWA, v8.3.14, S14)

**Linguistic linter wpięty w pipeline po naprawie luki K1 z audytu v0.6.0.** Przed v8.3.14 DanacoStyl był martwym kodem mimo deklaracji w SKILL.md.

Sprawdza cztery wymiary jakości stylistycznej:
1. **Zwroty zakazane** (39 fraz katalogu `danaco_styl/zwroty_i_wzorce.json`):
   - severity BLOK (np. "wydaje się", "być może", "prawdopodobnie")
   - severity OSTRZ (introduktorzy słabi, puste konkluzje)
2. **Lista 8-punktowa** DanacoStyl: teza bezwzględna, konkluzje akapitów, zdanie aplikacyjne, brak fraz zakazanych, argument N-1..N-7, pinpointy D-XX/karty, most argumentacyjny w akapitach kluczowych, teza w petitum
3. **Skala siły zarzutu 1-5** per zarzut z `zarzuty_apelacji`:
   - +1 za pełną normę, +1 za orzeczenie, +1 za pinpoint D-XX, +1 za czasownik performatywny, +1 za pełny most argumentacyjny
4. **Most argumentacyjny TEZA→NORMA→AUTORYTET→SKUTEK** w akapitach ≥200 znaków

#### Trzy poziomy rygoru

| Rygor | Próg `pass_8` | Próg śred. siły zarzutu | Blokowanie |
|---|---|---|---|
| **`liberalny`** (domyślny) | 0 (informacyjny) | 0 (informacyjny) | Tylko ≥5 fraz BLOK → blokada KRYTYCZNA |
| **`rygor`** | < 4 → blokada WYSOKA | < 2.0 (zaskarżenie) → blokada WYSOKA | Plus ≥1 fraza BLOK → blokada WYSOKA |
| **`sciezka_sn`** | < 6 → blokada WYSOKA | < 3.0 (zaskarżenie) → blokada WYSOKA | Wzorzec pisma do SN, najwyższy standard |

#### Wywołanie

```bash
# Rygor liberalny — domyślny, raport informacyjny
python3 audit.py --root <vault> --sygnatura "..." --rygor-styl liberalny

# Rygor zwykły — pismo do złożenia w I instancji
python3 audit.py --root <vault> --sygnatura "..." --rygor-styl rygor

# Ścieżka SN — skarga kasacyjna, kasacja, skarga konstytucyjna
python3 audit.py --root <vault> --sygnatura "..." --rygor-styl sciezka_sn
```

API:

```python
from danaco_audit.audit import uruchom_audit
wynik = uruchom_audit(root, sygnatura, rygor_styl='rygor')
gate6_raport = wynik['audit_wynik']['gate6']  # raport_8pkt, sila_zarzutow, ...
```

## 15-punktowa lista kontrolna

Powtórzenie wszystkich kluczowych warunków na jednej liście:

1. Sygnatura sprawy ustalona
2. Reżim prawny określony
3. Profil pisma zgodny z reżimem (Gate 0)
4. Termin pisma nie upłynął (Gate 1)
5. Legitymacja czynna potwierdzona
6. Dokumenty z DanacoCompas wczytane (≥1 RDZEŃ)
7. Subsumpcje wszystkich zarzutów wykonane (Gate 2)
8. Każda subsumpcja ma identyfikator dokumentu (Gate 2)
9. Rejestr argumentów ≥3 wpisy
10. Macierz ryzyka ≥3 kategorie
11. PVP A/B/C kompletne, wybrana strategia
12. Komparycja kompletna
13. Petitum konkretne (≥1 wniosek)
14. Uzasadnienie ≥3 sekcje, każda ≥100 znaków (Gate 4)
15. Brak hedgingu w narracji (Gate 4)

## System blokad — trzy priorytety

**KRYTYCZNA** — Pismo NIE wyjdzie. `--force` NIE pomaga. Operator musi naprawić.
- Profil niedopasowany do reżimu (Gate 0)
- Brak komparycji oznaczenia sądu (Gate 1)
- Brak subsumpcji lub źródeł (Gate 2)

**WYSOKA** — Silne ostrzeżenie. `--force` możliwy w wyjątkowych sytuacjach.
- Norma bez `art.`/`§` (Gate 3)
- Orzeczenie bez sygnatury (Gate 3)
- Niekompletne formalia (Gate 4)
- Hedging w narracji (Gate 4)

**ŚREDNIA** — Ostrzeżenie, automatyczna kontynuacja. Logowane w `audit_wynik`.

## Po Audicie zapisane w vault

```python
audit_wynik:           { gate0..gate4, lista_kontrolna, blokady_aktywne, ostateczna_zgodnosc }
lista_kontrolna:       { wyniki: {15 pkt}, pass, fail }
_meta_blokady_aktywne: { lista blokad }
_meta_etap:            "AUDIT_OK → GOTOWE"   # gdy zgodność
                       "BLOKADA — wymaga naprawy"  # gdy blokady
checkpoint:            "po-audit"
```

## Łańcuch wywołań

```
workflow.py → DanacoAudit
  └─ audit.py uruchamia uruchom_audit(root, sygnatura, force)
       ├─ idx.load('naglowek_sprawy') + idx.load('draft_pisma')   # sprawdzenie kontekstu
       ├─ gate0_rezim()                          # KRYTYCZNA gdy fail
       ├─ gate1_dopuszczalnosc()                 # KRYTYCZNA
       ├─ gate2_dowody()                         # KRYTYCZNA — kontrola źródłowa
       ├─ gate3_prawo()                          # WYSOKA
       ├─ gate4_formalia_narracyjnosc()          # WYSOKA
       ├─ wykonaj_liste_kontrolna()              # 15 punktów
       ├─ DanacoIndex.save('audit_wynik', ...)
       ├─ DanacoIndex.checkpoint('po-audit')
       └─ AuditError gdy KRYTYCZNE blokady (chyba że --force, który NIE pomaga przy KRYTYCZNYCH)
```

## Uruchomienie

```bash
python3 danaco_audit/audit.py \
  --root /mnt/user-data/dane \
  --sygnatura "II K 1329/24"
```

Z `--force` (tylko dla blokad WYSOKICH):

```bash
python3 danaco_audit/audit.py \
  --root /mnt/user-data/dane \
  --sygnatura "II K 1329/24" \
  --force
```

## Kody wyjścia

- `0` — wszystko OK, pismo gotowe
- `1` — blokady WYSOKIE (z `--force` może przejść)
- `2` — blokady KRYTYCZNE (`AuditError`, `--force` NIE pomaga)

## Materiał historyczny

- `skrypty/kontrola_jakosci.py` (335 linii), `walidator_blokad.py` (395 linii), `walidator_pisma.py` (435 linii)

## Następny krok

Po Audicie z zielonym światłem (`ostateczna_zgodnosc: True`) — **pismo gotowe**. Sygnał z workflow.py: `etap = AUDIT_OK → GOTOWE`. Sesja może zostać zamknięta. Plik DOCX (jeśli wygenerowano w DanacoDraft) jest w `<vault>/<sygnatura>/pisma/`.
