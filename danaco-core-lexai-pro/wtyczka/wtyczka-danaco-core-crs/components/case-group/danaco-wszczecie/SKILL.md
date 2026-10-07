---
name: danaco-wszczecie
user-invocable: false
description: >
  Komponent wszczęcia sprawy na etapie case (M1, pierwszy krok): identyfikuje strony z pełnymi danymi, ocenia ich zdolność sądową i procesową (art. 64–65 KPC), przypisuje sygnaturę i sąd, inicjuje pliki prawdy (vault/index/log) oraz ewidencjonuje dokumenty wejściowe z sumami kontrolnymi SHA-256. Stanowi fundament ewidencyjny, do którego odnosi się każda kolejna operacja pipeline'u. Bez własnej bramki — dane dopiero powstają; walidacja następuje na bramce 0 i 1.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-wszczecie

`[zmiana nazwy v1.4: danaco-case → danaco-wszczecie — kolizja z etapem danaco-case rozwiązana]`

## Identyfikator kanonalny

```
danaco-wszczecie
```

Alias: `skill` · Etap macierzysty: `danaco-case` · Moduł: `danaco-mod-inicjacja`
Kontrakt wywołania: [`contract.md`](contract.md)

---

## Rola

Komponent **wszczęcia sprawy**: identyfikuje strony z pełnymi danymi, ocenia ich zdolność
sądową i procesową, przypisuje sygnaturę/sąd, **inicjuje pliki prawdy** (vault/index/log)
oraz ewidencjonuje dokumenty wejściowe z sumami kontrolnymi — to fundament ewidencyjny,
do którego odnosi się każda kolejna operacja systemu.

---

## Etap i moduł

Etap: `danaco-case` | Moduł: `danaco-mod-inicjacja` (M1 z M4)

Komponent realizuje warstwę skillową modułu M1: jest pierwszym aktem każdej sprawy w
pipeline bazowym (nowa sprawa). Jego wyjście (`vault.case.strony`, `vault.case.sygnatura`, `vault.case.meta`,
wpisy `danaco-index`) jest wejściem dla **wszystkich** pozostałych modułów case (forum
czyta strony do testu zdolności, korelacje czytają strony do testu res iudicata) oraz dla
całego dalszego pipeline (akta cytują dokumenty po `id_dokumentu` i hashu).

---

## Warunek aktywacji

| Wywołanie | Aktywacja | Zakres |
|---|---|---|
| **BAZOWE** (nowa sprawa) | ZAWSZE | Pełna ewidencja od zera + jednorazowa inicjacja plików prawdy (`danaco-tool-sprawa-init`) |
| **DELTA** | ZAWSZE (KROK 0) | READ poprzedniego wyniku → weryfikacja ewidencyjna; pliki prawdy ISTNIEJĄ — NIE re-inicjować |

W delta komponent nie tworzy struktury — sprawdza, czy zapalnik zmienia dane stron,
reprezentację, sygnatury lub przynosi nowe dokumenty wejściowe.

---

## Wywołanie

Komponent jest wywoływany przez `danaco-agent-case` jako **pierwszy krok** wykonania
etapu (przed forum/terminami/kosztami/korelacjami), na podstawie delegatury z kontraktu
agenta (`danaco-contract-case`, CZĘŚĆ I bazowa / CZĘŚĆ II delta).

```
BIEG BAZOWY:
  orchestrator → danaco-agent-case → [danaco-wszczecie / M1]
    1. danaco-tool-sprawa-init        (WRITE jednorazowo: vault/index/log)
    2. ekstrakcja stron z promptu+akt → ocena zdolności (art. 64–65 KPC)
    3. danaco-tool-sprawa-zapisz      (WRITE: vault.case.strony, .sygnatura, .meta)
    4. danaco-tool-hash per dokument  → wpis danaco-index (SHA-256)

DELTA (KROK 0):
  orchestrator → danaco-agent-case → [danaco-wszczecie / M1 weryfikacja]
    1. danaco-tool-sprawa-zapisz READ → poprzedni vault.case.strony/.sygnatura
    2. ocena zapalnika: zmiana stron? nowy dokument? następstwo procesowe?
    3. werdykt delty: UTRZYMAJ | KORYGUJ | UZUPEŁNIJ | DODATKOWY | WYCOFANIE
```

---

## Wejście / Wyjście

### Wejście

```
Z promptu orchestratora : dane stron · rodzaj sprawy · cel procesowy · ścieżki akt (VPS)
Z VPS (bazowe)          : vault/index/log PUSTE (do inicjacji)
Z VPS (delta)           : vault.case.strony, .sygnatura, .meta (poprzedni wynik — READ)
```

### Wyjście (sekcje vault — zapis przez orchestrator po przesianiu)

```
vault.case.strony     [{rola, nazwa, adres, nip|pesel, krs, pelnomocnik,
                        zdolnosc_sadowa, zdolnosc_procesowa, przedstawiciel_ustawowy?}]
vault.case.sygnatura  {sad, sygnatura|null, instancja, data_wszczecia}
vault.case.meta       {timestamp, agent, wywolanie:bazowe|delta, hash}
danaco-index          [{id_dokumentu, nazwa, data, typ, tresc_kluczowa, hash, status}]
```

### Zależności

| Kierunek | Element | Relacja |
|---|---|---|
| Konsumuje | prompt orchestratora, akta wejściowe | dane stron i dokumentów |
| Produkuje dla | `danaco-forum` (M2) | strony → ocena zdolności i właściwości |
| Produkuje dla | `danaco-korelacje` (M4) | strony → test trójelementowy res iudicata |
| Produkuje dla | etap `akta` | `danaco-index` → cytowanie dokumentów z hashem (R3) |
| Narzędzia | `danaco-tool-sprawa-init`, `danaco-tool-sprawa-zapisz`, `danaco-tool-hash` | WRITE/READ |

---

## Zasady specyficzne

1. **Jednorazowość inicjacji.** `danaco-tool-sprawa-init` wywoływany **wyłącznie raz**
   per sprawa (bieg bazowy). W delta pliki prawdy istnieją — ponowna inicjacja zniszczyłaby
   `danaco-log` (dziennik NIEUSUWALNY) i nadpisała index. Pułapka krytyczna.

2. **Trzy kategorie podmiotów** (art. 64 § 1¹ KPC, art. 33¹ KC) muszą być rozróżnione:
   - **osoba fizyczna** — imię/nazwisko/PESEL/adres; zdolność procesowa pełna od 18 r.ż.
     (art. 65 § 1 KPC), inaczej przedstawiciel ustawowy/kurator;
   - **osoba prawna** — nazwa/KRS/NIP/siedziba; reprezentacja wg KRS;
   - **ułomna osoba prawna** (art. 33¹ KC: spółki osobowe, wspólnota mieszkaniowa) — ma
     zdolność sądową mimo braku osobowości prawnej.
   Błąd oznaczenia strony = brak zdolności sądowej/procesowej → zawieszenie (art. 177 § 1
   pkt 6 KPC), a nieusunięcie braku → odrzucenie pozwu. To akt prawny, nie formalność.

3. **Interwenient uboczny** (art. 76 KPC) ewidencjonowany z podstawą interwencji
   (interes prawny we wpadnięciu jednej ze stron).

4. **Hash = kotwica integralności (R3 PINPOINT-ADWERSARYJNY).** Każdy dokument wejściowy
   otrzymuje SHA-256 w `danaco-index`. Gdy ratio cytuje fakt z pinpointem („k. 14 umowy"),
   system weryfikuje, że źródło nie zostało podmienione między etapami. Bez hasha łańcuch
   dowodowy jest niefalsyfikowalny — cytat traci moc adwersaryjną.

5. **Sygnatura `null` przy piśmie inicjującym.** Sprawa jeszcze niezawisła → `sygnatura: null`;
   uzupełniana w delcie po nadaniu numeru przez sąd (zwykle klasa C zapalnika).

6. **Następstwo procesowe ≠ nowa sprawa.** Śmierć strony / przekształcenie spółki
   (art. 174 i n. KPC) w delcie to `KORYGUJ` strony — chyba że powstaje równoległy byt
   procesowy, wtedy `DODATKOWY`.

7. **Brak bramki własnej.** M1 nie ma bramki per-modułowej — dane dopiero powstają, więc
   nie ma czego walidować; weryfikacja następuje w M2 (bramka 0) i M3 (bramka 1). Komponent
   nie symuluje PASS. Stany wyjścia i obsługa błędów: [`contract.md`](contract.md) sekcje 6 i 6a.

---

## Metodyka (learning) — jak myśleć przy wszczęciu

> Pytanie wszczęcia nie brzmi „jak wygrać", lecz **„kto jest kim i czy w ogóle wolno"**.
> Najlepsza analiza materialna jest bezwartościowa, jeśli pozwany jest źle
> zindywidualizowany (doręczenie niemożliwe → zawieszenie) albo powód nie ma zdolności
> sądowej. Wszczęcie to akt diagnostyki tożsamości procesowej.

Wzorzec rozumowania (krok po kroku):

```
1. KTO występuje?        → wylistuj każdą rolę (powód, pozwany, interwenient, organ)
2. CZYM jest ten ktoś?   → osoba fizyczna / prawna / ułomna osoba prawna (art. 33¹ KC)
3. CZY MOŻE działać?     → zdolność sądowa (art. 64) + procesowa (art. 65); flaga gdy
                           wymagany przedstawiciel ustawowy/kurator
4. CZYM dysponujemy?     → każdy dokument wejściowy → hash → wpis index (R3)
5. ZAKOTWICZ             → inicjuj vault/index/log (bieg bazowy) lub zweryfikuj (delta)
```

Kontrprzykład (czego NIE robić): zapisać „pozwany: spółka XYZ" bez KRS/NIP/adresu
siedziby i bez ustalenia reprezentacji. To uniemożliwia doręczenie i prowadzi do
zawieszenia z urzędu — błąd kaskadowy już na pierwszym kroku pipeline.

---

## Powiązania

- Moduł źródłowy: [`../../../stages/case/modules/danaco-mod-inicjacja.md`](../../../stages/case/modules/danaco-mod-inicjacja.md)
- Skill etapu: [`../../../stages/case/SKILL.md`](../../../stages/case/SKILL.md) · Agent: [`../../../stages/case/agent.md`](../../../stages/case/agent.md)
- Kontrakt etapu: [`../../../contracts/danaco-contract-case.md`](../../../contracts/danaco-contract-case.md)
- Sąsiednie komponenty: [`../danaco-forum/SKILL.md`](../danaco-forum/SKILL.md) · [`../danaco-terminy/SKILL.md`](../danaco-terminy/SKILL.md) · [`../danaco-koszty/SKILL.md`](../danaco-koszty/SKILL.md) · [`../danaco-korelacje/SKILL.md`](../danaco-korelacje/SKILL.md)
- Learning: [`../../../stages/case/learning/case-overview.md`](../../../stages/case/learning/case-overview.md)
- Kontrakt wywołania: [`contract.md`](contract.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
