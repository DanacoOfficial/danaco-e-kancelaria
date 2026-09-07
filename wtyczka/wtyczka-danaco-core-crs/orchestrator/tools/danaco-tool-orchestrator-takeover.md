---
name: danaco-tool-orchestrator-takeover
description: >-
  Narzędzie orchestratora wykonujące R2 (takeover chirurgiczny) po 3x FAIL agenta
  na module lub sekcji: identyfikuje ognisko porażki, komponuje dossier z trzech
  prób agenta, resztę etapu zachowuje jako UTRZYMAJ, a ognisko produkuje od zera
  ze świeżą prowenancją (R3 — nowe lex-szukaj i lex-wiernosc, bez recyklingu
  cytatów agenta). Bramki 3 i 8 są tu KRYTYCZNYM STOP bez retry — FAIL prowadzi
  do STAN 3. Zawiera schemat wejścia/wyjścia JSON, algorytm 9-krokowy, reguły
  TKT-1..7 i przykłady wywołań.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-orchestrator-takeover

> Inwariant: **R2 — TAKEOVER-CHIRURGICZNY** · **R3 — PINPOINT-ADWERSARYJNY**

---

## 1. Rola i cel

Narzędzie **wykonania przejęcia ogniska** po 3× FAIL agenta. Operacjonalizuje regułę z
`takeover.md`: identyfikuje ognisko porażki, komponuje dossier z 3 prób agenta, produkuje
fragment ogniska ze **świeżą prowenancją**, traktuje bramki 3/8 jako KRYTYCZNE STOP, i
zwraca wynik jako STAN 2.

Narzędzie jest **chirurgiczne** — operuje na pojedynczym module/sekcji, nigdy na całym
etapie. Reszta etapu pochodzi z dossier agenta (UTRZYMAJ).

---

## 2. Wejście (input)

```json
{
  "etap": "case|akta|ratio|strategia|sad|redakcja",
  "ognisko": "string — moduł/sekcja, która 3× FAIL",
  "proby_agenta": [
    { "iteracja": 1, "tresc": {}, "bramki": {} },
    { "iteracja": 2, "tresc": {}, "bramki": {} },
    { "iteracja": 3, "tresc": {}, "bramki": {} }
  ],
  "vault_agent": { "...": "danaco-agent-vault (append-only, 3 próby)" },
  "wywolanie": "bazowe | delta"
}
```

## 3. Wyjście (output)

```json
{
  "stan": "STAN_2 | STAN_3",
  "etap_zlozony": {
    "ognisko": { "autor": "danaco_orchestrator", "tresc": {}, "prowenancja_fresh": true },
    "reszta": { "autor": "danaco-agent-[etap]", "zrodlo": "dossier najlepsze z 3" }
  },
  "wykonal": "danaco_orchestrator",
  "prowenancja_fresh": true,
  "bramki_ogniska": { "3": "PASS", "8": "PASS", "...": "..." },
  "blokada": "string|null — gdy bramka 3/8 FAIL → STAN_3"
}
```

---

## 4. Algorytm (krok-po-kroku)

```
1. Detekcja wejścia: agent_failures[ognisko] == 3 (per moduł/sekcja, NIE cały etap).
2. Identyfikacja ogniska: dokładny fragment 3× FAIL (nie szerzej).
3. Dossier 3 prób:
     odczyt proby_agenta (append-only z danaco-agent-vault)
     ekstrakcja najlepszych fragmentów per sekcja (poza ogniskiem)
     komponuj RESZTĘ etapu = UTRZYMAJ (autor pozostaje: agent)
4. Produkcja ogniska (autor: orchestrator, OD ZERA):
     a. ZAKAZ recyklingu cytatu z prób agenta bez weryfikacji 1:1
     b. per norma:  danaco-tool-lex-szukaj  (NOWE wyszukiwanie — nie z cache agenta)
     c. per cytat:  danaco-tool-lex-wiernosc (wierność 1:1 z pinpointem — OBLIGATORYJNE)
5. Bramki ogniska:
     bramka 3 (prowenancja) = KRYTYCZNA STOP (bez retry)
     bramka 8 (wierność)    = KRYTYCZNA STOP (bez retry)
     + pozostałe bramki właściwe etapowi
     IF bramka 3/8 FAIL → blokada → STAN_3 (log: takeover FAIL prowenancja)
6. Złożenie: ognisko (orchestrator) + reszta (agent UTRZYMAJ) → vault.[etap].
7. Flagi: wykonal=danaco_orchestrator, ognisko=[…], prowenancja_fresh=TRUE.
8. danaco-tool-orchestrator-log(TAKEOVER, etap, ognisko, prowenancja_fresh, wynik).
9. Zwróć STAN_2 (lub STAN_3 jeśli blokada).
```

---

## 5. Eskalacja wag bramek (tryb takeover)

```
                  NORMALNIE        W TAKEOVER
bramka 3 (prow.)  BLOKUJĄCA   →    KRYTYCZNA STOP (bez retry)
bramka 8 (wiern.) Wysoka      →    KRYTYCZNA STOP (bez retry)
```

Uzasadnienie: treść awaryjna (po 3 porażkach agenta) przy najwyższym ryzyku — halucynacja
orzeczenia tutaj = pismo z fałszywym autorytetem → ekspozycja na rozprawie. Brak marginesu
na retry: albo prowenancja 1:1, albo STAN 3.

---

## 6. Reguły brzegowe

| # | Reguła |
|---|---|
| TKT-1 | Ognisko = pojedynczy moduł/sekcja (3× FAIL), nigdy cały etap. |
| TKT-2 | Reszta etapu = UTRZYMAJ z dossier agenta; autor reszty pozostaje agentem. |
| TKT-3 | Świeża prowenancja OBLIGATORYJNA — zakaz recyklingu cytatów agenta bez weryfikacji 1:1. |
| TKT-4 | Bramki 3/8 = KRYTYCZNE STOP bez retry; FAIL → STAN 3 (nie kolejna próba). |
| TKT-5 | `prowenancja_fresh = FALSE` = bezwzględna blokada eksportu. |
| TKT-6 | Wynik to zawsze STAN 2 (lub STAN 3 przy blokadzie) — nigdy STAN 1. |
| TKT-7 | Takeover NIE dotyczy pętli sad (tam wzmocnienie linii, nie przejęcie). |

---

## 7. Przykład wywołania

```
input:  etap=ratio, ognisko="sekcja orzecznictwo", proby_agenta=[3× FAIL bramka 8]
proces: dossier → UTRZYMAJ podstawy_prawne+subsumpcja agenta (dobre)
        produkcja ogniska: per orzeczenie nowe lex-szukaj + lex-wiernosc (pinpoint 1:1)
        bramki: 3=PASS, 8=PASS (KRYTYCZNE STOP — przeszły)
output: stan=STAN_2, wykonal=danaco_orchestrator, ognisko="orzecznictwo",
        prowenancja_fresh=true
```

```
input:  jw., lecz nowy cytat nie przechodzi wierności 1:1
output: stan=STAN_3, blokada="bramka 8 FAIL — cytat nie zweryfikowany 1:1"
        (brak PDF; error w danaco-log)
```

---

## 8. Treść learningowa

**Wzorzec „chirurg, nie rzeźnik":** narzędzie wycina i naprawia *dokładnie* uszkodzone
ognisko, zostawiając zdrową tkankę (dobre moduły agenta). Całościowe przejęcie byłoby
marnotrawstwem i mnożeniem ryzyka.

**Wzorzec „świeża krew":** cytaty agenta, który poległ, są podejrzane — mogą być przyczyną
porażki. Narzędzie zawsze wywołuje bazę od nowa (lex-szukaj + lex-wiernosc), nigdy nie
recyklinguje. To inwariant R3 (pinpoint adwersaryjny): autorytet musi wytrzymać kontrolę
przeciwnika.

**Pułapka „w takeover damy szansę bramce 8":** nie. W trybie awaryjnym bramki 3/8 nie mają
retry — ryzyko fałszywego autorytetu jest zbyt wysokie. FAIL = STAN 3, nie „spróbuj jeszcze
raz". Lepiej brak pisma niż pismo z halucynowanym orzeczeniem.

---

## 9. Powiązania

- `../takeover.md` — pełna reguła 3-strike (źródło logiki tego narzędzia).
- `../gate-system.md` — eskalacja wag 3/8, podzbiory bramek per etap.
- `../exit-states.md` — STAN 2 (sukces takeover) / STAN 3 (blokada).
- `danaco-tool-orchestrator-log.md` — wpis TAKEOVER.
- `mcp danaco-tool-lex-szukaj`, `danaco-tool-lex-wiernosc` — świeża prowenancja.
- `../../contracts/danaco-contract-orchestrator.md` — SEKCJA 1 (KROK 4) i granica wobec SEKCJI 3.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
