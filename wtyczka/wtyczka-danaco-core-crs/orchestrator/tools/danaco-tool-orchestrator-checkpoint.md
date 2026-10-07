---
name: danaco-tool-orchestrator-checkpoint
description: >-
  Opisuje narzędzie orchestratora danaco-tool-orchestrator-checkpoint, służące do eskalacji decyzji przekraczających kompetencję autonomiczną do operatora przez Danaco Chat: wstrzymuje pipeline i loguje oczekiwanie. Zawiera sytuacje aktywacji (STOP przy PASS, WARIANT B i C, propagację miękką, WYCOFANIE R5, flagę krytyczną), format JSON wejścia i wyjścia, siedmiokrokowy algorytm, scenariusze decyzji, sześć reguł brzegowych CP-1 do CP-6 oraz treść learningową o granicy autonomii i decyzji klienta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-orchestrator-checkpoint

## 1. Rola i cel

Narzędzie **eskalacji do operatora** przez Danaco Chat. Orchestrator używa go, gdy
**decyzja przekracza jego kompetencję autonomiczną** lub gdy kontynuacja bez człowieka
groziłaby nienaprawialną szkodą procesową. Checkpoint **wstrzymuje sesję** do decyzji
operatora i loguje oczekiwanie.

To zawór bezpieczeństwa: orchestrator jest autonomicznym arbitrem w sprawach jakości i
sterowania, ale **nie podejmuje decyzji o ryzyku procesowym za klienta** — te wracają do
operatora (który komunikuje się z klientem).

### Metodyka prawnicza

Pewne decyzje mają charakter **strategiczno-kliencki**, nie techniczny: czy złożyć pismo z
niezweryfikowaną linią (ryzyko procesowe)? czy cofnąć pozew (res iudicata)? czy zmienić
podstawy spoza bieżącej sesji? To decyzje, które prawnik konsultuje z mocodawcą (art. 91
KPC — zakres pełnomocnictwa; obowiązek informacyjny wobec klienta). Checkpoint przenosi tę
zasadę do architektury: granica między autonomią systemu a decyzją człowieka.

---

## 2. Sytuacje aktywacji

| Kontekst | Wyzwalacz | Źródło |
|---|---|---|
| **STOP konsultacyjny przy PASS** | orchestrator ma realnie lepszy koncept argumentacyjny mimo PASS linii | kontrakt SEKCJA 3 |
| **WARIANT B (3×FAIL PRZEPUŚĆ)** | linia niezweryfikowana, ryzyko procesowe — wymaga zatwierdzenia | kontrakt SEKCJA 3 |
| **WARIANT C (STOP konsultacyjny sad)** | teza uderza w reżim / błąd formalny / brak podstaw spoza sesji | kontrakt SEKCJA 3 |
| **Propagacja miękka — wątpliwość** | orchestrator nie jest pewien wartości biegu mimo lokalnej porażki | propagacja-porazki.md |
| **WYCOFANIE (R5)** | cofnięcie pozwu/środka — decyzja klienta obligatoryjna | kontrakt SEKCJA 4 |
| **POMINIĘTA × bramka KRYTYCZNA** | flag dla operatora (nie blokada automatyczna) | gate-system.md |

---

## 3. Wejście (input)

```json
{
  "kontekst": "STOP_PASS | WARIANT_B | WARIANT_C | PROPAGACJA_MIEKKA | WYCOFANIE | FLAG_KRYTYCZNA",
  "opis_sytuacji": "string — zwięzły, zrozumiały dla operatora",
  "opcje": [
    { "id": 1, "etykieta": "string — np. 'zatwierdź PRZEPUŚĆ'" },
    { "id": 2, "etykieta": "string — np. 'wskaż nową linię'" },
    { "id": 3, "etykieta": "string — np. 'wstrzymaj operację'" }
  ],
  "ryzyko": "string — co grozi przy każdej opcji"
}
```

## 4. Wyjście (output)

```json
{
  "status": "AWAITING_OPERATOR | OPERATOR_DECYZJA",
  "decyzja": { "opcja_id": 1, "timestamp": "...", "nota_operatora": "..." },
  "akcja_orchestratora": "string — co orchestrator robi po decyzji"
}
```

---

## 5. Algorytm (krok-po-kroku)

```
1. Orchestrator identyfikuje sytuację eskalacyjną (jedną z §2).
2. Buduje komunikat: opis_sytuacji + opcje + ryzyko (język operatora, nie techniczny żargon).
3. danaco-tool-orchestrator-checkpoint → Danaco Chat (kanał do operatora).
4. SESJA WSTRZYMANA: orchestrator nie kontynuuje pipeline.
5. danaco-log: wpis "STOP KONSULTACYJNY — awaiting operator" (timestamp).
6. Oczekiwanie na decyzję operatora (OPCJA 1/2/3).
7. Po decyzji:
     danaco-log: wpis(operator_decyzja, opcja, nota, timestamp).
     orchestrator wykonuje akcję wg wybranej opcji.
```

---

## 6. Scenariusze decyzji (przykłady)

**WARIANT B — 3×FAIL PRZEPUŚĆ:**
```
opis:   "3×FAIL w PETL — linia niezweryfikowana, ryzyko procesowe — zatwierdź?"
opcje:  1) zatwierdź PRZEPUŚĆ (generuj pismo z ryzykiem)
        2) wskaż nową linię / nowe podstawy
        3) wstrzymaj operację (eksport do bieżącego punktu)
po 1):  generowanie pisma (normalna ścieżka); log "PRZEPUŚĆ — operator OK [ts]";
        PDF BEZ adnotacji "3×FAIL" (czystość brandowa); vault/sad flag ryzyka.
```

**STOP konsultacyjny przy PASS:**
```
opis:   "Linia przeszła PASS, ale orchestrator widzi silniejszą drogę argumentacyjną."
opcje:  1) kontynuuj z aktualną linią
        2) rerun z nowym konceptem
cel:    PASS nie blokuje lepszego pisma, jeśli orchestrator widzi silniejszą drogę.
```

**WYCOFANIE (R5):**
```
warunki kumulatywne: EV<0 + 3×FAIL PETL bez linii zapasowej + res iudicata zarządzalna
opis:   "Rekomendacja cofnięcia pozwu/środka — skutki res iudicata. Decyzja klienta."
obligatoryjnie: orchestrator NIE generuje pisma cofnięcia przed decyzją klienta.
```

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| CP-1 | Checkpoint WSTRZYMUJE sesję — orchestrator nie kontynuuje pipeline do decyzji operatora. |
| CP-2 | Komunikat w języku operatora (ryzyko procesowe), nie w żargonie technicznym. |
| CP-3 | Każda eskalacja i każda decyzja operatora = wpis w danaco-log (audytowalność). |
| CP-4 | WYCOFANIE i WARIANT C zawsze wymagają operatora — orchestrator nie decyduje sam. |
| CP-5 | Po PRZEPUŚĆ: PDF nigdy nie nosi adnotacji "3×FAIL" (czystość brandowa); ryzyko w logu/vault. |
| CP-6 | STOP konsultacyjny przy PASS jest aktywny NAWET gdy linia przeszła — lepsze pismo > formalny PASS. |

---

## 8. Treść learningowa — kiedy eskalować

**Wzorzec „granica autonomii":** orchestrator decyduje autonomicznie o *jakości i
sterowaniu* (bramki, routing, takeover). Eskaluje, gdy decyzja dotyka *ryzyka procesowego
klienta* (złożyć ryzykowne pismo? cofnąć pozew? zmienić podstawy?). Pierwsze to kompetencja
techniczna, drugie — strategiczno-kliencka.

**Pułapka „autonomia za wszelką cenę":** kuszące jest, by orchestrator „nie zawracał głowy"
operatorowi i sam przepuścił ryzykowną linię. Błąd — przy 3×FAIL bez lepszej linii ryzyko
procesowe jest realne, a decyzja należy do klienta (przez operatora). Checkpoint to nie
słabość, lecz właściwe rozłożenie odpowiedzialności.

**Pułapka „PASS = koniec myślenia":** STOP konsultacyjny przy PASS uczy, że formalny PASS
bramek nie zamyka drogi do lepszego pisma. Jeśli orchestrator widzi silniejszą linię, warto
zapytać operatora — PASS nie może zablokować jakości.

**Kontrprzykład:** linia 3×FAIL, EV ujemny, brak zapasowych, res iudicata zarządzalna.
Pokusa: wygenerować jakiekolwiek pismo „żeby coś było". Poprawnie: to przesłanki WYCOFANIA
(R5) — obligatoryjna eskalacja, orchestrator NIE generuje pisma cofnięcia przed decyzją
klienta o skutkach res iudicata.

---

## 9. Powiązania

- `../SKILL.md` — narzędzie #3 (checkpoint).
- `../propagacja-porazki.md` — eskalacja przy wątpliwości miękkiej.
- `../../contracts/danaco-contract-orchestrator.md` — SEKCJA 3 (WARIANTY B/C, STOP konsultacyjny), SEKCJA 4 (WYCOFANIE R5).
- `danaco-tool-orchestrator-log.md` — wpisy STOP KONSULTACYJNY / decyzja operatora.
- Kanał operatora: Danaco Chat (warstwa most/Hub).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
