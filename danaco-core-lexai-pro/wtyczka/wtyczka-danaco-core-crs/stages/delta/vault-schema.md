---
name: vault-schema
description: >-
  Opisuje strukturę JSON roboczego vault agentów delegatury delta (danaco-agent-vault-delta),
  tworzonego od nowa dla każdej sesji delta. Definiuje sekcję nadrzędną sesji, schemat sekcji dla
  każdego etapu (tryb UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/WYCOFANIE), nienadpisywalną serię iteracji sad
  (PETL) oraz sekcję wycofania (R5) z eskalacją do klienta. Ustala, że wyłącznie orchestrator
  integruje ten obiekt roboczy do docelowego danaco-vault, danaco-index i danaco-log.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Schemat Vault Delta — danaco-agent-vault-delta (per sesja)

> Powiązania: [`SKILL.md`](SKILL.md) · [`agent.md`](agent.md) · [`zasada-delta.md`](zasada-delta.md) · [`pipeline-delta.md`](pipeline-delta.md) · komponent: [`../../vault/agent-vault-schemas/av-delta.md`](../../vault/agent-vault-schemas/av-delta.md)

---

## 1. Rola obiektu

`danaco-agent-vault-delta` to **roboczy** vault agentów w delegaturze delta — **NOWY obiekt per sesja
delta**. Agenci zapisują tu **orzeczenie trybu** (UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/WYCOFANIE) wraz
z uzasadnieniem. **NIE jest** plikiem prawdy — integrację do `danaco-vault` wykonuje **wyłącznie
orchestrator** (5 trybów, MERGE, wersjonowanie).

```
WRITE:  agent etapu (sekcja delta-[etap])
READ:   orchestrator (integracja), kolejne etapy delta (READ poprzednich sekcji delta)
ŻYWOTNOŚĆ: per sesja delta (kolejna sesja = nowy obiekt; poprzednie sesje archiwizowane)
```

---

## 2. Struktura nadrzędna (per sesja)

```json
{
  "sesja_delta_id": "delta_<sprawa_id>_<ISO8601>",
  "sprawa_id": "<id sprawy>",
  "zapalnik": {
    "opis": "<string — opis nowych okoliczności>",
    "klasa": "A|B|C|D|E|otwarta",
    "cel_adwersaryjny": "PRZECIWNIK|SAD|ORGAN",
    "data_rozpoznania": "<ISO8601>"
  },
  "warunek_powrotu_akt": {
    "stan": "FALSE|UNCERTAIN|TRUE",
    "gradacja": "—|G1|G2|G3",
    "uzasadnienie": "<string — dlaczego ten stan>"
  },
  "sprawa_diff_ref": "<hash / wskaźnik do wyniku danaco-tool-sprawa-diff>",
  "sekcje": {
    "delta-case": { /* … patrz §3 */ },
    "delta-akta": { /* … */ },
    "delta-ratio": { /* … */ },
    "delta-strategia": { /* … */ },
    "delta-sad": { /* … patrz §4 (seria iteracji) */ },
    "delta-redakcja": { /* … */ }
  }
}
```

---

## 3. Schemat sekcji etapu (delta-[etap])

```json
{
  "etap": "case|akta|ratio|strategia|redakcja",
  "tryb": "UTRZYMAJ|KORYGUJ|UZUPEŁNIJ|DODATKOWY|WYCOFANIE",
  "uzasadnienie": "<string — dlaczego ten tryb, wobec czego>",
  "zmienione_klucze": ["<ścieżka.do.klucza>", "..."],
  "tresc_delta": { /* nowa/zmieniona/dopisana treść — kształt zależny od etapu i trybu */ },
  "zrodla_lex": [
    { "akt": "KPC", "jednostka": "art. 203 §2", "pinpoint": "...", "wywolanie": "danaco-tool-lex-pakiet" }
  ],
  "flaga_powrotu_akt": { "wykonano": true, "gradacja": "G1|G2|G3", "dokumenty": ["..."] },
  "bramki": [ { "id": 2, "status": "PASS|FAIL|POMINIETA", "nota": "..." } ],
  "wykonawca": "danaco-agent-[etap]",
  "wywolanie": "delta"
}
```

> **Reguły kluczowe:**
> - `UTRZYMAJ` → `tresc_delta` pusta, `zmienione_klucze` = []; sekcja istnieje wyłącznie dla śladu.
> - `KORYGUJ` → `tresc_delta` zawiera nową wartość; orchestrator archiwizuje poprzednią w `danaco-vault`.
> - `UZUPEŁNIJ` → `tresc_delta` = fragment do **append**; nie nadpisuje.
> - `DODATKOWY` → `tresc_delta` adresuje **nową** sekcję `vault.[etap]_dodatkowy`; oryginał nietknięty.
> - `WYCOFANIE` → patrz §5 (sekcja specjalna + flaga eskalacji).

---

## 4. Sekcja delta-sad — seria iteracji (NIENADPISYWALNA)

```json
{
  "etap": "sad",
  "iteracje": [
    {
      "iteracja_delta": 1,
      "teza_obalajaca": "<string>",
      "werdykt": "BRONI_SIE|UPADA|DO_PRZEBUDOWY",
      "przekonanie_obalenia": 0.0,            // FAIL gdy ≥ 0.80
      "warunki_petl": { "a": true, "b": true, "c": false, "d": true },  // koniunkcja (a)-(d)
      "cel": "PRZECIWNIK|SAD"
    }
    /* iteracja_delta 2, 3 — DOPISYWANE, nigdy nadpisywane */
  ],
  "wynik_petl": "PASS|FAIL_3x",
  "kandydat_wycofanie": false                 // true gdy 3×UPADA bez linii zapasowej
}
```

> Każda iteracja PETL jest **dopisywana** (append) — seria `iteracja_delta_N` jest **nienadpisywalna**
> (audyt konfrontacji). Po 3×FAIL bez linii zapasowej `kandydat_wycofanie=true` → test R5 (§5).

---

## 5. Sekcja wycofanie (R5 — tryb 5)

```json
{
  "wycofanie": {
    "warunki_kumulatywne": {
      "a_ev_ujemny": true,                    // EV < 0 po R4 (ryzyko ogona)
      "b_petl_3x_bez_zapasu": true,           // 3×UPADA + brak linii zapasowej
      "c_res_iudicata_zarzadzalna": true,     // art. 366 KPC
      "d_prawo_wycofania": "art. 203 §2 KPC"  // / §1 / 391² §1
    },
    "spelnione_lacznie": true,
    "podstawa": "art. 203 §2 KPC",
    "uzasadnienie": "<string>",
    "skutki_res_iudicata": "<string>",
    "eskalacja": {
      "narzedzie": "danaco-tool-orchestrator-checkpoint",
      "status": "OCZEKUJE_DECYZJI_KLIENTA",
      "pismo_wygenerowane": false             // NIGDY true bez decyzji klienta
    }
  }
}
```

> **STOP twardy:** orchestrator NIE generuje pisma cofnięcia, dopóki `eskalacja.status` ≠ decyzja
> klienta. `pismo_wygenerowane=true` tylko po zwrotnej decyzji mocodawcy.

---

## 6. Relacja do plików prawdy

```
danaco-agent-vault-delta  (roboczy, per sesja)  ──integracja(orchestrator)──►  danaco-vault (prawda)
                                                                                danaco-index (jeśli nowe dok.)
                                                                                danaco-log   (1 wpis/eksport)
```

Agent **nigdy** nie pisze do `danaco-vault` / `danaco-index` / `danaco-log`. Schemat docelowych
struktur prawdy: patrz [`../../vault/agent-vault-schemas/av-delta.md`](../../vault/agent-vault-schemas/av-delta.md).

---

## 7. LEARNING — dlaczego osobny vault roboczy

> **Wzorzec.** Rozdział „roboczy vs. prawda" chroni integralność sprawy: agent może swobodnie orzekać
> i uzasadniać w `vault-delta`, a dopiero orchestrator — jako jedyny właściciel `danaco-vault` —
> decyduje, czy i jak wynik wchłonąć (UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/WYCOFANIE). To gwarantuje
> wersjonowanie, archiwizację i audyt (NIEUSUWALNY log).

> **Kontrprzykład.** Gdyby agent pisał wprost do `danaco-vault`, równoległe sesje delta mogłyby
> nadpisać się wzajemnie, a archiwum poprzednich wersji byłoby utracone. Dlatego per sesja = nowy
> obiekt roboczy, a prawda jest jedna i scentralizowana u orchestratora.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
