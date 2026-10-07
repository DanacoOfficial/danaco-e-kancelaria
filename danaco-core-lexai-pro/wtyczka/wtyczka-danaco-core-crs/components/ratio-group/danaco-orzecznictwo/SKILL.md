---
name: danaco-orzecznictwo
user-invocable: false
description: >-
  Komponent M2 etapu ratio (subsumpcja): dobiera i szereguje orzecznictwo dla każdej tezy i kotwicy, ustala hierarchię siły orzeczniczej w obrębie reżimu procesowego (R7, przełącznik z vault.case.rezim) i buduje most argumentacyjny (P5: wskazuje normę, popiera autorytetem przez ratio decidendi). Każdy cytat zabezpiecza prowenancją i wiernością 1:1, ujawnia rozbieżne linie. Egzekwuje próg P2; zasila bramki DanacoGate 3 i 8 oraz, zbiorczo przez M4, bramkę 7.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-orzecznictwo

> Komponent **M2** etapu `danaco-ratio`. Buduje bazę orzeczniczą per kotwicę subsumpcji
> z **rankingiem siły zależnym od reżimu procesowego (R7)** i z **mostem argumentacyjnym
> (P5: WSKAZUJE NORMĘ + POPIERA AUTORYTETEM)**. Powołanie normy to dopiero połowa —
> druga połowa to poparcie konkretnym orzeczeniem i jego **ratio decidendi**.

---

## Identyfikator kanoniczny

`danaco-orzecznictwo`

## Rola

Dobrać i uszeregować orzecznictwo per teza/kotwica: ustalić `hierarchia_pozycja` siły
**w obrębie reżimu** (R7), zbudować most argumentacyjny (P5) i zabezpieczyć każdy cytat
prowenancją (bramka 3) oraz wiernością 1:1 (bramka 8).

## Etap i moduł

Etap: `danaco-ratio` · Moduł: `danaco-mod-orzecznictwo-ratio` (**M2 z 6**). Po M1
(wymaga norm-kandydatów); zasila M4 (kotwice) i strategię (linie kontra).

## Warunek aktywacji

- **bieg bazowy:** **ZAWSZE** po M1 — orzecznictwo nadaje normom rzeczywistą treść wykładni.
- **delta:** **WARUNKOWY** — gdy nowy materiał powołuje orzeczenia wymagające odpowiedzi
  lub nowej linii, albo gdy orzeczenie z biegu bazowego zmieniono uchwałą (R9). → `KORYGUJ` / `UZUPEŁNIJ`.

## Wywołanie

Delegowany przez orchestratora / `danaco-agent-ratio` z kontraktem `kontrakt_etap`, po M1.
**Przełącznik reżimu** czytany z `vault.case.rezim` decyduje o całej hierarchii siły.

## Wejście / Wyjście

**Wejście (READ):**
```
M1:          vault.ratio.podstawy_prawne[] (normy-kandydaci)
vault.case:  rezim_procesowy (PRZEŁĄCZNIK R7)
mapa faktów: kotwice-szkielety / tezy wiodące
```

**Wyjście (WRITE → vault.ratio.orzecznictwo[]):**
```
{ orzeczenie, sygn., data, rezim, hierarchia_pozycja, czy_priorytetowe,
  most{ WSKAZUJE_NORME: N-x, POPIERA_AUTORYTETEM: ratio_decidendi },
  prowenancja, wiernosc, kotwica_ref }
decydujace[]: sygnatury kluczowe
```

**Zależności:** wejście z M1 + `vault.case.rezim`; wyjście zasila **M4** i strategię.

---

## Metodyka (learning)

### Most argumentacyjny (P5) — powołanie normy to połowa

Nie wystarczy podać sygnatury wyroku — trzeba powołać jego **ratio decidendi** (myśl
rozstrzygającą), bo to ona, nie numer, przekonuje sąd. To jest **most argumentacyjny**:

```
MOST ARGUMENTACYJNY (P5 — dwa kroki, oba weryfikowane NIEZALEŻNIE):
   WSKAZUJE NORMĘ:      przepis + art./§/pkt + tekst + wersja temporalna (z M1)
   POPIERA AUTORYTETEM: orzeczenie SN/SA/NSA/TK/ETPC + jego RATIO DECIDENDI
   Sprzężenie z bramką 8: brak któregokolwiek kroku = FAIL.
```

### Ranking siły jest KONTEKSTOWY (R7) — przełącznik reżimu

Hierarchia mocy orzeczniczej **zależy od reżimu** sprawy. Najgroźniejszy błąd: powołać
SN jako *główny* autorytet w sprawie sądowoadministracyjnej, gdzie autorytetem jest NSA.

```
R7 — RANKING SIŁY KONTEKSTOWY (przełącznik reżimu, czytany z vault.case.rezim):

  CYWILNY (KPC):        uchwały SN → wyroki SN → wyroki SA → wyroki SO
                        (certyfikacja SN z art. 390 KPC nadaje moc formalną)
  ADMIN./SĄDOWOADM.     uchwały NSA → wyroki NSA → wyroki WSA
  (KPA / PPSA):         NSA > WSA;  SN = POMOCNICZY, nie główny autorytet
                        ⚠ SN jako główny autorytet w PPSA = BŁĄD AUTORYTETU
  KARNY (KPK):          uchwały SN → wyroki SN → wyroki SA → wyroki SO
                        Izba Karna/Wojskowa SN > Izba Cywilna SN (kwestie karne)
  KONSTYTUCYJNY:        TK → SN / NSA → SA
  KONWENCYJNY (EKPC):   ETPC → TK → SN / NSA

  Pole per orzeczenie: { orzeczenie, sygn., data, rezim, hierarchia_pozycja, czy_priorytetowe }
  Bramka 7: sprawdza poprawność hierarchia_pozycja per reżim.
```

`hierarchia_pozycja` **nie jest globalna** — liczona **w obrębie reżimu** sprawy.

### Progi (P2) i rozbieżności orzecznicze

```
≥ 3 orzeczenia per kotwica subsumpcji, co najmniej 1 z SN/NSA/TK
pole decydujace[] (sygnatury kluczowe) — wymagane
niespełnienie → P2 FAIL (kontrola wewnętrzna, nie bramka DanacoGate)
```

Gdy istnieją **dwie linie** (kontra), trzeba *obie* ujawnić i wskazać, która jest
aktualna/silniejsza (np. zmieniona uchwałą). Ukrycie linii przeciwnej = ryzyko obalenia
na rozprawie i pożywka dla SAD (pętla konfrontacji).

---

## Schemat

```
   M1 normy ──► M2 ORZECZNICTWO ──────────────────────────────► M4 kotwice
                  │ per teza/kotwica:                              (kotwica_ref)
                  │   dobór (lex-szukaj/wzmocnij)                        │
                  │   ranking R7 (przełącznik vault.case.rezim)          ▼
                  │   most P5 { norma + ratio decidendi }          strategia
                  │   prowenancja (br.3) + wierność 1:1 (br.8)     (linie kontra)
                  └── rozbieżności: 2 linie → priorytetowa + kontra
```

---

## Instrukcje krok-po-kroku

### Tryb bazowy

1. Per kotwica/teza → dobór orzeczeń (`danaco-tool-lex-szukaj`, `lex-wzmocnij`).
2. Per orzeczenie → ranking: siła (R7 per reżim) + aktualność + trafność wobec stanu
   faktycznego; ustal `hierarchia_pozycja`, `czy_priorytetowe`.
3. Per orzeczenie → **most**: `{ WSKAZUJE_NORMĘ: N-x, POPIERA_AUTORYTETEM: ratio decidendi }`.
4. Cytat 1:1 z weryfikacją wierności — `danaco-tool-lex-wiernosc` (pinpoint: sygn./data/
   ustęp/teza); prowenancja — `danaco-tool-lex-prowenancja-orzeczenia` (bramka 3).
5. Identyfikuj rozbieżności (dwie linie) + zbadaj aktualność (czy nie zmienione uchwałą).
6. ⚠ Sprawdzenie reżimu: jeśli reżim = PPSA, a kandydat = SN jako główny → **BŁĄD AUTORYTETU**.
7. `danaco-tool-gate-audyt(ktore=[3,8])` — bramka 7 zasilana, ale audytowana zbiorczo w M4.

### Tryb delta

- Czy nowe dokumenty powołują orzeczenia wymagające **odpowiedzi** lub **nowej linii**?
- Czy powołane w biegu bazowym orzeczenie nie zostało zmienione uchwałą (R9/aktualność)?
- Nowa linia kontra → `KORYGUJ` lub `UZUPEŁNIJ`; zachowaj ranking R7 per reżim.

---

## Narzędzia

| Narzędzie | Wywołanie | Cel w komponencie |
|---|---|---|
| `danaco-tool-lex-szukaj` | per kotwica | dobór orzeczeń per stan faktyczny |
| `danaco-tool-lex-wzmocnij` | per linia | wzmocnienie linii autorytetem |
| `danaco-tool-lex-prowenancja-orzeczenia` | per orzeczenie | bramka 3 — prowenancja |
| `danaco-tool-lex-wiernosc` | per cytat | bramka 8 — wierność cytatu 1:1 |
| `danaco-tool-gate-audyt` | `ktore=[3,8]` | bramki DanacoGate 3 (prowenancja), 8 (wierność) |

### Walidacja cytowań (R3 PINPOINT-ADWERSARYJNY)

Każde orzeczenie wpisane do `vault.ratio.orzecznictwo[]` musi spełnić **łącznie**:

```
FORMAT OBOWIĄZKOWY (R3):
  [sąd] orzekł/wskazał: «[ratio decidendi verbatim]» — sygn. [X], data [D], uzas. pkt/str. [n]

WARUNKI WALIDACJI (sprawdzane przez danaco-tool-lex-wiernosc + danaco-tool-lex-prowenancja-orzeczenia):
  ✓ sygnatura i data obecne                      → brak = autorytet PUSTY (bramka 3 FAIL)
  ✓ ratio decidendi cytowane verbatim (nie parafrazowane) → parafraza = bramka 8 FAIL
  ✓ pinpoint uzasadnienia (pkt/str./akapit)      → brak = bramka 8 ostrzeżenie
  ✓ orzeczenie pochodzi z wywołania bazy LEX     → bez wywołania = bramka 3 BLOK
  ✓ hierarchia_pozycja zgodna z reżimem (R7)     → niezgodność = bramka 7 FAIL
```

Cytat bez któregokolwiek z powyższych warunków **nie przechodzi do mostu argumentacyjnego (P5)** i nie wchodzi do eksportu PDF.

---

## Kontrole komponentu (bramki DanacoGate + kontrola wewnętrzna)

> **P2** poniżej to kontrola wewnętrzna (próg pokrycia orzecznictwem), NIE bramka
> DanacoGate 2 — ta kanonicznie należy do `danaco-diagnostic`. Bramki 3 i 8 są tu
> kanoniczne i realnie zasilane (`gate-audyt(ktore=[3,8])`). Bramka 7 jest zasilana
> tematycznie (hierarchia_pozycja), ale audytowana zbiorczo w M4 `danaco-subsumpcja`,
> nie tutaj.

| Kontrola | Warunek | Waga | Gdy FAIL |
|---|---|---|---|
| P2 — progi | ≥3 orzecz./kotwicę; ≥1 SN/NSA/TK | KRYTYCZNA | Retry (uzupełnienie) |
| **Bramka 3 — prowenancja** | każde orzeczenie = wywołanie LEX | **BLOKUJĄCA** | STOP eksportu |
| Bramka 7 (zasilana, audyt w M4) | `hierarchia_pozycja` poprawna per reżim (R7) | Wysoka | Retry (sprawdzana zbiorczo w M4) |
| Bramka 8 — wierność | most P5 kompletny (norma + autorytet) | Wysoka | Retry |

---

## Reguły specyficzne i reguły brzegowe

- `hierarchia_pozycja` liczona **w obrębie reżimu**, nie globalnie.
- Sam numer sygnatury **bez ratio decidendi** = most niekompletny = bramka 8 FAIL.
- Przy dwóch liniach: oznacz aktualną `czy_priorytetowe=true`, drugą **zachowaj jako kontra**
  (nie usuwaj — to wejście dla strategii i obrony przed SAD).
- ⚠ Reżim PPSA + SN jako główny autorytet = BŁĄD AUTORYTETU (bramka 7).

## Pułapki (kontrprzykłady)

- ❌ „Powołam SN, bo to najwyższy sąd" w sprawie sądowoadministracyjnej → w PPSA główny
  autorytet to NSA; SN jest pomocniczy.
- ❌ Sygnatura bez ratio decidendi → most niekompletny (sam numer nie przekonuje sądu).
- ❌ Ukrycie linii przeciwnej → przeciwnik/SAD ją wydobędzie; ujawnij i rozbrój.

## Zakazy bezwzględne

- Orzeczenie bez prowenancji (blokada bramki 3).
- Sygnatura bez wcześniejszego wywołania bazy.
- Most niekompletny (brak normy lub brak autorytetu) — bramka 8.
- Hierarchia siły niezgodna z reżimem sprawy (R7) — bramka 7.

---

## Powiązania

- Kontrakt wywołania: [`contract.md`](contract.md)
- Moduł etapu: [`../../../stages/ratio/modules/danaco-mod-orzecznictwo-ratio.md`](../../../stages/ratio/modules/danaco-mod-orzecznictwo-ratio.md)
- Poprzedni komponent (M1): [`../danaco-lex/SKILL.md`](../danaco-lex/SKILL.md)
- Następny komponent (M3): [`../danaco-zgodnosc/SKILL.md`](../danaco-zgodnosc/SKILL.md)
- Skill etapu: [`../../../stages/ratio/SKILL.md`](../../../stages/ratio/SKILL.md)
- Komponent mostu argumentacyjnego (P5, bramka 6): [`../../redakcja-group/danaco-styl/SKILL.md`](../../redakcja-group/danaco-styl/SKILL.md)
- Learning: `../../../stages/ratio/learning/linie-orzecznicze.md` · `../../../stages/ratio/learning/prowenancja-cytatu.md`
- Rejestr komponentów: [`../../registry.md`](../../registry.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
