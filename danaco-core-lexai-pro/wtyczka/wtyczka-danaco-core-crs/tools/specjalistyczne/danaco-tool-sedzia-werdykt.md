---
name: danaco-tool-sedzia-werdykt
description: >-
  Narzędzie MCP sedzia_werdykt (RW): rejestruje werdykt próbnego sądu (BRONI SIĘ/UPADA/DO PRZEBUDOWY) nad wiodącą linią, z twardym checkpointem operatora. Wejście: katalog_sprawy, sygnatura, werdykt, cios, uzasadnienie, force. Wyjście realne: ok, sygnatura, werdykt, etykieta, wymaga_reakcji_operatora, komunikat, problemy — bez pól iteracja i licznik_fail. Zapis NADPISUJE poprzedni werdykt; limit prób przebudowy osi egzekwuje orchestrator_petla. Jeden kod błędu: SEDZIA_WERDYKT_NIEDOPUSZCZONY.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-sedzia-werdykt — specyfikacja narzędzia

> Werdykt **próbnego sądu** — rejestruje jeden rozstrzygający cios i
> wymusza **JAKOŚĆ** (prowenancja, punkt nośny, uzasadnienie), nie liczbę. Punkt
> twardego checkpointu operatora.

---

## 1. Tożsamość narzędzia

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-sedzia-werdykt` |
| **Alias rozpoznawczy** | `tool` |
| **Alias engine (underscore)** | `sedzia_werdykt` *(rodzina `sedzia_`)* |
| **Rodzina** | SPECJALISTYCZNE (silnik etapu **sad**) |
| **Tryb** | **RW** (zapis sekcji `werdykt_sedziego` w `.danaco-index` — każde wywołanie nadpisuje poprzedni werdykt; ślad w logu) |
| **Powiązany etap / komponent** | **sad** · `danaco-mod-atak-teza` (M2) · `petla-konfrontacji.md` · komponent `danaco-sedzia` |
| **Bramki** | **7** · **9** |

---

## 2. Cel i rola (metodyka)

Narzędzie rejestruje werdykt próbnego sądu nad wiodącą linią. Po każdym ciosie agent SAD
wydaje werdykt; narzędzie zapisuje go do sekcji `werdykt_sedziego` w `.danaco-index` i
zwraca twardy checkpoint operatora. **Każde wywołanie NADPISUJE poprzedni werdykt** —
narzędzie samo NIE prowadzi dossier kolejnych iteracji ani licznika porażek; to jeden,
bieżący werdykt nad bieżącą linią. Licznik prób (kiedy tok wraca do `strategia` po ilu
odrzuceniach) liczy `orchestrator_petla`, osobny mechanizm — patrz
`../orchestrator/danaco-tool-orchestrator-takeover.md`.

### Werdykty i próg FAIL (P7 — koniunkcja warunków a–d)

| Werdykt | Znaczenie | Próg |
|---|---|---|
| **BRONI SIĘ** (PASS) | Linia wytrzymała cios | < 80% przekonania o obaleniu |
| **UPADA** (FAIL) | Linia obalona | **≥ 80%** przekonania o obaleniu |
| **DO PRZEBUDOWY** | Linia wymaga korekty przed dalszą walką | cios celny, lecz naprawialny |

**FAIL = ≥ 80% przekonania o obaleniu** przy koniunkcji warunków:
- (a) cios trafia w **punkt nośny** (najsłabsze ogniwo, nie peryferium);
- (b) podstawa ciosu ma **prowenancję** (cytat normy/orzeczenia 1:1, pinpoint);
- (c) skutek dla linii jest **rozstrzygający** (linia upada, nie traci punkt);
- (d) uzasadnienie jest **kompletne** (nie hasłowe).

### Limit przebudów po werdykcie odrzucającym

Werdykt **UPADA** lub **DO PRZEBUDOWY** zawraca tok do etapu `strategia` (przebudowa osi).
Licznik prób przebudowy — z twardym limitem (domyślnie 3) — prowadzi `orchestrator_petla`,
nie to narzędzie; po wyczerpaniu limitu tok staje, a decyzję podejmuje operator
(`orchestrator_checkpoint`, punkt `WERDYKT_SEDZIEGO`) — patrz
`../orchestrator/danaco-tool-orchestrator-takeover.md`.

---

## 3. Parametry wejściowe

| Nazwa | Typ | Wymag. | Opis |
|---|---|:--:|---|
| `katalog_sprawy` | `string (path)` | **TAK** | Ścieżka repo sprawy. |
| `sygnatura` | `string` | **TAK** | Sygnatura sprawy. |
| `werdykt` | `string` | **TAK** | `BRONI SIĘ` \| `UPADA` \| `DO PRZEBUDOWY`. |
| `cios` | `object` | **TAK** | `{kontrteza, ognisko, podstawa:{rodzaj, oznaczenie, prowenancja}, skutek_dla_linii}`. |
| `uzasadnienie` | `string` | **TAK** | Pełne uzasadnienie werdyktu (nie hasłowe). |
| `force` | `boolean` | nie | Wymuszenie zapisu mimo ostrzeżeń jakości (domyślnie `false`). |

**Format wejścia:** JSON.

---

## 4. Format wyjścia (koperta)

Pola realne z `sedzia.uruchom_sedzia()` — inne niż wcześniejsza wersja tego dokumentu:

```json
{ "ok": true, "wersja": "1.0", "ostrzezenia": [], "dane": {
  "sygnatura": "II K 1329/24",
  "werdykt": "UPADA",
  "etykieta": "UPADA",
  "wymaga_reakcji_operatora": true,
  "komunikat": "DanacoSedzia — werdykt UPADA. CHECKPOINT — maszyna czeka na reakcję prowadzącego (przyjmij / przebuduj linię / świadome dalej).",
  "problemy": []
}}
```

| Pole `dane.*` | Typ | Opis |
|---|---|---|
| `werdykt` / `etykieta` | string | Werdykt znormalizowany do klucza kanonicznego + etykieta prezentacyjna. |
| `wymaga_reakcji_operatora` | const `true` | Twardy checkpoint — maszyna **czeka** na decyzję prowadzącego; pipeline nie kontynuuje samoczynnie. |
| `komunikat` | string | Instrukcja dla operatora w prostym tekście. |
| `problemy` | string[] | Niepuste TYLKO przy `force=true` — lista uchybień jakości ciosu zapisanych mimo ostrzeżeń. |

Pełna treść werdyktu (atakowana linia `cel`, `cios`, `uzasadnienie`, `data_werdyktu`) trafia
do sekcji `werdykt_sedziego` w `.danaco-index` — odpowiedź niesie skrót. Pól
`iteracja`/`licznik_fail`/`takeover_zblizony` nie ma w realnym kontrakcie.

---

## 5. Kody błędów

Jedyny dedykowany kod błędu to `SEDZIA_WERDYKT_NIEDOPUSZCZONY` — kody
`E_SEDZIA_WERDYKT_002/003` z wcześniejszej wersji nie istnieją w silniku:

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `SEDZIA_WERDYKT_NIEDOPUSZCZONY` | Werdykt spoza zbioru, cios niekompletny (kontrteza za krótka, brak ogniska, podstawa bez prowenancji, brak skutku), uzasadnienie hasłowe albo brak wybranej wiodącej linii (najpierw selekcja armaty). | Uzupełnij jakość ciosu (koniunkcja a–d) lub domknij strategię; `force=true` zapisuje mimo uchybień (lista wraca w `dane.problemy`). |
| `BRAK_UPRAWNIEN_ZAPISU` | Token RO próbuje zapisu | odmowa (RW wymaga scope `danaco.write`). |
| `BLAD_WEWNETRZNY` | Indeks sprawy uszkodzony / inny wyjątek silnika | powtórz raz. |

---

## 6. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| idempotentność | TAK na poziomie sekcji (powtórny identyczny werdykt nadpisuje `werdykt_sedziego` tą samą treścią); każde wywołanie dopisuje jednak wpis do logu |
| timeout | 15 000 ms |
| retry | NIE przy `SEDZIA_WERDYKT_NIEDOPUSZCZONY` (świadoma odmowa jakości); ×1 przy `BLAD_WEWNETRZNY` |
| efekty uboczne | nadpisanie sekcji `werdykt_sedziego` w `.danaco-index` + wpis `SEDZIA_WERDYKT` w `danaco-log` |

---

## 7. Zależności

- **Repo:** zapis sekcji `werdykt_sedziego` w `.danaco-index`; wpis `SEDZIA_WERDYKT` w `danaco-log`.
- **LEX:** `podstawa.prowenancja` weryfikowana wstecz `danaco-tool-lex-wiernosc`.
- **Orchestrator:** checkpoint → `danaco-tool-orchestrator-checkpoint` (punkt `WERDYKT_SEDZIEGO`);
  werdykt odrzucający → zawrócenie i limit przebudów w `orchestrator_petla`
  (patrz `danaco-tool-orchestrator-takeover`).

---

## 8. Reguły brzegowe i uwagi metodyczne (learning)

- **Jeden bieżący werdykt, historia w logu.** Sekcja `werdykt_sedziego` niesie wyłącznie
  ostatni werdykt nad bieżącą linią; ślad każdej próby zostaje w `.danaco-log`
  (wpisy `SEDZIA_WERDYKT`), a limit przebudów liczy `orchestrator_petla`.
- **Prowenancja warunkuje obalenie.** Cios bez cytatu 1:1 z pinpointem nie może obalić
  linii — to byłaby halucynacja, nie argument (warunek b).
- **Checkpoint blokuje.** Po każdym werdykcie maszyna czeka na operatora
  (`wymaga_reakcji_operatora=true`) — nie kontynuuj pipeline bez decyzji.
- **DO PRZEBUDOWY ≠ UPADA, ale oba zawracają.** DO PRZEBUDOWY to naprawialna korekta,
  nie obalenie — jednak dla pętli orchestratora oba werdykty odrzucające zawracają tok
  do strategii i liczą się do limitu przebudów.

> **Jak myśleć jak prawnik:** werdykt nie pyta „ile masz kontrargumentów", lecz
> „czy ten jeden cios, z prawdziwym cytatem, trafiony w najsłabsze ogniwo — obala
> całość?". Jakość ciosu, nie jego liczba, rozstrzyga.

**Powiązania:** `../../stages/sad/modules/danaco-mod-atak-teza.md` ·
`../../stages/sad/petla-konfrontacji.md` · `../../stages/sad/learning/petla-konfrontacji.md` ·
`../../learning/regula-3-strike.md` · `danaco-tool-sedzia-szkielet.md` ·
`../../vault/agent-vault-schemas/av-sad.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
