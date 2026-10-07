---
name: danaco-egzekucja
user-invocable: false
description: >-
  Silnik czynności egzekucyjnych etapu delta w pipeline Danaco Core CRS — warunkowy moduł if/then uruchamiany punktowo, gdy istnieje prawomocny tytuł wykonawczy bez złożonego wniosku. Po weryfikacji tytułu (art. 776 KPC) dobiera sposób egzekucji (art. 758 i n. KPC), redaguje wniosek egzekucyjny do komornika (art. 796–797 KPC), kalkuluje opłaty i — gdy trzeba — skargę na czynności komornika (art. 767 KPC). Bramki 1 (skarga) i 3 (prowenancja, KRYTYCZNA). Woła go reach.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-egzekucja

> Etap: danaco-delta | Grupa: delta-group | Kanon: v1.4 + v3
> Powiązania: [`contract.md`](contract.md) · [`../../../stages/delta/conditional-modules/danaco-mod-delta-egzekucja.md`](../../../stages/delta/conditional-modules/danaco-mod-delta-egzekucja.md) · [`../../../stages/delta/conditional-modules/danaco-mod-delta-klauzula.md`](../../../stages/delta/conditional-modules/danaco-mod-delta-klauzula.md) · [`../danaco-reach/SKILL.md`](../danaco-reach/SKILL.md)

---

## Identyfikator kanonalny

`danaco-egzekucja`

---

## Rola

Komponent realizuje **czynności egzekucyjne** zmierzające do przymusowego zaspokojenia świadczenia stwierdzonego prawomocnym tytułem wykonawczym: dobór sposobu egzekucji, redakcja wniosku do komornika, kalkulacja opłat egzekucyjnych oraz — warunkowo — skarga na czynność komornika.

To jest **maszyna wykonawcza delty** — wyspecjalizowany moduł if/then uruchamiany punktowo, gdy w sprawie pojawia się prawomocny tytuł wykonawczy bez złożonego wniosku egzekucyjnego. Domyka łańcuch „wyrok → klauzula → egzekucja → zaspokojenie" po stronie technicznej egzekucji. Stanowi silnik czynności, z którego korzysta szerszy etap wykonawczy `danaco-reach` (orkiestracja całej fazy).

---

## Etap i moduł

Etap: `danaco-delta` | Moduł: `danaco-mod-delta-egzekucja`
Moduł poprzedzający (obligatoryjna kolejność): `danaco-mod-delta-klauzula` (bez tytułu wykonawczego egzekucja niedopuszczalna).
Relacja do `danaco-reach`: `danaco-egzekucja` = silnik czynności egzekucyjnych (dobór sposobu, wniosek, opłaty, skarga 767); `danaco-reach` = orkiestracja całej fazy wykonawczej (klauzula → egzekucja → kontrola → koszty → harmonogram). Reach woła egzekucję.

> Kategoria: OSOBNA — moduł warunkowy if/then, NIE część re-runu. Może biec OBOK re-runu (nowy wyrok merytoryczny = osobny zapalnik klasy A/C; egzekucja prawomocnego tytułu = osobny moduł).

---

## Warunek aktywacji

**WARUNKOWY (if/then).**

```
IF tytul_wykonawczy.prawomocny = TRUE
   AND wniosek_egzekucyjny.zlozony = FALSE
THEN run danaco-egzekucja (danaco-mod-delta-egzekucja)
```

| Wywołanie | Status |
|---|---|
| **bazowe** (nowa sprawa) | ❌ (bieg bazowy nie prowadzi egzekucji — to faza po rozstrzygnięciu) |
| **delta** | ✅ WARUNKOWY — gdy istnieje prawomocny tytuł wykonawczy bez wniosku |

Bramka kolejności: `IF brak klauzuli wykonalności → najpierw danaco-mod-delta-klauzula` (art. 776 KPC).

---

## Wywołanie

Brama wejścia: orchestrator `danaco-tool-orchestrator-router` → `danaco-tool-sprawa-projekcja` → delegacja. Agent nie uruchamia wprost.

```
orchestrator → danaco-egzekucja
  przekazuje:
    tytul_wykonawczy   : status prawomocności + treść (z vault.redakcja)
    wartosc_swiadczenia
    majatek_dluznika   : jeśli znany (do doboru sposobu)
```

Sekwencja czynności (5 kroków):
```
1. Weryfikacja tytułu wykonawczego (wyrok/nakaz + klauzula — art. 776 KPC).
   IF brak klauzuli → przekieruj do danaco-mod-delta-klauzula.
2. Dobór SPOSOBU egzekucji (art. 758 i n. KPC):
   ruchomości / wynagrodzenie (art. 880 KPC) / rachunek bankowy (art. 889 KPC) /
   nieruchomość (art. 921 KPC) / inne prawa majątkowe.
3. WNIOSEK egzekucyjny do komornika (art. 796–797 KPC) — sposób + wskazanie majątku.
4. Kalkulacja OPŁAT (ustawa o kosztach komorniczych — opłaty stosunkowe).
5. (Warunkowo) SKARGA na czynność komornika — art. 767 KPC (termin tygodniowy).
```

---

## Wejście / Wyjście

### Wejście
| Pole | Typ | Źródło |
|---|---|---|
| `tytul_wykonawczy` | {prawomocny:bool, tresc} | `vault.redakcja` / `danaco-tool-sprawa-projekcja` |
| `wartosc_swiadczenia` | kwota | vault.case / dokument |
| `majatek_dluznika` | opis (opcjonalny) | wywiad / akta |

### Wyjście
`danaco-agent-vault-delta`: sekcja `delta-mod-egzekucja`
```json
{
  "sposob_egzekucji": ["rachunek bankowy (art. 889 KPC)", "wynagrodzenie (art. 880 KPC)"],
  "wniosek_egzekucyjny": {"komornik": "...", "tresc": "..."},
  "oplaty": {"kwota": "...", "podstawa": "u.k.k. art. ..."},
  "skarga_767": {"przedmiot": "...", "termin": "7 dni"}
}
```
KANAŁ 1 (PDF): wniosek egzekucyjny do komornika (+ ewentualnie skarga 767). KANAŁ 2: `danaco-index` + `danaco-log`.

### Zależności
- `danaco-tool-egzekucja-oplata-komornicza` (kalkulacja opłaty), `danaco-tool-lex-pakiet` (przepisy 1:1), `danaco-tool-studio-draft` (redakcja wniosku), `danaco-tool-terminy-rejestr` (termin skargi 767).
- Komponenty: `danaco-koszty` (kalkulacja), `danaco-studio` (pismo), `danaco-terminy` (termin), `danaco-reach` (orkiestracja fazy).

---

## Zasady specyficzne

### A. Kolejność bezwzględna: KLAUZULA przed EGZEKUCJĄ
Bez tytułu wykonawczego (wyrok/nakaz + klauzula wykonalności, art. 776 KPC) egzekucja jest NIEDOPUSZCZALNA. Jeśli brak klauzuli → komponent przekierowuje najpierw do `danaco-mod-delta-klauzula`, dopiero potem wraca do egzekucji.

### B. Dobór sposobu = decyzja celowościowa
Wybór sposobu egzekucji (z rachunku / wynagrodzenia / nieruchomości / ruchomości / innych praw) to ocena skuteczność vs. koszt na tle wiedzy o majątku dłużnika. Przy wielu rozsądnych opcjach → eskalacja `danaco-tool-orchestrator-checkpoint` (decyzja operatora). Można wskazać kilka sposobów łącznie.

### C. Rozgraniczenie środków (krytyczne, by nie pomylić trybu)
- **Skarga na czynności komornika** (art. 767 KPC) = kontrola FORMALNA prawidłowości czynności egzekucyjnych; termin tygodniowy.
- **Powództwo przeciwegzekucyjne** (art. 840 KPC) = obrona MERYTORYCZNA (np. roszczenie wygasło) — inny tryb, inny sąd.
Pomylenie środka = bezskuteczność. (Powództwo przeciwegzekucyjne leży po stronie dłużnika; w tym module obsługujemy stronę wierzyciela — skarga 767 na wadliwe czynności komornika.)

### D. Reguły brzegowe i pułapki
- **Termin skargi 767 = tydzień.** Obliczyć i zarejestrować (bramka 1). Uchybienie = utrata kontroli nad czynnością.
- **Opłaty z bazy, nie z pamięci.** Stawki egzekucyjne cytować z LEX (ustawa o kosztach komorniczych) — bramka 3, KRYTYCZNA.
- **Nie zastępuj re-runu.** Nowy wyrok merytoryczny w tej samej sprawie biegnie OSOBNO jako zapalnik klasy A/C (`danaco-update`). Egzekucja prawomocnego tytułu = niezależny moduł.
- **Pułapka „egzekucja bez majątku".** Dobór sposobu bez wiedzy o majątku grozi bezskutecznością i kosztami — jeśli majątek nieznany, sygnalizuj potrzebę wyjawienia majątku (art. 913 i n. KPC) zamiast strzelać na ślepo.

### E. Bramki
Bramka **1** (terminy — rejestracja terminu skargi 767, jeśli dotyczy; POMINIĘTA = jawna adnotacja gdy brak czynności komornika). Bramka **3** (prowenancja — przepisy egzekucyjne i stawki 1:1 z LEX; KRYTYCZNA, nie do pominięcia).

---

## Metodyka (learning) — jak myśleć jak prawnik egzekucyjny

**Wzorzec rozumowania.** Wygrany proces to dopiero połowa drogi. Cel ostateczny to *zaspokojenie* — realne pieniądze albo wyegzekwowane świadczenie. Prawnik egzekucyjny myśli o majątku dłużnika jak szachista o pozycji: gdzie jest wartość, którą można zająć najszybciej i najtaniej, zanim dłużnik ją wyprowadzi.

**Przykład (dobór sposobu).** Dłużnik to spółka z rachunkiem firmowym i należnościami od kontrahentów. Sposób z rachunku bankowego (art. 889 KPC) jest szybki i tani, ale saldo bywa puste; zajęcie wierzytelności (art. 895 i n. KPC) sięga głębiej, lecz wolniej. Czujny pełnomocnik wskazuje OBA łącznie, by komornik działał wielotorowo.

**Kontrprzykład (czego NIE robić).** Złożenie wniosku egzekucyjnego bez klauzuli wykonalności. To czynność z góry bezskuteczna — komornik nie wszczyna egzekucji bez tytułu wykonawczego (art. 776 KPC). Stąd żelazna kolejność: najpierw klauzula, potem egzekucja.

**Dlaczego rozgraniczenie środków jest krytyczne.** Wadliwa czynność komornika (np. zajęcie rzeczy wyłączonej spod egzekucji) → skarga art. 767 KPC w tydzień. Ale zarzut, że dług już spłacono → to powództwo przeciwegzekucyjne art. 840 KPC, zupełnie inny tryb. Wniesienie złego środka = przegrana mimo słusznej racji. Prawo egzekucyjne karze pomyłki proceduralne bezlitośnie.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
