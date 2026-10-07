---
name: danaco-reach
user-invocable: false
description: >-
  Warunkowy komponent etapu delta w pipeline Danaco Core CRS — dyrygent fazy wykonawczej i egzekucyjnej uruchamiany po korzystnym, wykonalnym rozstrzygnięciu. Orkiestruje całą fazę zaspokojenia: nadanie klauzuli wykonalności (art. 776 KPC), wszczęcie egzekucji, kontrolę czynności komornika (skarga art. 767 KPC vs powództwo przeciwegzekucyjne art. 840 KPC), koszty i harmonogram. Spina klauzulę + egzekucję w jeden łańcuch; woła silnik danaco-egzekucja. Bramki 0, 1 i 3 (prowenancja, KRYTYCZNA).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-reach

> Etap: danaco-delta | Grupa: delta-group | Kanon: v1.4 + v3
> Powiązania: [`contract.md`](contract.md) · [`../../../stages/delta/conditional-modules/danaco-mod-delta-klauzula.md`](../../../stages/delta/conditional-modules/danaco-mod-delta-klauzula.md) · [`../../../stages/delta/conditional-modules/danaco-mod-delta-egzekucja.md`](../../../stages/delta/conditional-modules/danaco-mod-delta-egzekucja.md) · [`../danaco-egzekucja/SKILL.md`](../danaco-egzekucja/SKILL.md)

---

## Identyfikator kanonalny

`danaco-reach`

---

## Rola

Komponent **orkiestruje całą fazę wykonawczą i egzekucyjną** — od nadania tytułowi mocy wykonawczej (klauzula), przez wszczęcie egzekucji i kontrolę czynności organu egzekucyjnego, po rozliczenie kosztów i harmonogram czynności — spinając moduły klauzula i egzekucja w jeden uporządkowany łańcuch z pilnowaniem kolejności oraz terminów.

Proces kończy się **zaspokojeniem, nie wyrokiem**. Korzystny wyrok to cel pośredni; celem ostatecznym jest realne uzyskanie świadczenia. `danaco-reach` jest „dyrygentem" fazy wykonawczej: sam nie wykonuje pojedynczych czynności (to robi silnik `danaco-egzekucja`), lecz układa je w sekwencję, dba o właściwy dobór środków i o to, by żaden termin nie przepadł.

---

## Etap i moduł

Etap: `danaco-delta` | Moduły: `danaco-mod-delta-klauzula` + `danaco-mod-delta-egzekucja` (orkiestracja obu)
Relacja do `danaco-egzekucja`: `danaco-reach` = orkiestracja fazy (klauzula → egzekucja → kontrola → koszty → harmonogram); `danaco-egzekucja` = silnik pojedynczych czynności egzekucyjnych. Reach WOŁA egzekucję, nie odwrotnie.

> Kategoria: OSOBNA (moduły warunkowe). Faza wykonawcza ma własną dynamikę i własne ryzyko — uruchamiana po korzystnym, prawomocnym (lub natychmiast wykonalnym) rozstrzygnięciu.

---

## Warunek aktywacji

**WARUNKOWY (if/then) — uruchamiany po rozstrzygnięciu wykonalnym.**

```
IF rozstrzygniecie_korzystne = TRUE
   AND (prawomocne = TRUE OR natychmiast_wykonalne = TRUE)
   AND zaspokojenie.osiagniete = FALSE
THEN run danaco-reach (orkiestracja klauzula + egzekucja)
```

| Wywołanie | Status |
|---|---|
| **bazowe** (nowa sprawa) | ❌ (faza po rozstrzygnięciu — bieg bazowy jej nie obejmuje) |
| **delta** | ✅ WARUNKOWY — gdy jest wykonalne korzystne rozstrzygnięcie do egzekwowania |

Bramki audytu właściwe etapowi analizy: **0** (intake/kontekst) i **1** (struktura).

---

## Wywołanie

Brama wejścia: orchestrator `danaco-tool-orchestrator-router` → `danaco-tool-sprawa-projekcja` → delegacja. Agent nie uruchamia wprost.

```
orchestrator → danaco-agent-[etap] (wywołanie: delta) → danaco-reach
  przekazuje:
    kontrakt:        danaco-contract-[etap] + delegatura: delta
    tytul_egzekucyjny: rozstrzygnięcie (wyrok/nakaz/ugoda/akt notarialny)
    status_klauzuli:  istnieje / brak
```

Sekwencja fazy (orkiestracja):
```
1. KLAUZULA          → tytuł egzekucyjny + klauzula = tytuł wykonawczy (art. 776 KPC)
                       [deleguj do danaco-mod-delta-klauzula gdy brak klauzuli]
2. WSZCZĘCIE          → wniosek egzekucyjny do komornika; dobór sposobu
                       [deleguj do danaco-egzekucja / danaco-mod-delta-egzekucja]
3. KONTROLA           → skarga na czynność komornika (art. 767 KPC, tydzień)
                       vs. powództwo przeciwegzekucyjne (art. 840 KPC) — rozgraniczenie
4. KOSZTY             → kalkulacja opłat egzekucyjnych i rozliczenie fazy
5. HARMONOGRAM        → kolejność i terminy czynności wykonawczych
```

---

## Wejście / Wyjście

### Wejście
| Pole | Typ | Źródło |
|---|---|---|
| `tytul_egzekucyjny` | {typ, tresc, prawomocny} | vault.redakcja / `danaco-tool-sprawa-projekcja` |
| `status_klauzuli` | istnieje / brak | akta / wywiad |
| `majatek_dluznika` | opis (opcjonalny) | wywiad / akta |
| `wartosc_swiadczenia` | kwota | vault.case |

### Wyjście
`danaco-agent-vault-delta`: sekcja `delta-reach`
```json
{
  "tytul_wykonawczy": {"tytul_egzekucyjny": "...", "klauzula": "nadana", "status": "..."},
  "egzekucja": {"sposoby": ["..."], "komornik": "...", "wniosek": "..."},
  "kontrola": {"skarga_767": {"przedmiot": "...", "termin": "7 dni"}, "rozgraniczenie_840": "..."},
  "koszty": {"oplaty_egzekucyjne": "...", "podstawa": "..."},
  "harmonogram": [{"czynnosc": "...", "termin": "..."}]
}
```
KANAŁ 1 (PDF): pisma egzekucyjne (wniosek + ewentualnie skarga 767) + Analiza prawna. KANAŁ 2: `danaco-index` + `danaco-log`.

### Zależności
- `danaco-tool-lex-pakiet` (KPC część trzecia + ustawa o kosztach komorniczych), `danaco-tool-studio-artefakt` (pisma egzekucyjne), `danaco-tool-studio-analiza-prawna`, `danaco-tool-etap-waliduj`, `danaco-tool-sprawa-zapisz-sekcje`.
- Komponenty: `danaco-egzekucja` (silnik czynności), `danaco-koszty` (opłaty), `danaco-terminy` (terminy), `danaco-studio` (pisma).
- Moduły: `danaco-mod-delta-klauzula`, `danaco-mod-delta-egzekucja`.

---

## Zasady specyficzne

### A. Sekwencja fazy wykonawczej (kolejność obligatoryjna)
KLAUZULA → WSZCZĘCIE → KONTROLA → KOSZTY → HARMONOGRAM. Bez tytułu wykonawczego (orzeczenie + klauzula, art. 776 KPC) egzekucja jest niedopuszczalna — to pierwszy, niepomijalny krok.

### B. Rozgraniczenie środków (oś metodyczna fazy)
- **Skarga na czynności komornika** (art. 767 KPC) = kontrola FORMALNA prawidłowości czynności; termin tygodniowy.
- **Powództwo przeciwegzekucyjne** (art. 840 KPC) = obrona MERYTORYCZNA przed egzekucją (np. roszczenie wygasło/nie istnieje).
Pomylenie środków = bezskuteczność. `danaco-reach` pilnuje właściwego doboru i przekierowuje czynność do właściwego trybu.

### C. Dobór sposobu w świetle majątku
Sposób egzekucji (KPC część trzecia: art. 844 i n. — ruchomości; art. 880 — wynagrodzenie; art. 889 — rachunek; art. 921 — nieruchomość; art. 1041 i n. — inne) dobierany pod realny majątek. Przy nieznanym majątku → rozważyć wyjawienie majątku (art. 913 i n. KPC) zamiast strzelać na ślepo.

### D. Reguły brzegowe i pułapki
- **Tydzień na skargę 767.** Termin obliczyć i zarejestrować (bramka 1). Uchybienie = utrata kontroli nad czynnością.
- **Tytuł przed egzekucją.** Wszczęcie bez tytułu wykonawczego = czynność z góry bezskuteczna.
- **Podstawy i opłaty z LEX.** Wszystko z prowenancją (bramka 3), nie z pamięci — stawki komornicze się zmieniają.
- **Reach orkiestruje, egzekucja wykonuje.** Nie duplikuj logiki silnika egzekucyjnego — deleguj pojedyncze czynności do `danaco-egzekucja`.
- **Faza wykonawcza ≠ re-run.** Nowy wyrok merytoryczny biegnie osobno (`danaco-update`, klasa A/C); reach domyka egzekucję już wydanego, korzystnego rozstrzygnięcia.

### E. Bramki
Bramka **0** (intake/kontekst fazy), bramka **1** (struktura wyniku/pism), bramka **3** (prowenancja — KRYTYCZNA dla każdej podstawy i stawki). Ocena progowa: `danaco-tool-etap-waliduj` (PASS → DALEJ / FAIL → ZAWRÓĆ).

---

## Metodyka (learning) — jak myśleć jak prawnik fazy wykonawczej

**Wzorzec rozumowania.** Klient nie przychodzi po wyrok — przychodzi po pieniądze albo po realne wykonanie. Prawnik fazy wykonawczej myśli o całym łańcuchu: czy mam tytuł wykonawczy? gdzie jest majątek? który sposób trafi najszybciej? co zrobię, gdy komornik zawali? To myślenie procesowe rozłożone na sekwencję z zegarami.

**Przykład (orkiestracja, nie pojedyncza czynność).** Mamy prawomocny wyrok bez klauzuli. Reach nie skacze od razu do wniosku egzekucyjnego — najpierw deleguje uzyskanie klauzuli (klauzula = tytuł wykonawczy), potem dopiero wszczyna egzekucję przez silnik `danaco-egzekucja`, równolegle rejestrując harmonogram i pilnując terminu na ewentualną skargę 767. To dyrygowanie, nie solo.

**Kontrprzykład (czego NIE robić).** Wniesienie powództwa przeciwegzekucyjnego (art. 840 KPC), gdy zarzut dotyczy wyłącznie wadliwej czynności komornika — to przypadek na skargę art. 767 KPC. Albo odwrotnie: skarga 767, gdy w istocie kwestionujemy istnienie długu. Zły środek = przegrana mimo racji. Faza wykonawcza karze pomyłki proceduralne natychmiast.

**Dlaczego harmonogram ratuje sprawę.** Egzekucja to maraton czynności z terminami biegnącymi równolegle (skarga w tydzień, zbieg egzekucji, ponawiane wnioski). Bez harmonogramu łatwo przeoczyć krok i utracić uprawnienie. Dobry prawnik wykonawczy prowadzi sprawę jak dyspozytor — wie, co i kiedy musi się wydarzyć, i nie pozwala niczemu wypaść z kalendarza.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
