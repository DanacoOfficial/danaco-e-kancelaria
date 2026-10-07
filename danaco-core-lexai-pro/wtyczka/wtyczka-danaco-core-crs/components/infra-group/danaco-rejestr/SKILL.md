---
name: danaco-rejestr
user-invocable: false
description: >-
  Warstwa stanu i strażnik integralności danych sprawy w pipeline Danaco Core CRS — repertorium i akta sprawy w jednym. Gwarantuje, że sprawa prowadzona przez wiele kompetencji ma jeden wspólny, spójny stan, a każda czynność zostaje trwale odnotowana. Zarządza katalogiem akt (danaco-index) i nieusuwalnym dziennikiem APPEND-only (danaco-log), obsługuje projekcję stanu, deltę (sprawa-diff), wersjonowanie i wątki wpadkowe z izolacją. Pracuje przez cały cykl; zasila bramkę 7 (spójność grafu).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-rejestr

> Plik referencyjny komponentu (nie jest samodzielnym skillem) · Grupa: `infra-group` · Status: ✓ istniejący

---

## Identyfikator kanonalny

`danaco-rejestr`

Komponent infrastrukturalny typu **sterowanie** (warstwa stanu). Nie produkuje treści
merytorycznej — jest **strażnikiem integralności** danych sprawy: zarządza katalogiem akt
(`danaco-index`) i nieusuwalnym dziennikiem (`danaco-log`), obsługuje projekcję stanu,
deltę, wersjonowanie i wątki wpadkowe. Jest właścicielem zapisu do `danaco-index`
(orchestrator pisze do `danaco-vault`, ale to rejestr utrzymuje katalog dokumentów).

---

## Rola

`danaco-rejestr` to **repertorium i akta sprawy w jednym** — warstwa, która gwarantuje, że
sprawa prowadzona przez wiele kompetencji ma **jeden, wspólny, spójny stan**, a każda
czynność zostaje trwale odnotowana. Bez rejestru każdy etap pracowałby na własnej,
rozjeżdżającej się wersji rzeczywistości; dzięki rejestrowi ustalenia diagnostyki (akta) są
widoczne dla subsumpcji (ratio), wybór wiodącej linii (strategia) — dla redakcji pisma, a
finał Gate może zweryfikować całość.

### Metodyka prawnicza — dlaczego rejestr jest nienaruszalny

W kancelarii i w sądzie integralność akt jest wartością chronioną proceduralnie: akta nie
giną, kart się nie wyrywa, repertorium odzwierciedla rzeczywisty bieg sprawy. `danaco-log`
przenosi tę zasadę do systemu: jest **dopisywany i nieusuwalny** (APPEND-only). To gwarancja
**audytowalności** (można odtworzyć, kto, kiedy i co ustalił), **należytej staranności**
(ślad decyzji) oraz **odtwarzalności** (delta i dziennik pozwalają zrekonstruować bieg
sprawy bez analizy od zera). Nadpisanie historii byłoby równoznaczne z fałszowaniem akt.

---

## Etap i moduł

Etap: `infra` (pseudo-etap infrastrukturalny) | Moduł: — (komponent sterowania, bez modułu
operacyjnego `danaco-mod-*`). Pracuje **przez cały cykl sprawy** — każdy etap pipeline
zapisuje swój wynik przez rejestr, a każdy odczyt stanu idzie przez projekcję rejestru.

Trzy warstwy danych w kompetencji rejestru:

| Warstwa | Plik | Charakter | Właściciel zapisu |
|---|---|---|---|
| katalog akt | `danaco-index` | dokumenty + metadane + streszczenia | `danaco-rejestr` |
| dziennik | `danaco-log` | wpisy czynności, APPEND-only | `danaco-orchestrator` (jedyny autor APPEND) |
| stan merytoryczny | `danaco-vault` | sekcje per etap | `danaco-orchestrator` (rejestr czyta/projektuje) |

---

## Warunek aktywacji

**ZAWSZE** (przez cały cykl). Rejestr jest aktywny przy:

| Operacja | Wywołanie | Ścieżka |
|---|---|---|
| założenie sprawy | `danaco-tool-sprawa-init` | bieg bazowy (nowa sprawa) |
| odczyt stanu | `danaco-tool-sprawa-projekcja` | bieg bazowy + delta |
| zapis sekcji | `danaco-tool-sprawa-zapisz-sekcje` | bieg bazowy + delta |
| delta vault | `danaco-tool-sprawa-diff` | delta (sprawa w toku) |
| wątek wpadkowy | `danaco-tool-sprawa-dodaj-podgraf` | bieg bazowy + delta (incydent) |
| walidacja grafu | `danaco-tool-sprawa-graf-waliduj` | bieg bazowy + delta |
| katalog dokumentów | aktualizacja `danaco-index` | TYLKO przy nowych dokumentach |

---

## Wywołanie

Rejestr jest wywoływany przez **orchestratora** (zapis vault wynika z jego pracy, ale
katalog/dziennik prowadzi rejestr) oraz pośrednio przez agentów, gdy odczytują stan przez
projekcję. Kanon operacji:

```
1. ZAŁOŻENIE   sprawa-init           → utworzenie repo: index + log + vault + metryka
2. ZAPIS       sprawa-zapisz-sekcje  → sekcja danaco-index/vault + równoległy wpis danaco-log
3. ODCZYT      sprawa-projekcja      → bieżący stan sprawy (dla agenta/orchestratora)
4. DELTA       sprawa-diff           → różnica względem poprzedniej wersji (sprawa w toku)
5. WĄTEK       sprawa-dodaj-podgraf  → podsprawa (wątek wpadkowy) z dziedziczeniem + izolacją
6. WALIDACJA   sprawa-graf-waliduj   → spójność grafu sprawy (bramka 7)
7. WERSJA      tools-diff            → porównanie wersji eksportów (1 zadanie = 1 wersja)
```

---

## Wejście / Wyjście

**Wejście:** żądanie operacji na stanie (założenie / zapis sekcji / projekcja / delta /
podgraf / walidacja) wraz z `katalog_sprawy` i `sygnatura`. Dane sekcji do zapisu (ewidencyjne
+ poznawcze). Nowe dokumenty do katalogu (`danaco-index`).

**Wyjście:**
- spójny stan w `danaco-index` (sekcje: per dokument — id/nazwa/data/typ/hash/streszczenie/status),
- wpis w `danaco-log` (APPEND, nieusuwalny),
- projekcja stanu / delta (na żądanie),
- rejestracja eksportów z wersją i sumą kontrolną.

**Schematy danych:** [`../../../vault/danaco-index-schema.md`](../../../vault/danaco-index-schema.md),
[`../../../vault/danaco-log-schema.md`](../../../vault/danaco-log-schema.md).

**Zależności:**
- `danaco-orchestrator` — jedyny WRITE do `danaco-vault`; rejestr utrzymuje index + log.
- każdy agent etapowy — czyta stan przez projekcję rejestru, nie z pamięci.
- `danaco-gate` — bramka 7 (spójność grafu) korzysta z `sprawa-graf-waliduj`.

---

## Zasady specyficzne

| # | Reguła |
|---|---|
| **RJ-1** | `danaco-index` i `danaco-log` to jedyne źródła prawdy katalogowo-czynnościowej; HUB i widoki są pochodne. |
| **RJ-2** | `danaco-log` jest **NIEUSUWALNY** (APPEND-only). Modyfikacja/usunięcie wpisu = naruszenie integralności = zakaz bezwzględny. |
| **RJ-3** | Każdy komponent po pracy obowiązkowo wnosi wpis do `danaco-log` (co zrobiono, z jakim wynikiem, jaki artefakt). Brak wpisu = złamanie integralności sprawy. |
| **RJ-4** | Wersjonowanie: **1 zadanie = 1 wersja** vault (timestamp eksportu orchestratora). Stan czytany z rejestru, NIE z pamięci agenta. |
| **RJ-5** | `danaco-index` zmieniany TYLKO przy nowych dokumentach — nie per etap (etapy piszą do vault, nie do katalogu akt). |
| **RJ-6** | Wątki wpadkowe = podsprawy/podgrafy z **dziedziczeniem** kontekstu sprawy głównej i **izolacją zapisu** — ustalenia wątku nie zanieczyszczają projekcji głównej. |
| **RJ-7 (P1-wsparcie)** | Streszczenia per-dokument (`danaco-streszczenia`) zasilają sekcję `streszczenie` w index — fundament korelacji krzyżowej (cross-fact, `danaco-korelacje`). |

**Wzorzec rozumowania (learning) — jedno źródło prawdy.** Najczęstszy błąd systemu
wieloagentowego: agent „pamięta" stan z poprzedniego kroku i działa na własnej kopii.
W sprawie prawnej to katastrofa — diagnostyka ustala 32 fakty, ale ratio pracuje na
„zapamiętanych" 18, bo nie odczytał aktualnej projekcji. Rejestr egzekwuje regułę: **stan
czytasz z `danaco-index`/vault, nie z głowy.** Delta (`sprawa-diff`) jest tu sprzymierzeńcem
— sprawa w toku nie jest analizowana od zera, lecz wyłącznie w zakresie nowego materiału, co
jest zarówno oszczędnością, jak i gwarancją, że dotychczasowa praca nie ginie.

**Pułapka — „cichy" eksport bez wersji.** Eksport bez rejestracji wersji i sumy kontrolnej
sprawia, że dwa PDF-y o tej samej nazwie stają się nieodróżnialne, a delta między nimi
niemożliwa do policzenia. Reguła 1 zadanie = 1 wersja + hash czyni każdy eksport
identyfikowalnym i porównywalnym (`tools-diff`).

---

## Powiązania

- Karta wywołania komponentu: [`contract.md`](contract.md).
- Schematy: [`../../../vault/danaco-index-schema.md`](../../../vault/danaco-index-schema.md), [`../../../vault/danaco-log-schema.md`](../../../vault/danaco-log-schema.md), [`../../../vault/_vault-master-schema.md`](../../../vault/_vault-master-schema.md).
- Orchestrator (właściciel vault, eksporter): [`../../../orchestrator/SKILL.md`](../../../orchestrator/SKILL.md).
- Bramka 7 (spójność grafu): [`../danaco-gate/SKILL.md`](../danaco-gate/SKILL.md).
- Komponent streszczeń (zasila index): `../../akta-group/danaco-streszczenia/` (per registry).
- Registry: [`../../../meta/mapa-pokrycia-37.md`](../../../meta/mapa-pokrycia-37.md).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
