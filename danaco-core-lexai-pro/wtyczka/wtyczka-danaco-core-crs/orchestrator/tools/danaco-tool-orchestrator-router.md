---
name: danaco-tool-orchestrator-router
description: >-
  Narzędzie orchestratora rozpoznające stan sprawy i deterministycznie
  dobierające ścieżkę wejścia: BAZOWA, DELTA lub ETAP, z kontrolą integralności
  repo przez hash_check. Opisuje wejście (prompt, repo_ref, vault_projekcja),
  wyjście (sciezka, wywolanie, sekwencja, parametry_agenta) oraz algorytm
  krok-po-kroku z kolejnością warunków 3a-3b-3c. Zawiera reguły brzegowe
  RTR-1..RTR-5, przykłady wywołania (nowa sprawa, sprawa w toku, serwis
  etapu) i powiązania z routing.md oraz kontraktem orchestratora.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

## 1. Rola i cel

Narzędzie **rozpoznania ścieżki i dyspozycji wejścia**. Jest operacyjną realizacją logiki
z `routing.md`: pobiera stan repo, klasyfikuje wejście do jednej z trzech ścieżek (bazowa /
delta / etap) i zwraca orchestratorowi **deterministyczną decyzję** wraz z parametrami
inicjacji agentów.

Router NIE wykonuje etapów — jedynie **rozstrzyga, którą ścieżką pójść** i z jakim
wywołaniem (bazowe/delta). To „dyspozytor" pipeline.

---

## 2. Wejście (input)

```json
{
  "prompt": "string — treść polecenia operatora/Hub",
  "repo_ref": "string — referencja repo sprawy (VPS)",
  "vault_projekcja": { "...": "wynik danaco-tool-sprawa-projekcja" },
  "hash_check": { "status": "OK | MISMATCH", "per_dokument": { } }
}
```

## 3. Wyjście (output)

```json
{
  "sciezka": "BAZOWA | DELTA | ETAP",
  "wywolanie": "bazowe | delta",
  "etap_param": "string|null — gdy ŚCIEŻKA 3",
  "sekwencja": ["case","akta","ratio","strategia","sad","redakcja"],
  "parametry_agenta": {
    "bazowe": { "dane_sprawy": {}, "vault_sections_read": [] },
    "delta":  { "opis_zapalnika": "", "klasa": "A|B|C|D|E|otwarta",
               "cel_adwersaryjny": "PRZECIWNIK|SĄD|ORGAN",
               "sprawa_diff_output": {}, "vault_sections_read": [] }
  },
  "status": "OK | STOP_INTEGRALNOSC | INIT_WYMAGANY"
}
```

---

## 4. Algorytm (krok-po-kroku)

```
1. IF hash_check.status == MISMATCH:
       return { status: STOP_INTEGRALNOSC }      # → orchestrator: log ERROR, STAN 3
2. IF vault_projekcja == null (brak repo):
       return { status: INIT_WYMAGANY, sciezka: BAZOWA, wywolanie: bazowe }
3. Rozpoznanie stanu wejścia (KOLEJNOŚĆ DETERMINISTYCZNA):
   a. IF prompt zawiera "etap: [nazwa]":
        etap_param = [nazwa]
        wywolanie = (vault/[etap] istnieje) ? delta : bazowe
        return { sciezka: ETAP, wywolanie, etap_param }
   b. ELIF vault == null OR ukonczone_etapy == 0:
        return { sciezka: BAZOWA, wywolanie: bazowe, sekwencja: pełna }
   c. ELIF vault istnieje AND ukonczone_etapy >= 1:
        return { sciezka: DELTA, wywolanie: delta, sekwencja: pełna }
4. (DELTA) dołącz parametry: opis_zapalnika, klasa, cel_adwersaryjny, sprawa_diff_output.
```

**Kolejność warunków (3a → 3b → 3c) jest sztywna** — patrz `routing.md` §3. Parametr
`etap:` ma pierwszeństwo (jawna intencja operatora), potem pusty vault (nowa sprawa),
na końcu niepusty vault (delta).

---

## 5. Reguły brzegowe

| # | Reguła |
|---|---|
| RTR-1 | hash MISMATCH zatrzymuje router przed jakąkolwiek decyzją ścieżki (STAN 3). |
| RTR-2 | Brak repo → INIT_WYMAGANY + ścieżka BAZOWA (po inicjacji sprawy). |
| RTR-3 | `ukonczone_etapy = 0` przy istniejącym vault = BAZOWA, nie DELTA. |
| RTR-4 | ŚCIEŻKA ETAP: wariant bazowy/delta zależy od istnienia `vault/[etap]`, nie od globalnego stanu. |
| RTR-5 | Router nie inicjuje agentów — tylko zwraca decyzję i parametry; inicjacja należy do orchestratora. |

---

## 6. Przykłady wywołania

**Przykład A — nowa sprawa:**
```
input:  prompt="Przeanalizuj sprawę X", vault=null
output: { sciezka: BAZOWA, wywolanie: bazowe, status: INIT_WYMAGANY }
```

**Przykład B — sprawa w toku (nowy dowód):**
```
input:  prompt="Wpłynął nowy dokument...", vault={case..redakcja}, ukonczone_etapy=6
output: { sciezka: DELTA, wywolanie: delta, klasa: A, cel_adwersaryjny: PRZECIWNIK }
```

**Przykład C — serwis jednego etapu:**
```
input:  prompt="etap: ratio — zweryfikuj subsumpcję", vault/ratio istnieje
output: { sciezka: ETAP, wywolanie: delta, etap_param: "ratio" }
```

---

## 7. Powiązania

- `../routing.md` — pełna logika routingu (źródło reguł tego narzędzia).
- `../SKILL.md` — kompetencja #1/#2 (routing/inicjacja).
- `danaco-tool-orchestrator-log.md` — log STOP_INTEGRALNOSC / START agenta.
- `mcp danaco-tool-sprawa-projekcja`, `danaco-tool-sprawa-diff`, `danaco-tool-hash` — narzędzia wspierające.
- `../../contracts/danaco-contract-orchestrator.md` — SEKCJA 1 (PIPELINE BAZOWY).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
